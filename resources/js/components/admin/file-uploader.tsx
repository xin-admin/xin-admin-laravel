import {
    CameraOutlined,
    InboxOutlined,
    PlusOutlined,
    UploadOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { http, router } from '@inertiajs/react';
import {
    App,
    Avatar,
    Button,
    Flex,
    Image,
    Progress,
    Typography,
    Upload,
    type UploadFile,
    type UploadProps,
    theme,
} from 'antd';
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { upload as uploadSysFile } from '@/actions/App/Http/Controllers/Admin/SysFileController';
import type { ApiResponse, SysFileRecord } from '@/types';

export type FileUploaderVariant =
    | 'button'
    | 'dragger'
    | 'picture-card'
    | 'avatar';

export interface FileUploaderProps {
    /** 受控值：单文件模式为 SysFileRecord | null，多文件模式为 SysFileRecord[] */
    value?: SysFileRecord | SysFileRecord[] | null;
    onChange?: (value: SysFileRecord | SysFileRecord[] | null) => void;
    /** 组件展示形态 */
    variant?: FileUploaderVariant;
    /** 单文件 / 多文件模式（avatar 形态固定为单文件） */
    mode?: 'single' | 'multiple';
    /** 上传接口地址（默认使用系统文件库上传接口） */
    action?: string;
    /** 表单文件字段名（默认 'file'） */
    fieldName?: string;
    /** 附加表单字段 */
    data?: Record<string, string | number | boolean | null | undefined>;
    /** 使用默认系统文件上传接口时的分组 ID */
    groupId?: number;
    /** 允许选择的文件类型（原生 input accept） */
    accept?: string;
    /** 最大文件数量（单文件默认 1，多文件默认 5） */
    maxCount?: number;
    /** 单文件最大体积（MB，默认 10） */
    maxSize?: number;
    /** 仅对图片生效：最大允许宽度（px） */
    maxWidth?: number;
    /** 仅对图片生效：最大允许高度（px） */
    maxHeight?: number;
    /** 禁用上传 */
    disabled?: boolean;
    /** 上传按钮或区域主文案 */
    uploadText?: string;
    /** 辅助说明文案 */
    hint?: string;
    /** avatar 形态下的初始展示头像地址 */
    avatarUrl?: string | null;
    /** avatar 形态的头像尺寸（px，默认 96） */
    avatarSize?: number;
    /** 上传成功后通过 Inertia router.reload 局部刷新的 props（如 ['auth']） */
    reloadOnly?: string[];
    /** 上传成功回调 */
    onSuccess?: (
        file: SysFileRecord,
        response: ApiResponse<SysFileRecord>,
    ) => void;
    /** 上传失败回调 */
    onError?: (error: Error) => void;
}

function parseJsonSafely(raw: unknown): unknown {
    if (typeof raw !== 'string' || raw.trim() === '') {
        return raw;
    }

    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function extractInertiaUploadError(error: unknown, fallback: string): string {
    if (error && typeof error === 'object' && 'response' in error) {
        const response = (error as { response?: { data?: unknown } }).response;
        const payload = parseJsonSafely(response?.data);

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
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
}

function matchesAccept(file: File, accept?: string): boolean {
    if (!accept || accept.trim() === '' || accept.trim() === '*') {
        return true;
    }

    const rules = accept
        .split(',')
        .map((rule) => rule.trim().toLowerCase())
        .filter(Boolean);

    if (rules.length === 0) {
        return true;
    }

    const fileName = file.name.toLowerCase();
    const mimeType = file.type.toLowerCase();

    return rules.some((rule) => {
        if (rule.startsWith('.')) {
            return fileName.endsWith(rule);
        }
        if (rule.endsWith('/*')) {
            const prefix = rule.slice(0, -1);
            return mimeType.startsWith(prefix);
        }
        return mimeType === rule;
    });
}

function toUploadFile(record: SysFileRecord): UploadFile<SysFileRecord> {
    return {
        uid: String(record.id),
        name: record.file_name,
        status: 'done',
        url: record.preview_url || record.file_url,
        thumbUrl: record.file_type === 10 ? record.preview_url : undefined,
        response: record,
    };
}

/**
 * 基于 Inertia.js v3 内置 XHR 客户端（自动携带 XSRF-TOKEN 与真实上传进度）与 Ant Design Upload 封装的通用文件上传组件
 */
export const FileUploader: React.FC<FileUploaderProps> = ({
    value,
    onChange,
    variant = 'button',
    mode = 'single',
    action,
    fieldName = 'file',
    data,
    groupId = 0,
    accept,
    maxCount,
    maxSize = 10,
    maxWidth,
    maxHeight,
    disabled = false,
    uploadText,
    hint,
    avatarUrl,
    avatarSize = 96,
    reloadOnly,
    onSuccess,
    onError,
}) => {
    const { message } = App.useApp();
    const { token } = theme.useToken();

    const effectiveMode = variant === 'avatar' ? 'single' : mode;
    const effectiveAccept =
        accept ??
        (variant === 'avatar' || variant === 'picture-card'
            ? 'image/*'
            : undefined);
    const limit = maxCount ?? (effectiveMode === 'single' ? 1 : 5);
    const defaultAction = uploadSysFile.url();
    const uploadUrl = action ?? defaultAction;

    const [uploadingList, setUploadingList] = useState<
        UploadFile<SysFileRecord>[]
    >([]);
    const [avatarPercent, setAvatarPercent] = useState<number | null>(null);
    const [localAvatarPreview, setLocalAvatarPreview] = useState<string>('');
    const [previewUrl, setPreviewUrl] = useState('');
    const [previewOpen, setPreviewOpen] = useState(false);

    const abortMapRef = useRef<Map<string, AbortController>>(new Map());

    const committedRecords = useMemo<SysFileRecord[]>(() => {
        if (!value) {
            return [];
        }
        return Array.isArray(value) ? value : [value];
    }, [value]);

    const committedRef = useRef<SysFileRecord[]>(committedRecords);
    committedRef.current = committedRecords;

    useEffect(() => {
        const abortMap = abortMapRef.current;
        return () => {
            abortMap.forEach((controller) => controller.abort());
            abortMap.clear();
        };
    }, []);

    const fileList = useMemo<UploadFile<SysFileRecord>[]>(
        () => [...committedRecords.map(toUploadFile), ...uploadingList],
        [committedRecords, uploadingList],
    );

    const resolvedAvatarSrc = useMemo(() => {
        if (localAvatarPreview) {
            return localAvatarPreview;
        }
        if (committedRecords[0]?.preview_url) {
            return committedRecords[0].preview_url;
        }
        return avatarUrl || undefined;
    }, [localAvatarPreview, committedRecords, avatarUrl]);

    const validateFile = useCallback(
        async (file: File): Promise<boolean> => {
            if (!matchesAccept(file, effectiveAccept)) {
                message.error(
                    effectiveAccept === 'image/*'
                        ? '仅支持上传图片格式文件'
                        : `不支持该文件类型（允许：${effectiveAccept}）`,
                );
                return false;
            }

            if (file.size / 1024 / 1024 > maxSize) {
                message.error(`文件大小不能超过 ${maxSize} MB`);
                return false;
            }

            if (
                file.type.startsWith('image/') &&
                (maxWidth !== undefined || maxHeight !== undefined)
            ) {
                const validDimension = await new Promise<boolean>((resolve) => {
                    const objectUrl = URL.createObjectURL(file);
                    const img = new window.Image();
                    img.onload = () => {
                        URL.revokeObjectURL(objectUrl);
                        const okW = !maxWidth || img.width <= maxWidth;
                        const okH = !maxHeight || img.height <= maxHeight;
                        if (!okW || !okH) {
                            message.error(
                                `图片分辨率不能超过 ${maxWidth ?? '∞'} × ${maxHeight ?? '∞'}`,
                            );
                            resolve(false);
                            return;
                        }
                        resolve(true);
                    };
                    img.onerror = () => {
                        URL.revokeObjectURL(objectUrl);
                        message.error('图片解析失败');
                        resolve(false);
                    };
                    img.src = objectUrl;
                });

                if (!validDimension) {
                    return false;
                }
            }

            return true;
        },
        [effectiveAccept, maxSize, maxWidth, maxHeight, message],
    );

    const customRequest: NonNullable<UploadProps['customRequest']> = async (
        options,
    ) => {
        const rawFile = options.file as File;
        const tempUid = `inertia-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        const passed = await validateFile(rawFile);
        if (!passed) {
            options.onError?.(new Error('文件校验未通过'));
            return;
        }

        const controller = new AbortController();
        abortMapRef.current.set(tempUid, controller);

        if (variant === 'avatar') {
            setAvatarPercent(0);
        } else {
            setUploadingList((prev) => [
                ...prev,
                {
                    uid: tempUid,
                    name: rawFile.name,
                    status: 'uploading',
                    percent: 0,
                },
            ]);
        }

        try {
            const formData = new FormData();
            formData.append(fieldName, rawFile);

            if (!action) {
                formData.append('group_id', String(groupId));
            }

            if (data) {
                for (const [key, val] of Object.entries(data)) {
                    if (val !== undefined && val !== null) {
                        formData.append(key, String(val));
                    }
                }
            }

            const httpResponse = await http.getClient().request({
                method: 'post',
                url: uploadUrl,
                data: formData,
                headers: {
                    Accept: 'application/json',
                },
                signal: controller.signal,
                onUploadProgress: (progressEvent) => {
                    const percent = Math.min(
                        99,
                        Math.max(0, progressEvent.percentage ?? 0),
                    );
                    options.onProgress?.({ percent });

                    if (variant === 'avatar') {
                        setAvatarPercent(percent);
                    } else {
                        setUploadingList((prev) =>
                            prev.map((item) =>
                                item.uid === tempUid
                                    ? { ...item, percent }
                                    : item,
                            ),
                        );
                    }
                },
            });

            const parsed = parseJsonSafely(
                httpResponse.data,
            ) as ApiResponse<SysFileRecord> | null;
            const uploaded = parsed?.data;

            if (!uploaded) {
                throw new Error('上传响应缺少文件信息');
            }

            if (variant === 'avatar') {
                setAvatarPercent(100);
                setLocalAvatarPreview(uploaded.preview_url || '');
            }

            if (effectiveMode === 'single') {
                committedRef.current = [uploaded];
                onChange?.(uploaded);
            } else {
                const next = [...committedRef.current, uploaded].slice(
                    0,
                    limit,
                );
                committedRef.current = next;
                onChange?.(next);
            }

            onSuccess?.(uploaded, parsed ?? { data: uploaded });

            if (reloadOnly && reloadOnly.length > 0) {
                router.reload({ only: reloadOnly });
            }

            options.onSuccess?.(uploaded);
        } catch (error) {
            if (controller.signal.aborted) {
                return;
            }
            const errMsg = extractInertiaUploadError(error, '文件上传失败');
            const err = new Error(errMsg);
            message.error(err.message);
            onError?.(err);
            options.onError?.(err);
        } finally {
            abortMapRef.current.delete(tempUid);
            if (variant === 'avatar') {
                setAvatarPercent(null);
            } else {
                setUploadingList((prev) =>
                    prev.filter((item) => item.uid !== tempUid),
                );
            }
        }
    };

    const handleRemove = (file: UploadFile<SysFileRecord>) => {
        const pendingController = abortMapRef.current.get(file.uid);
        if (pendingController) {
            pendingController.abort();
            abortMapRef.current.delete(file.uid);
            setUploadingList((prev) =>
                prev.filter((item) => item.uid !== file.uid),
            );
            return;
        }

        const next = committedRef.current.filter(
            (record) => String(record.id) !== file.uid,
        );
        committedRef.current = next;

        if (effectiveMode === 'single') {
            onChange?.(next[0] ?? null);
        } else {
            onChange?.(next);
        }
    };

    const handlePreview = (file: UploadFile<SysFileRecord>) => {
        const record = file.response;
        const url = file.url || record?.preview_url || record?.file_url || '';

        if (!url) {
            return;
        }

        if (
            variant === 'picture-card' ||
            record?.file_type === 10 ||
            /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(file.name)
        ) {
            setPreviewUrl(url);
            setPreviewOpen(true);
            return;
        }

        window.open(url, '_blank', 'noopener,noreferrer');
    };

    if (variant === 'avatar') {
        const isUploading = avatarPercent !== null;
        return (
            <Flex align="center" gap={20} wrap>
                <Upload<SysFileRecord>
                    accept={effectiveAccept}
                    showUploadList={false}
                    disabled={disabled || isUploading}
                    customRequest={customRequest}
                >
                    <div
                        className="group relative inline-flex cursor-pointer overflow-hidden rounded-full transition-opacity"
                        style={{
                            width: avatarSize,
                            height: avatarSize,
                            opacity: disabled ? 0.6 : 1,
                            cursor: disabled ? 'not-allowed' : 'pointer',
                        }}
                    >
                        <Avatar
                            size={avatarSize}
                            src={resolvedAvatarSrc}
                            icon={<UserOutlined />}
                            style={{
                                border: `1px solid ${token.colorBorderSecondary}`,
                            }}
                        />

                        {isUploading ? (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                                <Progress
                                    type="circle"
                                    size={Math.max(
                                        44,
                                        Math.round(avatarSize * 0.62),
                                    )}
                                    percent={avatarPercent}
                                    strokeColor={token.colorPrimary}
                                    railColor="rgba(255,255,255,0.25)"
                                    format={(p) => (
                                        <span className="text-[11px] font-medium text-white">
                                            {p}%
                                        </span>
                                    )}
                                />
                            </div>
                        ) : (
                            !disabled && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/45 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                    <CameraOutlined className="text-base" />
                                    <span className="text-[11px]">
                                        {uploadText ?? '更换头像'}
                                    </span>
                                </div>
                            )
                        )}
                    </div>
                </Upload>

                <Flex vertical gap={6}>
                    <Upload<SysFileRecord>
                        accept={effectiveAccept}
                        showUploadList={false}
                        disabled={disabled || isUploading}
                        customRequest={customRequest}
                    >
                        <Button
                            icon={<UploadOutlined />}
                            loading={isUploading}
                            disabled={disabled}
                        >
                            {isUploading
                                ? `上传中 ${avatarPercent}%`
                                : (uploadText ?? '更换头像')}
                        </Button>
                    </Upload>
                    <Typography.Text type="secondary" className="text-xs">
                        {hint ?? `支持图片格式，单文件最大 ${maxSize} MB`}
                    </Typography.Text>
                </Flex>
            </Flex>
        );
    }

    const previewLightbox = previewUrl ? (
        <Image
            style={{ display: 'none' }}
            preview={{
                visible: previewOpen,
                onVisibleChange: (visible) => setPreviewOpen(visible),
                afterOpenChange: (visible) => {
                    if (!visible) {
                        setPreviewUrl('');
                    }
                },
            }}
            src={previewUrl}
        />
    ) : null;

    if (variant === 'dragger') {
        return (
            <>
                <Upload.Dragger<SysFileRecord>
                    accept={effectiveAccept}
                    disabled={disabled || fileList.length >= limit}
                    multiple={effectiveMode === 'multiple'}
                    maxCount={limit}
                    fileList={fileList}
                    customRequest={customRequest}
                    onRemove={handleRemove}
                    onPreview={handlePreview}
                >
                    <p className="ant-upload-drag-icon">
                        <InboxOutlined />
                    </p>
                    <p className="ant-upload-text">
                        {uploadText ?? '点击或拖拽文件到此区域上传'}
                    </p>
                    <p className="ant-upload-hint">
                        {hint ??
                            `支持${effectiveMode === 'multiple' ? `最多 ${limit} 个文件批量上传` : '单文件上传'}，单个文件不超过 ${maxSize} MB`}
                    </p>
                </Upload.Dragger>
                {previewLightbox}
            </>
        );
    }

    if (variant === 'picture-card') {
        return (
            <>
                <Upload<SysFileRecord>
                    listType="picture-card"
                    accept={effectiveAccept}
                    disabled={disabled}
                    multiple={effectiveMode === 'multiple'}
                    maxCount={limit}
                    fileList={fileList}
                    customRequest={customRequest}
                    onRemove={handleRemove}
                    onPreview={handlePreview}
                >
                    {fileList.length >= limit || disabled ? null : (
                        <button
                            type="button"
                            className="cursor-pointer border-0 bg-transparent"
                        >
                            <PlusOutlined />
                            <div className="mt-1 text-xs">
                                {uploadText ?? '上传图片'}
                            </div>
                        </button>
                    )}
                </Upload>
                {hint && (
                    <Typography.Text
                        type="secondary"
                        className="mt-1 block text-xs"
                    >
                        {hint}
                    </Typography.Text>
                )}
                {previewLightbox}
            </>
        );
    }

    return (
        <>
            <Upload<SysFileRecord>
                listType="text"
                accept={effectiveAccept}
                disabled={disabled}
                multiple={effectiveMode === 'multiple'}
                maxCount={limit}
                fileList={fileList}
                customRequest={customRequest}
                onRemove={handleRemove}
                onPreview={handlePreview}
            >
                {fileList.length >= limit || disabled ? null : (
                    <Button icon={<UploadOutlined />} disabled={disabled}>
                        {uploadText ?? '上传文件'}
                    </Button>
                )}
            </Upload>
            {hint && (
                <Typography.Text
                    type="secondary"
                    className="mt-1.5 block text-xs"
                >
                    {hint}
                </Typography.Text>
            )}
            {previewLightbox}
        </>
    );
};

export default FileUploader;
