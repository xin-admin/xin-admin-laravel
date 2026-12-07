export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Admin = {
    id: number;
    username: string;
    nickname: string;
    email: string;
    mobile?: string;
    sex?: number;
    bio?: string | null;
    dept_id?: number;
    dept_name?: string;
    avatar_id?: number | null;
    avatar_url?: string;
    role_id?: number[];
    status?: number;
    login_ip?: string;
    login_time?: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    admin: Admin | null;
    adminAccess?: string[];
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
