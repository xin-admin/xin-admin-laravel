export type PaginatedResponse<T> = {
    data: T[];
    total: number;
    pageSize: number;
    current: number;
};

export type ApiResponse<T = unknown> = {
    data?: T;
    message?: string;
    errors?: Record<string, string[]> | string[];
};

export type AdminRecord = {
    id: number;
    username: string;
    nickname: string;
    avatar_id: number | null;
    avatar_url: string;
    sex: number;
    bio: string | null;
    mobile: string;
    email: string;
    dept_id: number;
    dept_name: string;
    role_id: number[];
    login_ip: string;
    login_time: string | null;
    status: number;
    created_at: string;
    updated_at: string;
};

export type MemberRecord = {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    two_factor_confirmed_at: string | null;
    passkeys_count?: number;
    created_at: string;
    updated_at: string;
};

export type RoleOption = {
    role_id: number;
    name: string;
};

export type DeptOptionNode = {
    dept_id: number;
    parent_id: number;
    name: string;
    type?: number;
    children?: DeptOptionNode[];
};

export type DeptRecord = {
    id: number;
    parent_id: number;
    name: string;
    code: string;
    type: number;
    sort: number;
    phone: string | null;
    email: string | null;
    address: string | null;
    remark: string | null;
    status: number;
    created_at: string;
    updated_at: string;
    children?: DeptRecord[];
};

export type RoleRecord = {
    id: number;
    name: string;
    sort: number;
    description: string;
    status: number;
    count_user: number;
    permissions: string[];
    created_at: string;
    updated_at: string;
};

export type PermissionTreeNode = {
    key: string;
    title: string;
    children?: PermissionTreeNode[];
};

export type DictRecord = {
    id: number;
    name: string;
    code: string;
    describe: string | null;
    status: number;
    sort: number;
    created_at: string;
    updated_at: string;
    dict_items?: DictItemRecord[];
};

export type DictItemRecord = {
    id: number;
    dict_id: number;
    label: string;
    value: string;
    color: string;
    status: number;
    sort: number;
    created_at: string;
    updated_at: string;
};

export type FileGroupRecord = {
    id: number;
    parent_id: number;
    name: string;
    sort: number;
    describe: string | null;
    count_files: number;
    created_at: string;
    updated_at: string;
    children?: FileGroupRecord[];
};

export type SysFileRecord = {
    id: number;
    group_id: number;
    channel: number;
    file_type: number;
    file_name: string;
    file_path: string;
    file_size: number;
    file_ext: string;
    uploader_id: number | null;
    preview_url: string;
    file_url: string;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
};

export type SiteConfigGroupRecord = {
    id: number;
    title: string;
    key: string;
    remark: string | null;
    configs_count?: number;
    created_at: string;
    updated_at: string;
};

export type SiteWebConfig = {
    title: string;
    logo: string;
    subtitle: string;
    describe: string;
    [key: string]: unknown;
};

export type SiteConfigTypeValue =
    | 'Input'
    | 'TextArea'
    | 'InputNumber'
    | 'Switch'
    | 'Radio'
    | 'Checkbox'
    | 'Image';

export type SiteConfigItemRecord = {
    id: number;
    key: string;
    title: string;
    describe: string | null;
    values: unknown;
    type: SiteConfigTypeValue;
    options: string | null;
    props: string | null;
    options_json: string;
    props_json: string;
    group_id: number;
    sort: number;
    created_at: string;
    updated_at: string;
};

export type LoginRecordItem = {
    id: number;
    username: string;
    user_id: number;
    ipaddr: string;
    login_location: string;
    browser: string;
    os: string;
    status: string;
    msg: string;
    login_time: string;
    admin?: {
        id: number;
        username: string;
        nickname: string;
    } | null;
};

export type OperationLogRecord = {
    id: number;
    admin_id: number;
    username: string;
    nickname: string;
    module: string;
    action: string;
    method: string;
    route_name: string;
    path: string;
    ip: string;
    location: string;
    browser: string;
    os: string;
    user_agent?: string;
    request_params?: Record<string, unknown> | null;
    response_code: number;
    status: number;
    error_message: string | null;
    duration_ms: number;
    operated_at: string;
};

export type NoticeRecord = {
    id: number;
    title: string;
    type: number;
    content: string | null;
    status: number;
    creator_id: number | null;
    creator_name: string;
    remark: string | null;
    created_at: string;
    updated_at: string;
};
