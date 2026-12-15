import {
    AppstoreOutlined,
    CheckCircleOutlined,
    CodeOutlined,
    CopyOutlined,
    DeleteOutlined,
    EditOutlined,
    GlobalOutlined,
    PictureOutlined,
    PlusOutlined,
    ReloadOutlined,
    RollbackOutlined,
    SaveOutlined,
    SearchOutlined,
    SettingOutlined,
    UploadOutlined,
} from '@ant-design/icons';
import { Head, http, router } from '@inertiajs/react';
import {
    App,
    Badge,
    Button,
    Checkbox,
    Col,
    Empty,
    Flex,
    Form,
    Image,
    Input,
    InputNumber,
    Modal,
    Popconfirm,
    Radio,
    Row,
    Select,
    Skeleton,
    Space,
    Switch,
    Tag,
    Tooltip,
    Typography,
    Upload,
    type UploadProps,
    theme,
} from 'antd';
import {
    type ReactNode,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    destroy as destroyGroup,
    index as fetchGroups,
    store as storeGroup,
    update as updateGroup,
} from '@/actions/App/Http/Controllers/Admin/SiteConfigGroupController';
import {
    destroy as destroyItem,
    index as fetchItems,
    refreshCache,
    save as saveItems,
    store as storeItem,
    update as updateItem,
} from '@/actions/App/Http/Controllers/Admin/SiteConfigItemController';
import { upload as uploadSysFile } from '@/actions/App/Http/Controllers/Admin/SysFileController';
import SiteLogo from '@/components/site-logo';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useSiteConfig } from '@/hooks/use-site-config';
import { adminHttp } from '@/lib/admin-http';
import type {
    ApiResponse,
    SiteConfigGroupRecord,
    SiteConfigItemRecord,
    SiteConfigTypeValue,
    SysFileRecord,
} from '@/types';

const CONFIG_TYPES: {
    label: string;
    shortLabel: string;
    value: SiteConfigTypeValue;
}[] = [
    { label: '单行文本 (Input)', shortLabel: '文本', value: 'Input' },
    { label: '多行文本 (TextArea)', shortLabel: '多行文本', value: 'TextArea' },
    { label: '图片上传 (Image)', shortLabel: '图片', value: 'Image' },
    {
        label: '数字输入 (InputNumber)',
        shortLabel: '数字',
        value: 'InputNumber',
    },
    { label: '开关 (Switch)', shortLabel: '开关', value: 'Switch' },
    { label: '单选框 (Radio)', shortLabel: '单选', value: 'Radio' },
    { label: '多选框 (Checkbox)', shortLabel: '多选', value: 'Checkbox' },
];

const CONFIG_TYPE_LABEL_MAP: Record<SiteConfigTypeValue, string> =
    CONFIG_TYPES.reduce(
        (acc, item) => {
            acc[item.value] = item.shortLabel;
            return acc;
        },
        {} as Record<SiteConfigTypeValue, string>,
    );

const IMAGE_KEY_HINTS = new Set(['logo', 'favicon', 'icon', 'avatar']);

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
    if (!raw) {
        return fallback;
    }
    try {
        return JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
}

function isImageConfigItem(item: SiteConfigItemRecord): boolean {
    if (item.type === 'Image') {
        return true;
    }

    return (
        item.type === 'Input' &&
        IMAGE_KEY_HINTS.has(item.key.trim().toLowerCase())
    );
}

function buildInitialFormValues(
    list: SiteConfigItemRecord[],
): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    for (const item of list) {
        values[`item_${item.id}`] = item.values;
    }
    return values;
}

type ImageConfigInputProps = {
    value?: string;
    onChange?: (value: string) => void;
    canUpload?: boolean;
    placeholder?: string;
    disabled?: boolean;
};

function ImageConfigInput({
    value = '',
    onChange,
    canUpload = false,
    placeholder = '请输入图片 URL 或点击右侧上传',
    disabled = false,
}: ImageConfigInputProps) {
    const { message } = App.useApp();
    const { token } = theme.useToken();
    const [uploading, setUploading] = useState(false);
    const [imageError, setImageError] = useState(false);

    const trimmedValue = typeof value === 'string' ? value.trim() : '';

    useEffect(() => {
        setImageError(false);
    }, [trimmedValue]);

    const handleUpload: NonNullable<UploadProps['customRequest']> = async (
        options,
    ) => {
        const rawFile = options.file as File;

        if (!rawFile.type.startsWith('image/')) {
            const err = new Error('仅支持上传图片格式文件');
            message.error(err.message);
            options.onError?.(err);
            return;
        }

        if (rawFile.size / 1024 / 1024 > 5) {
            const err = new Error('图片大小不能超过 5 MB');
            message.error(err.message);
            options.onError?.(err);
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', rawFile);
            formData.append('group_id', '0');

            const response = await http.getClient().request({
                method: 'post',
                url: uploadSysFile.url(),
                data: formData,
                headers: {
                    Accept: 'application/json',
                },
            });

            const parsed =
                typeof response.data === 'string'
                    ? (JSON.parse(response.data) as ApiResponse<SysFileRecord>)
                    : (response.data as ApiResponse<SysFileRecord>);
            const uploaded = parsed?.data;
            const nextUrl = uploaded?.file_url || uploaded?.preview_url || '';

            if (!nextUrl) {
                throw new Error('上传成功但未返回访问地址');
            }

            onChange?.(nextUrl);
            message.success('图片上传成功');
            options.onSuccess?.(uploaded);
        } catch (error) {
            const errMsg =
                error instanceof Error && error.message
                    ? error.message
                    : '图片上传失败';
            message.error(errMsg);
            options.onError?.(new Error(errMsg));
        } finally {
            setUploading(false);
        }
    };

    return (
        <Flex align="center" gap={12} wrap="nowrap">
            <div
                className="flex shrink-0 items-center justify-center overflow-hidden"
                style={{
                    width: 52,
                    height: 52,
                    borderRadius: token.borderRadius,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    backgroundColor: token.colorFillQuaternary,
                }}
            >
                {trimmedValue && !imageError ? (
                    <Image
                        src={trimmedValue}
                        alt="预览"
                        width={44}
                        height={44}
                        style={{ objectFit: 'contain', display: 'block' }}
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <PictureOutlined
                        style={{
                            fontSize: 20,
                            color: token.colorTextQuaternary,
                        }}
                    />
                )}
            </div>

            <Flex vertical gap={6} className="min-w-0 flex-1">
                <Flex gap={8} wrap>
                    <Input
                        value={value}
                        onChange={(e) => onChange?.(e.target.value)}
                        allowClear
                        disabled={disabled}
                        placeholder={placeholder}
                        className="min-w-52 flex-1"
                    />
                    {canUpload && (
                        <Upload
                            accept="image/*"
                            showUploadList={false}
                            disabled={disabled || uploading}
                            customRequest={handleUpload}
                        >
                            <Button
                                icon={<UploadOutlined />}
                                loading={uploading}
                                disabled={disabled}
                            >
                                上传图片
                            </Button>
                        </Upload>
                    )}
                </Flex>
                <Typography.Text type="secondary" className="text-xs">
                    支持 PNG / SVG / ICO / JPG / WebP，建议使用方形透明底图标
                </Typography.Text>
            </Flex>
        </Flex>
    );
}

type WebBrandPreviewProps = {
    title: string;
    logo: string;
    subtitle: string;
    describe: string;
    isDirty: boolean;
};

function WebBrandPreview({
    title,
    logo,
    subtitle,
    describe,
    isDirty,
}: WebBrandPreviewProps) {
    const { token } = theme.useToken();
    const displayTitle = title.trim() || '未设置网站标题';
    const displaySubtitle = subtitle.trim() || '未设置网站副标题';
    const displayDescribe =
        describe.trim() && describe.trim() !== '没有描述'
            ? describe.trim()
            : '站点描述将显示在欢迎首页与搜索引擎结果摘要中。';

    return (
        <div
            className="mb-5 p-4"
            style={{
                borderRadius: token.borderRadiusLG,
                border: `1px solid ${token.colorBorderSecondary}`,
                backgroundColor: token.colorFillQuaternary,
            }}
        >
            <Flex
                justify="space-between"
                align="center"
                gap={8}
                wrap
                className="mb-3"
            >
                <Flex align="center" gap={8}>
                    <GlobalOutlined style={{ color: token.colorPrimary }} />
                    <Typography.Text strong className="text-[13px]">
                        网站标识实时预览
                    </Typography.Text>
                    <Typography.Text type="secondary" className="text-xs">
                        保存后将自动同步至管理后台、登录页、前台及浏览器标签
                    </Typography.Text>
                </Flex>
                <Tag
                    variant="filled"
                    color={isDirty ? 'warning' : 'success'}
                    style={{ marginInlineEnd: 0 }}
                >
                    {isDirty ? '预览未保存修改' : '已与全站同步'}
                </Tag>
            </Flex>

            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {/* 浏览器标签与导航栏预览 */}
                <div
                    className="overflow-hidden"
                    style={{
                        borderRadius: token.borderRadius,
                        border: `1px solid ${token.colorBorderSecondary}`,
                        backgroundColor: token.colorBgContainer,
                    }}
                >
                    <div
                        className="flex items-center gap-2 border-b px-3 py-2"
                        style={{
                            borderColor: token.colorBorderSecondary,
                            backgroundColor: token.colorFillAlter,
                        }}
                    >
                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-red-400/80" />
                            <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                            <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                        </span>
                        <div
                            className="flex max-w-52 items-center gap-1.5 px-2.5 py-0.5 text-xs"
                            style={{
                                borderRadius: token.borderRadiusSM,
                                backgroundColor: token.colorBgContainer,
                                border: `1px solid ${token.colorBorderSecondary}`,
                            }}
                        >
                            <SiteLogo
                                src={logo}
                                alt={displayTitle}
                                size={14}
                                style={{ borderRadius: 3 }}
                            />
                            <span className="truncate font-medium">
                                站点设置 - {displayTitle}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3">
                        <Flex align="center" gap={10} className="min-w-0">
                            <SiteLogo
                                src={logo}
                                alt={displayTitle}
                                size={28}
                                style={{ borderRadius: 6 }}
                            />
                            <div className="min-w-0">
                                <div className="truncate text-sm font-semibold">
                                    {displayTitle}
                                </div>
                                <Typography.Text
                                    type="secondary"
                                    className="block truncate text-xs"
                                >
                                    {displaySubtitle}
                                </Typography.Text>
                            </div>
                        </Flex>
                        <Tag
                            variant="filled"
                            color="blue"
                            style={{ marginInlineEnd: 0 }}
                        >
                            导航栏标识
                        </Tag>
                    </div>
                </div>

                {/* 首页摘要与页脚预览 */}
                <div
                    className="flex flex-col justify-between p-3.5"
                    style={{
                        borderRadius: token.borderRadius,
                        border: `1px solid ${token.colorBorderSecondary}`,
                        backgroundColor: token.colorBgContainer,
                    }}
                >
                    <div>
                        <Flex align="center" gap={8} className="mb-1">
                            <Typography.Text strong className="text-sm">
                                欢迎使用 {displayTitle}
                            </Typography.Text>
                            {subtitle.trim() && (
                                <Tag
                                    variant="filled"
                                    color="processing"
                                    style={{
                                        marginInlineEnd: 0,
                                        fontSize: 11,
                                    }}
                                >
                                    {subtitle.trim()}
                                </Tag>
                            )}
                        </Flex>
                        <Typography.Paragraph
                            type="secondary"
                            ellipsis={{ rows: 2 }}
                            className="mb-2! text-xs"
                        >
                            {displayDescribe}
                        </Typography.Paragraph>
                    </div>
                    <Typography.Text
                        type="secondary"
                        className="border-t pt-2 text-[11px]"
                        style={{ borderColor: token.colorBorderSecondary }}
                    >
                        © {new Date().getFullYear()} {displayTitle}
                        {subtitle.trim() ? ` · ${subtitle.trim()}` : ''}
                    </Typography.Text>
                </div>
            </div>
        </div>
    );
}

export default function AdminSiteConfigsPage() {
    const { message, modal } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();
    const currentSiteConfig = useSiteConfig();

    const [groups, setGroups] = useState<SiteConfigGroupRecord[]>([]);
    const [groupsLoading, setGroupsLoading] = useState(false);
    const [groupKeyword, setGroupKeyword] = useState('');
    const [activeGroupId, setActiveGroupId] = useState<number | null>(null);

    const [items, setItems] = useState<SiteConfigItemRecord[]>([]);
    const [itemsLoading, setItemsLoading] = useState(false);
    const [itemKeyword, setItemKeyword] = useState('');
    const [savingAll, setSavingAll] = useState(false);
    const [refreshingCache, setRefreshingCache] = useState(false);
    const [isDirty, setIsDirty] = useState(false);

    const initialValuesRef = useRef<Record<string, unknown>>({});
    const [valuesForm] = Form.useForm();
    const watchedValues = Form.useWatch([], valuesForm) as
        | Record<string, unknown>
        | undefined;

    const [groupModalOpen, setGroupModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] =
        useState<SiteConfigGroupRecord | null>(null);
    const [groupSubmitting, setGroupSubmitting] = useState(false);
    const [groupForm] = Form.useForm();

    const [itemModalOpen, setItemModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<SiteConfigItemRecord | null>(
        null,
    );
    const [itemSubmitting, setItemSubmitting] = useState(false);
    const [itemForm] = Form.useForm();
    const watchedItemType = Form.useWatch('type', itemForm) as
        | SiteConfigTypeValue
        | undefined;

    const activeGroup = useMemo(
        () => groups.find((g) => g.id === activeGroupId) ?? null,
        [groups, activeGroupId],
    );

    const filteredGroups = useMemo(() => {
        const kw = groupKeyword.trim().toLowerCase();
        if (!kw) {
            return groups;
        }
        return groups.filter(
            (group) =>
                group.title.toLowerCase().includes(kw) ||
                group.key.toLowerCase().includes(kw) ||
                (group.remark ?? '').toLowerCase().includes(kw),
        );
    }, [groups, groupKeyword]);

    const filteredItemIds = useMemo(() => {
        const kw = itemKeyword.trim().toLowerCase();
        if (!kw) {
            return null;
        }
        return new Set(
            items
                .filter(
                    (item) =>
                        item.title.toLowerCase().includes(kw) ||
                        item.key.toLowerCase().includes(kw) ||
                        (item.describe ?? '').toLowerCase().includes(kw),
                )
                .map((item) => item.id),
        );
    }, [items, itemKeyword]);

    const visibleItemCount =
        filteredItemIds === null ? items.length : filteredItemIds.size;

    const webPreviewData = useMemo(() => {
        if (activeGroup?.key !== 'web') {
            return null;
        }

        const readItemValue = (key: string, fallback: string): string => {
            const matched = items.find((item) => item.key === key);
            if (!matched) {
                return fallback;
            }
            const fieldKey = `item_${matched.id}`;
            const liveValue =
                watchedValues && fieldKey in watchedValues
                    ? watchedValues[fieldKey]
                    : matched.values;
            return typeof liveValue === 'string'
                ? liveValue
                : typeof liveValue === 'number' ||
                    typeof liveValue === 'boolean'
                  ? String(liveValue)
                  : '';
        };

        return {
            title: readItemValue('title', currentSiteConfig.title),
            logo: readItemValue('logo', currentSiteConfig.logo),
            subtitle: readItemValue('subtitle', currentSiteConfig.subtitle),
            describe: readItemValue('describe', currentSiteConfig.describe),
        };
    }, [activeGroup?.key, items, watchedValues, currentSiteConfig]);

    const loadItems = useCallback(
        async (groupId: number) => {
            if (!can('system.config.items.query')) {
                return;
            }
            setItemsLoading(true);
            try {
                const res = await adminHttp.get<
                    ApiResponse<SiteConfigItemRecord[]>
                >(fetchItems.url({ query: { group_id: groupId } }));
                const list = res.data ?? [];
                setItems(list);

                const initialValues = buildInitialFormValues(list);
                initialValuesRef.current = initialValues;
                valuesForm.resetFields();
                valuesForm.setFieldsValue(initialValues);
                setIsDirty(false);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载配置项失败',
                );
            } finally {
                setItemsLoading(false);
            }
        },
        [can, message, valuesForm],
    );

    const loadGroups = useCallback(
        async (keepGroupId?: number | null) => {
            setGroupsLoading(true);
            try {
                const res = await adminHttp.get<
                    ApiResponse<SiteConfigGroupRecord[]>
                >(fetchGroups.url());
                const list = res.data ?? [];
                setGroups(list);
                const targetId =
                    keepGroupId && list.some((g) => g.id === keepGroupId)
                        ? keepGroupId
                        : (list[0]?.id ?? null);
                setActiveGroupId(targetId);
                if (targetId !== null) {
                    void loadItems(targetId);
                } else {
                    setItems([]);
                    initialValuesRef.current = {};
                    valuesForm.resetFields();
                    setIsDirty(false);
                }
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载配置分组失败',
                );
            } finally {
                setGroupsLoading(false);
            }
        },
        [loadItems, message, valuesForm],
    );

    useEffect(() => {
        void loadGroups();
    }, []);

    const syncSharedSiteConfig = useCallback(() => {
        router.reload({ only: ['name', 'siteConfig'] });
    }, []);

    const handleSelectGroup = (groupId: number) => {
        if (groupId === activeGroupId) {
            return;
        }

        const switchGroup = () => {
            setActiveGroupId(groupId);
            setItemKeyword('');
            void loadItems(groupId);
        };

        if (isDirty) {
            modal.confirm({
                title: '当前分组有未保存的更改',
                content: '切换分组将会放弃当前尚未保存的修改，是否继续？',
                okText: '放弃并切换',
                cancelText: '继续编辑',
                onOk: switchGroup,
            });
            return;
        }

        switchGroup();
    };

    const handleCopySnippet = async (groupKey: string, itemKey: string) => {
        const snippet = `SiteConfigService::get('${groupKey}.${itemKey}')`;
        try {
            await navigator.clipboard.writeText(snippet);
            message.success(`已复制：${snippet}`);
        } catch {
            message.error('复制失败，请手动复制');
        }
    };

    const handleResetValues = () => {
        valuesForm.setFieldsValue(initialValuesRef.current);
        setIsDirty(false);
        message.info('已还原当前分组未保存的修改');
    };

    const handleSaveGroup = async () => {
        try {
            const values = await groupForm.validateFields();
            setGroupSubmitting(true);
            let nextGroupId = activeGroupId;
            if (editingGroup) {
                await adminHttp.put(updateGroup.url(editingGroup.id), values);
                message.success('配置分组更新成功');
            } else {
                const res = await adminHttp.post<
                    ApiResponse<SiteConfigGroupRecord>
                >(storeGroup.url(), values);
                nextGroupId = res.data?.id ?? activeGroupId;
                message.success('配置分组创建成功');
            }
            setGroupModalOpen(false);
            void loadGroups(nextGroupId);
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setGroupSubmitting(false);
        }
    };

    const handleDeleteGroup = async (id: number) => {
        try {
            await adminHttp.del(destroyGroup.url(id));
            message.success('分组删除成功');
            void loadGroups(activeGroupId === id ? null : activeGroupId);
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const handleSaveItemDef = async () => {
        if (activeGroupId === null) {
            return;
        }
        try {
            const values = await itemForm.validateFields();
            setItemSubmitting(true);
            const payload = { ...values, group_id: activeGroupId };
            if (editingItem) {
                await adminHttp.put(updateItem.url(editingItem.id), payload);
                message.success('配置项更新成功');
            } else {
                await adminHttp.post(storeItem.url(), payload);
                message.success('配置项创建成功');
            }
            setItemModalOpen(false);
            await Promise.all([
                loadItems(activeGroupId),
                adminHttp
                    .get<ApiResponse<SiteConfigGroupRecord[]>>(
                        fetchGroups.url(),
                    )
                    .then((res) => setGroups(res.data ?? [])),
            ]);
            if (activeGroup?.key === 'web') {
                syncSharedSiteConfig();
            }
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setItemSubmitting(false);
        }
    };

    const handleDeleteItem = async (id: number) => {
        if (activeGroupId === null) {
            return;
        }
        try {
            await adminHttp.del(destroyItem.url(id));
            message.success('删除成功');
            await Promise.all([
                loadItems(activeGroupId),
                adminHttp
                    .get<ApiResponse<SiteConfigGroupRecord[]>>(
                        fetchGroups.url(),
                    )
                    .then((res) => setGroups(res.data ?? [])),
            ]);
            if (activeGroup?.key === 'web') {
                syncSharedSiteConfig();
            }
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const handleSaveAllValues = async () => {
        if (items.length === 0) {
            return;
        }
        try {
            const formValues = valuesForm.getFieldsValue(true);
            setSavingAll(true);
            const configs = items.map((item) => {
                const raw = formValues[`item_${item.id}`];
                let serialized: unknown = raw ?? '';

                if (item.type === 'Switch') {
                    serialized = Boolean(raw);
                } else if (item.type === 'Checkbox') {
                    serialized = Array.isArray(raw) ? raw : [];
                }

                return { id: item.id, value: serialized };
            });

            await adminHttp.put(saveItems.url(), { configs });
            message.success('配置保存成功');
            if (activeGroupId !== null) {
                await loadItems(activeGroupId);
            }
            syncSharedSiteConfig();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '保存失败');
        } finally {
            setSavingAll(false);
        }
    };

    const handleRefreshCache = async () => {
        setRefreshingCache(true);
        try {
            await adminHttp.post(refreshCache.url());
            message.success('配置缓存已刷新');
            syncSharedSiteConfig();
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '刷新缓存失败',
            );
        } finally {
            setRefreshingCache(false);
        }
    };

    const openCreateGroupModal = () => {
        setEditingGroup(null);
        groupForm.resetFields();
        setGroupModalOpen(true);
    };

    const openCreateItemModal = () => {
        setEditingItem(null);
        itemForm.resetFields();
        itemForm.setFieldsValue({
            type: 'Input',
            sort: 0,
        });
        setItemModalOpen(true);
    };

    const renderFieldControl = (item: SiteConfigItemRecord): ReactNode => {
        const parsedOptions = parseJsonSafe<
            Array<{ label: string; value: string }>
        >(item.options_json, []);
        const options = Array.isArray(parsedOptions) ? parsedOptions : [];
        const props = parseJsonSafe<Record<string, unknown>>(
            item.props_json,
            {},
        );

        if (isImageConfigItem(item)) {
            return (
                <ImageConfigInput
                    canUpload={can('system.file.list.upload')}
                    placeholder={
                        typeof props.placeholder === 'string'
                            ? props.placeholder
                            : `请输入 ${item.title} 图片地址或点击上传`
                    }
                    disabled={Boolean(props.disabled)}
                />
            );
        }

        switch (item.type) {
            case 'TextArea':
                return (
                    <Input.TextArea
                        rows={3}
                        placeholder={`请输入${item.title}`}
                        {...props}
                    />
                );
            case 'InputNumber':
                return (
                    <InputNumber
                        style={{ width: '100%', maxWidth: 280 }}
                        placeholder={`请输入${item.title}`}
                        {...props}
                    />
                );
            case 'Switch':
                return <Switch {...props} />;
            case 'Radio':
                return <Radio.Group options={options} {...props} />;
            case 'Checkbox':
                return <Checkbox.Group options={options} {...props} />;
            case 'Input':
            default:
                return (
                    <Input
                        allowClear
                        placeholder={`请输入${item.title}`}
                        {...props}
                    />
                );
        }
    };

    const needsOptionsField =
        watchedItemType === 'Radio' || watchedItemType === 'Checkbox';

    return (
        <>
            <Head title="站点设置" />

            <Flex vertical gap={16}>
                {/* 页面头部 */}
                <Flex justify="space-between" align="center" wrap gap={12}>
                    <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                            站点设置
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            集中维护网站品牌标识、业务参数与缓存同步
                        </Typography.Text>
                    </div>

                    <Space wrap size={8}>
                        {can('system.config.items.refresh') && (
                            <Button
                                icon={<ReloadOutlined />}
                                loading={refreshingCache}
                                onClick={() => void handleRefreshCache()}
                            >
                                刷新缓存
                            </Button>
                        )}
                        {can('system.config.group.create') && (
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={openCreateGroupModal}
                            >
                                新增分组
                            </Button>
                        )}
                    </Space>
                </Flex>

                {/* 双栏站点配置工作区 */}
                <div
                    className="flex flex-col overflow-hidden lg:flex-row"
                    style={{
                        border: `1px solid ${token.colorBorderSecondary}`,
                        borderRadius: token.borderRadiusLG,
                        backgroundColor: token.colorBgContainer,
                        minHeight: 580,
                    }}
                >
                    {/* 左侧配置分组目录栏 */}
                    <aside
                        className="flex w-full shrink-0 flex-col border-b lg:w-68 lg:border-r lg:border-b-0 xl:w-72"
                        style={{
                            borderColor: token.colorBorderSecondary,
                            backgroundColor: token.colorFillQuaternary,
                        }}
                    >
                        <div
                            className="flex items-center justify-between border-b px-4 py-3"
                            style={{ borderColor: token.colorBorderSecondary }}
                        >
                            <Flex align="center" gap={8}>
                                <Typography.Text strong className="text-[13px]">
                                    配置分组
                                </Typography.Text>
                                <Tag
                                    variant="filled"
                                    style={{
                                        marginInlineEnd: 0,
                                        fontSize: 11,
                                    }}
                                >
                                    {groups.length}
                                </Tag>
                            </Flex>
                            {can('system.config.group.create') && (
                                <Button
                                    type="link"
                                    size="small"
                                    icon={<PlusOutlined />}
                                    style={{ paddingInline: 4 }}
                                    onClick={openCreateGroupModal}
                                >
                                    新建
                                </Button>
                            )}
                        </div>

                        <div className="p-3 pb-2">
                            <Input
                                allowClear
                                size="small"
                                placeholder="搜索分组名称或标识..."
                                prefix={
                                    <SearchOutlined
                                        style={{
                                            color: token.colorTextQuaternary,
                                        }}
                                    />
                                }
                                value={groupKeyword}
                                onChange={(e) =>
                                    setGroupKeyword(e.target.value)
                                }
                            />
                        </div>

                        <div className="flex-1 overflow-y-auto px-2.5 pb-3">
                            {groupsLoading && groups.length === 0 ? (
                                <div className="px-2 py-3">
                                    <Skeleton active paragraph={{ rows: 4 }} />
                                </div>
                            ) : filteredGroups.length > 0 ? (
                                <Flex vertical gap={4}>
                                    {filteredGroups.map((group) => {
                                        const isActive =
                                            group.id === activeGroupId;
                                        const isWebGroup = group.key === 'web';

                                        return (
                                            <div
                                                key={group.id}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() =>
                                                    handleSelectGroup(group.id)
                                                }
                                                onKeyDown={(e) => {
                                                    if (
                                                        e.key === 'Enter' ||
                                                        e.key === ' '
                                                    ) {
                                                        e.preventDefault();
                                                        handleSelectGroup(
                                                            group.id,
                                                        );
                                                    }
                                                }}
                                                className="group flex cursor-pointer items-center justify-between gap-2 px-2.5 py-2.5 transition-colors"
                                                style={{
                                                    borderRadius:
                                                        token.borderRadius,
                                                    backgroundColor: isActive
                                                        ? token.colorPrimaryBg
                                                        : 'transparent',
                                                    border: `1px solid ${
                                                        isActive
                                                            ? token.colorPrimaryBorder
                                                            : 'transparent'
                                                    }`,
                                                }}
                                            >
                                                <Flex
                                                    align="center"
                                                    gap={10}
                                                    className="min-w-0 flex-1"
                                                >
                                                    <div
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center"
                                                        style={{
                                                            borderRadius:
                                                                token.borderRadiusSM,
                                                            backgroundColor:
                                                                isActive
                                                                    ? token.colorPrimary
                                                                    : token.colorBgContainer,
                                                            color: isActive
                                                                ? token.colorTextLightSolid
                                                                : token.colorTextSecondary,
                                                            border: isActive
                                                                ? 'none'
                                                                : `1px solid ${token.colorBorderSecondary}`,
                                                        }}
                                                    >
                                                        {isWebGroup ? (
                                                            <GlobalOutlined />
                                                        ) : (
                                                            <AppstoreOutlined />
                                                        )}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <Flex
                                                            align="center"
                                                            gap={6}
                                                        >
                                                            <span
                                                                className="truncate text-[13px] font-medium"
                                                                style={{
                                                                    color: isActive
                                                                        ? token.colorPrimaryText
                                                                        : token.colorText,
                                                                }}
                                                            >
                                                                {group.title}
                                                            </span>
                                                            {typeof group.configs_count ===
                                                                'number' && (
                                                                <span
                                                                    className="shrink-0 rounded-full px-1.5 py-0 text-[11px]"
                                                                    style={{
                                                                        backgroundColor:
                                                                            isActive
                                                                                ? token.colorBgContainer
                                                                                : token.colorFillSecondary,
                                                                        color: token.colorTextSecondary,
                                                                    }}
                                                                >
                                                                    {
                                                                        group.configs_count
                                                                    }
                                                                </span>
                                                            )}
                                                        </Flex>
                                                        <div
                                                            className="truncate font-mono text-[11px]"
                                                            style={{
                                                                color: token.colorTextTertiary,
                                                            }}
                                                        >
                                                            {group.key}
                                                            {group.remark
                                                                ? ` · ${group.remark}`
                                                                : ''}
                                                        </div>
                                                    </div>
                                                </Flex>

                                                <Space
                                                    size={2}
                                                    className={`shrink-0 transition-opacity ${
                                                        isActive
                                                            ? 'opacity-100'
                                                            : 'opacity-0 group-hover:opacity-100'
                                                    }`}
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                >
                                                    {can(
                                                        'system.config.group.update',
                                                    ) && (
                                                        <Tooltip title="编辑分组">
                                                            <Button
                                                                type="text"
                                                                size="small"
                                                                icon={
                                                                    <EditOutlined />
                                                                }
                                                                onClick={() => {
                                                                    setEditingGroup(
                                                                        group,
                                                                    );
                                                                    groupForm.setFieldsValue(
                                                                        group,
                                                                    );
                                                                    setGroupModalOpen(
                                                                        true,
                                                                    );
                                                                }}
                                                            />
                                                        </Tooltip>
                                                    )}
                                                    {can(
                                                        'system.config.group.delete',
                                                    ) && (
                                                        <Popconfirm
                                                            title="确认删除该配置分组？"
                                                            description="仅当分组下无配置项时才允许删除。"
                                                            onConfirm={() =>
                                                                void handleDeleteGroup(
                                                                    group.id,
                                                                )
                                                            }
                                                        >
                                                            <Tooltip title="删除分组">
                                                                <Button
                                                                    type="text"
                                                                    size="small"
                                                                    danger
                                                                    icon={
                                                                        <DeleteOutlined />
                                                                    }
                                                                />
                                                            </Tooltip>
                                                        </Popconfirm>
                                                    )}
                                                </Space>
                                            </div>
                                        );
                                    })}
                                </Flex>
                            ) : (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description={
                                        groupKeyword
                                            ? '未找到匹配分组'
                                            : '暂无配置分组'
                                    }
                                />
                            )}
                        </div>
                    </aside>

                    {/* 右侧配置项编辑工作区 */}
                    <section className="flex min-w-0 flex-1 flex-col">
                        {/* 工作区顶部栏 */}
                        <div
                            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
                            style={{ borderColor: token.colorBorderSecondary }}
                        >
                            <div className="min-w-0">
                                <Flex align="center" gap={8} wrap>
                                    {activeGroup?.key === 'web' ? (
                                        <GlobalOutlined
                                            style={{
                                                color: token.colorPrimary,
                                                fontSize: 16,
                                            }}
                                        />
                                    ) : (
                                        <SettingOutlined
                                            style={{
                                                color: token.colorPrimary,
                                                fontSize: 16,
                                            }}
                                        />
                                    )}
                                    <Typography.Title
                                        level={5}
                                        style={{ margin: 0 }}
                                    >
                                        {activeGroup?.title ?? '配置项管理'}
                                    </Typography.Title>
                                    {activeGroup && (
                                        <>
                                            <Tag
                                                variant="filled"
                                                style={{
                                                    marginInlineEnd: 0,
                                                    fontFamily: 'monospace',
                                                }}
                                            >
                                                {activeGroup.key}
                                            </Tag>
                                            <Tag
                                                variant="filled"
                                                style={{ marginInlineEnd: 0 }}
                                            >
                                                共 {items.length} 项
                                            </Tag>
                                            {isDirty && (
                                                <Badge
                                                    status="warning"
                                                    text={
                                                        <Typography.Text
                                                            type="warning"
                                                            className="text-xs"
                                                        >
                                                            有未保存更改
                                                        </Typography.Text>
                                                    }
                                                />
                                            )}
                                        </>
                                    )}
                                </Flex>
                                {activeGroup?.remark && (
                                    <Typography.Text
                                        type="secondary"
                                        className="mt-0.5 block text-xs"
                                    >
                                        {activeGroup.remark}
                                    </Typography.Text>
                                )}
                            </div>

                            {activeGroup && (
                                <Space wrap size={8}>
                                    {items.length > 3 && (
                                        <Input
                                            allowClear
                                            placeholder="筛选配置项..."
                                            prefix={
                                                <SearchOutlined
                                                    style={{
                                                        color: token.colorTextQuaternary,
                                                    }}
                                                />
                                            }
                                            style={{ width: 180 }}
                                            value={itemKeyword}
                                            onChange={(e) =>
                                                setItemKeyword(e.target.value)
                                            }
                                        />
                                    )}
                                    {can('system.config.items.create') && (
                                        <Button
                                            icon={<PlusOutlined />}
                                            onClick={openCreateItemModal}
                                        >
                                            新增配置项
                                        </Button>
                                    )}
                                    {can('system.config.items.save') &&
                                        items.length > 0 && (
                                            <Button
                                                type="primary"
                                                icon={<SaveOutlined />}
                                                loading={savingAll}
                                                onClick={() =>
                                                    void handleSaveAllValues()
                                                }
                                            >
                                                保存设置
                                            </Button>
                                        )}
                                </Space>
                            )}
                        </div>

                        {/* 主体表单内容区 */}
                        <div className="flex-1 overflow-y-auto px-5 py-5">
                            {itemsLoading ? (
                                <Flex vertical gap={20}>
                                    <Skeleton active paragraph={{ rows: 2 }} />
                                    <Skeleton active paragraph={{ rows: 2 }} />
                                    <Skeleton active paragraph={{ rows: 2 }} />
                                </Flex>
                            ) : !activeGroup ? (
                                <div className="py-16">
                                    <Empty description="请先在左侧选择或创建一个配置分组" />
                                </div>
                            ) : items.length === 0 ? (
                                <div className="py-16">
                                    <Empty description="当前分组暂无配置项">
                                        {can('system.config.items.create') && (
                                            <Button
                                                type="primary"
                                                icon={<PlusOutlined />}
                                                onClick={openCreateItemModal}
                                            >
                                                新增首个配置项
                                            </Button>
                                        )}
                                    </Empty>
                                </div>
                            ) : (
                                <>
                                    {webPreviewData && (
                                        <WebBrandPreview
                                            title={webPreviewData.title}
                                            logo={webPreviewData.logo}
                                            subtitle={webPreviewData.subtitle}
                                            describe={webPreviewData.describe}
                                            isDirty={isDirty}
                                        />
                                    )}

                                    {visibleItemCount === 0 && (
                                        <div className="py-12">
                                            <Empty description="未找到匹配的配置项" />
                                        </div>
                                    )}

                                    <Form
                                        form={valuesForm}
                                        layout="vertical"
                                        onValuesChange={() => setIsDirty(true)}
                                        className={
                                            visibleItemCount === 0
                                                ? 'hidden'
                                                : undefined
                                        }
                                    >
                                        <Flex vertical gap={12}>
                                            {items.map((item) => {
                                                const isHidden =
                                                    filteredItemIds !== null &&
                                                    !filteredItemIds.has(
                                                        item.id,
                                                    );
                                                const configPath = `${activeGroup.key}.${item.key}`;
                                                const displayType =
                                                    isImageConfigItem(item)
                                                        ? '图片'
                                                        : (CONFIG_TYPE_LABEL_MAP[
                                                              item.type
                                                          ] ?? item.type);

                                                return (
                                                    <div
                                                        key={item.id}
                                                        className={`p-4 transition-colors${isHidden ? ' hidden' : ''}`}
                                                        style={{
                                                            borderRadius:
                                                                token.borderRadius,
                                                            border: `1px solid ${token.colorBorderSecondary}`,
                                                            backgroundColor:
                                                                token.colorBgContainer,
                                                        }}
                                                    >
                                                        <Flex
                                                            justify="space-between"
                                                            align="flex-start"
                                                            gap={12}
                                                            wrap
                                                            className="mb-2.5"
                                                        >
                                                            <div className="min-w-0 flex-1">
                                                                <Flex
                                                                    align="center"
                                                                    gap={8}
                                                                    wrap
                                                                >
                                                                    <Typography.Text
                                                                        strong
                                                                        className="text-sm"
                                                                    >
                                                                        {
                                                                            item.title
                                                                        }
                                                                    </Typography.Text>
                                                                    <Tag
                                                                        variant="filled"
                                                                        style={{
                                                                            marginInlineEnd: 0,
                                                                            fontSize: 11,
                                                                        }}
                                                                    >
                                                                        {
                                                                            displayType
                                                                        }
                                                                    </Tag>
                                                                </Flex>
                                                                {item.describe && (
                                                                    <Typography.Text
                                                                        type="secondary"
                                                                        className="mt-1 block text-xs"
                                                                    >
                                                                        {
                                                                            item.describe
                                                                        }
                                                                    </Typography.Text>
                                                                )}
                                                            </div>

                                                            <Space
                                                                size={4}
                                                                className="shrink-0"
                                                            >
                                                                <Tooltip
                                                                    title={`点击复制：SiteConfigService::get('${configPath}')`}
                                                                >
                                                                    <Button
                                                                        type="text"
                                                                        size="small"
                                                                        icon={
                                                                            <CodeOutlined />
                                                                        }
                                                                        onClick={() =>
                                                                            void handleCopySnippet(
                                                                                activeGroup.key,
                                                                                item.key,
                                                                            )
                                                                        }
                                                                        style={{
                                                                            fontFamily:
                                                                                'monospace',
                                                                            fontSize: 12,
                                                                            color: token.colorTextSecondary,
                                                                        }}
                                                                    >
                                                                        {
                                                                            configPath
                                                                        }
                                                                        <CopyOutlined
                                                                            style={{
                                                                                fontSize: 11,
                                                                                marginInlineStart: 4,
                                                                            }}
                                                                        />
                                                                    </Button>
                                                                </Tooltip>

                                                                {can(
                                                                    'system.config.items.update',
                                                                ) && (
                                                                    <Tooltip title="编辑配置项定义">
                                                                        <Button
                                                                            type="text"
                                                                            size="small"
                                                                            icon={
                                                                                <EditOutlined />
                                                                            }
                                                                            onClick={() => {
                                                                                setEditingItem(
                                                                                    item,
                                                                                );
                                                                                itemForm.setFieldsValue(
                                                                                    {
                                                                                        ...item,
                                                                                        values:
                                                                                            typeof item.values ===
                                                                                            'string'
                                                                                                ? item.values
                                                                                                : JSON.stringify(
                                                                                                      item.values ??
                                                                                                          '',
                                                                                                  ),
                                                                                    },
                                                                                );
                                                                                setItemModalOpen(
                                                                                    true,
                                                                                );
                                                                            }}
                                                                        />
                                                                    </Tooltip>
                                                                )}

                                                                {can(
                                                                    'system.config.items.delete',
                                                                ) && (
                                                                    <Popconfirm
                                                                        title="确认删除该配置项？"
                                                                        description="删除后使用该键名读取配置将回退到默认值。"
                                                                        onConfirm={() =>
                                                                            void handleDeleteItem(
                                                                                item.id,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Tooltip title="删除配置项">
                                                                            <Button
                                                                                type="text"
                                                                                size="small"
                                                                                danger
                                                                                icon={
                                                                                    <DeleteOutlined />
                                                                                }
                                                                            />
                                                                        </Tooltip>
                                                                    </Popconfirm>
                                                                )}
                                                            </Space>
                                                        </Flex>

                                                        <div className="max-w-2xl">
                                                            <Form.Item
                                                                name={`item_${item.id}`}
                                                                valuePropName={
                                                                    item.type ===
                                                                    'Switch'
                                                                        ? 'checked'
                                                                        : 'value'
                                                                }
                                                                style={{
                                                                    marginBottom: 0,
                                                                }}
                                                            >
                                                                {renderFieldControl(
                                                                    item,
                                                                )}
                                                            </Form.Item>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </Flex>
                                    </Form>
                                </>
                            )}
                        </div>

                        {/* 底部操作栏 */}
                        {activeGroup &&
                            items.length > 0 &&
                            can('system.config.items.save') && (
                                <div
                                    className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3"
                                    style={{
                                        borderColor: token.colorBorderSecondary,
                                        backgroundColor:
                                            token.colorFillQuaternary,
                                    }}
                                >
                                    <Flex align="center" gap={8}>
                                        {isDirty ? (
                                            <Badge
                                                status="warning"
                                                text={
                                                    <Typography.Text className="text-xs">
                                                        检测到未保存的修改，保存后将立即同步全站缓存
                                                    </Typography.Text>
                                                }
                                            />
                                        ) : (
                                            <>
                                                <CheckCircleOutlined
                                                    style={{
                                                        color: token.colorSuccess,
                                                    }}
                                                />
                                                <Typography.Text
                                                    type="secondary"
                                                    className="text-xs"
                                                >
                                                    当前分组共 {items.length}{' '}
                                                    项配置，已与系统缓存同步
                                                </Typography.Text>
                                            </>
                                        )}
                                    </Flex>

                                    <Space size={8}>
                                        <Button
                                            icon={<RollbackOutlined />}
                                            disabled={!isDirty || savingAll}
                                            onClick={handleResetValues}
                                        >
                                            重置修改
                                        </Button>
                                        <Button
                                            type="primary"
                                            icon={<SaveOutlined />}
                                            loading={savingAll}
                                            onClick={() =>
                                                void handleSaveAllValues()
                                            }
                                        >
                                            保存全部设置
                                        </Button>
                                    </Space>
                                </div>
                            )}
                    </section>
                </div>
            </Flex>

            {/* 新增 / 编辑配置分组弹窗 */}
            <Modal
                title={editingGroup ? '编辑配置分组' : '新增配置分组'}
                open={groupModalOpen}
                confirmLoading={groupSubmitting}
                onOk={() => void handleSaveGroup()}
                onCancel={() => setGroupModalOpen(false)}
                destroyOnHidden
            >
                <Form
                    form={groupForm}
                    layout="vertical"
                    style={{ marginTop: 12 }}
                >
                    <Form.Item
                        name="title"
                        label="分组标题"
                        rules={[{ required: true, message: '请输入分组标题' }]}
                    >
                        <Input placeholder="例如：网站设置" />
                    </Form.Item>
                    <Form.Item
                        name="key"
                        label="分组标识"
                        extra="用于程序读取配置，例如 web、mail、storage"
                        rules={[{ required: true, message: '请输入分组标识' }]}
                    >
                        <Input placeholder="例如：web" />
                    </Form.Item>
                    <Form.Item name="remark" label="分组说明">
                        <Input.TextArea
                            rows={3}
                            placeholder="简要说明该分组下配置项的用途"
                        />
                    </Form.Item>
                </Form>
            </Modal>

            {/* 新增 / 编辑配置项弹窗 */}
            <Modal
                title={editingItem ? '编辑配置项' : '新增配置项'}
                open={itemModalOpen}
                width={680}
                confirmLoading={itemSubmitting}
                onOk={() => void handleSaveItemDef()}
                onCancel={() => setItemModalOpen(false)}
                destroyOnHidden
            >
                <Form
                    form={itemForm}
                    layout="vertical"
                    style={{ marginTop: 12 }}
                >
                    <Row gutter={16}>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                name="title"
                                label="配置标题"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入配置标题',
                                    },
                                ]}
                            >
                                <Input placeholder="例如：网站标题" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                name="key"
                                label="配置键名"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入配置键名',
                                    },
                                    { min: 2, message: '至少 2 个字符' },
                                ]}
                            >
                                <Input placeholder="例如：title" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                name="type"
                                label="控件类型"
                                rules={[{ required: true }]}
                            >
                                <Select
                                    options={CONFIG_TYPES.map((item) => ({
                                        label: item.label,
                                        value: item.value,
                                    }))}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="sort" label="排序权重">
                                <InputNumber
                                    min={0}
                                    style={{ width: '100%' }}
                                    placeholder="数值越大越靠前"
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item
                                name="values"
                                label="默认值"
                                extra={
                                    watchedItemType === 'Switch'
                                        ? '开关类型请填写 1（开启）或 0（关闭）'
                                        : watchedItemType === 'Image'
                                          ? '可填写默认图片 URL，或在保存后直接上传图片'
                                          : undefined
                                }
                            >
                                <Input placeholder="可选，配置项初始默认值" />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="describe" label="配置说明">
                                <Input.TextArea
                                    rows={2}
                                    placeholder="向管理员说明该配置项的作用与生效范围"
                                />
                            </Form.Item>
                        </Col>
                        {needsOptionsField && (
                            <Col xs={24} sm={12}>
                                <Form.Item
                                    name="options"
                                    label="选项配置（每行 value=label）"
                                >
                                    <Input.TextArea
                                        rows={3}
                                        placeholder={'0=关闭\n1=开启'}
                                    />
                                </Form.Item>
                            </Col>
                        )}
                        <Col xs={24} sm={needsOptionsField ? 12 : 24}>
                            <Form.Item
                                name="props"
                                label="组件属性（每行 key=value）"
                            >
                                <Input.TextArea
                                    rows={3}
                                    placeholder={
                                        'disabled=false\nplaceholder=请输入内容'
                                    }
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </>
    );
}
