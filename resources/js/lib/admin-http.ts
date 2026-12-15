export class AdminApiError extends Error {
    public status: number;
    public errors?: Record<string, string[]> | string[];

    constructor(
        message: string,
        status: number,
        errors?: Record<string, string[]> | string[],
    ) {
        super(message);
        this.name = 'AdminApiError';
        this.status = status;
        this.errors = errors;
    }
}

function getCsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));

    return match ? decodeURIComponent(match.split('=')[1] ?? '') : '';
}

function extractErrorMessage(payload: unknown, fallback: string): string {
    if (payload && typeof payload === 'object') {
        const record = payload as Record<string, unknown>;

        if (record.errors && typeof record.errors === 'object') {
            if (Array.isArray(record.errors) && record.errors.length > 0) {
                return String(record.errors[0]);
            }

            const firstFieldErrors = Object.values(
                record.errors as Record<string, unknown>,
            )[0];

            if (
                Array.isArray(firstFieldErrors) &&
                firstFieldErrors.length > 0
            ) {
                return String(firstFieldErrors[0]);
            }
        }

        if (
            typeof record.message === 'string' &&
            record.message.trim() !== ''
        ) {
            return record.message;
        }
    }

    return fallback;
}

export async function adminRequest<T>(
    url: string,
    options: {
        method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
        body?: unknown;
        isFormData?: boolean;
    } = {},
): Promise<T> {
    const method = options.method ?? 'GET';
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const csrfToken = getCsrfToken();

    if (csrfToken) {
        headers['X-XSRF-TOKEN'] = csrfToken;
    }

    let requestBody: BodyInit | undefined;

    if (options.body !== undefined) {
        if (options.isFormData && options.body instanceof FormData) {
            requestBody = options.body;
        } else {
            headers['Content-Type'] = 'application/json';
            requestBody = JSON.stringify(options.body);
        }
    }

    const response = await fetch(url, {
        method,
        headers,
        body: requestBody,
        credentials: 'same-origin',
    });

    const contentType = response.headers.get('content-type') ?? '';
    const payload: unknown = contentType.includes('application/json')
        ? await response.json()
        : null;

    if (!response.ok) {
        const msg = extractErrorMessage(
            payload,
            `请求失败 (${response.status})`,
        );
        const errors =
            payload && typeof payload === 'object'
                ? ((payload as Record<string, unknown>).errors as
                      | Record<string, string[]>
                      | string[]
                      | undefined)
                : undefined;

        throw new AdminApiError(msg, response.status, errors);
    }

    return payload as T;
}

export const adminHttp = {
    get: <T>(url: string) => adminRequest<T>(url, { method: 'GET' }),
    post: <T>(url: string, body?: unknown) =>
        adminRequest<T>(url, { method: 'POST', body }),
    put: <T>(url: string, body?: unknown) =>
        adminRequest<T>(url, { method: 'PUT', body }),
    del: <T>(url: string, body?: unknown) =>
        adminRequest<T>(url, { method: 'DELETE', body }),
    upload: <T>(url: string, formData: FormData) =>
        adminRequest<T>(url, {
            method: 'POST',
            body: formData,
            isFormData: true,
        }),
};

export function formatFileSize(bytes: number): string {
    if (!bytes || bytes <= 0) {
        return '0 B';
    }

    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const exponent = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1,
    );
    const size = bytes / 1024 ** exponent;

    return `${size.toFixed(exponent === 0 ? 0 : 2)} ${units[exponent]}`;
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    const pad = (n: number) => String(n).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
