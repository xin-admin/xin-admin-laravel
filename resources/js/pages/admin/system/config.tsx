import {
    CopyOutlined,
    DeleteOutlined,
    EditOutlined,
    MoreOutlined,
    PictureOutlined,
    PlusOutlined,
    ReloadOutlined,
    SaveOutlined,
    SearchOutlined,
    SettingOutlined,
    UploadOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import type { MenuProps, UploadProps } from 'antd';
import {
    App,
    Button,
    Card,
    Checkbox,
    Col,
    Dropdown,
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
import { useAdminAuth } from '@/hooks/use-admin-auth';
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
    value: SiteConfigTypeValue;
}[] = [
    { label: '单行文本 (Input)', value: 'Input' },
    { label: '多行文本 (TextArea)', value: 'TextArea' },
    { label: '图片上传 (Image)', value: 'Image' },
    { label: '数字输入 (InputNumber)', value: 'InputNumber' },
    { label: '开关 (Switch)', value: 'Switch' },
    { label: '单选框 (Radio)', value: 'Radio' },
    { label: '多选框 (Checkbox)', value: 'Checkbox' },
];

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
    placeholder = '请输入图片地址或点击上传',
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

            const res = await adminHttp.upload<ApiResponse<SysFileRecord>>(
                uploadSysFile.url(),
                formData,
            );
            const uploaded = res?.data;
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
        <Flex align="center" gap={8}>
            <div
                className="flex shrink-0 items-center justify-center overflow-hidden"
                style={{
                    width: 32,
                    height: 32,
                    borderRadius: token.borderRadiusSM,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    backgroundColor: token.colorFillQuaternary,
                }}
            >
                {trimmedValue && !imageError ? (
                    <Image
                        src={trimmedValue}
                        alt="图片"
                        width={28}
                        height={28}
                        style={{ objectFit: 'contain', display: 'block' }}
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <PictureOutlined
                        style={{
                            fontSize: 14,
                            color: token.colorTextQuaternary,
                        }}
                    />
                )}
            </div>

            <Input
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                allowClear
                disabled={disabled}
                placeholder={placeholder}
                className="min-w-0 flex-1"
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
                        上传
                    </Button>
                </Upload>
            )}
        </Flex>
    );
}

export default function AdminSiteConfigsPage() {
    const { message, modal } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();

    const [groups, setGroups] = useState<SiteConfigGroupRecord[]>([]);
    const [groupsLoading, setGroupsLoading] = useState(false);
    const [groupKeyword, setGroupKeyword] = useState('');
    const [activeGroupId, setActiveGroupId] = useState<number | null>(null);

    const [items, setItems] = useState<SiteConfigItemRecord[]>([]);
    const [itemsLoading, setItemsLoading] = useState(false);
    const [savingAll, setSavingAll] = useState(false);
    const [refreshingCache, setRefreshingCache] = useState(false);
    const [isDirty, setIsDirty] = useState(false);

    const initialValuesRef = useRef<Record<string, unknown>>({});
    const [valuesForm] = Form.useForm();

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

    const cardHeaderStyle = useMemo(
        () => ({
            backgroundColor: token.colorFillAlter,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
        }),
        [token.colorFillAlter, token.colorBorderSecondary],
    );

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
                group.key.toLowerCase().includes(kw),
        );
    }, [groups, groupKeyword]);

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
            void loadItems(groupId);
        };

        if (isDirty) {
            modal.confirm({
                title: '当前分组有未保存的更改',
                content: '切换分组将放弃未保存的修改，是否继续？',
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
            message.error('复制失败');
        }
    };

    const handleResetValues = () => {
        valuesForm.setFieldsValue(initialValuesRef.current);
        setIsDirty(false);
        message.info('已重置未保存的修改');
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

    const handleDeleteGroup = useCallback(
        (group: SiteConfigGroupRecord) => {
            modal.confirm({
                title: `确认删除分组「${group.title}」？`,
                content: '仅当分组下无配置项时才允许删除。',
                okText: '确认删除',
                cancelText: '取消',
                okButtonProps: { danger: true },
                onOk: async () => {
                    try {
                        await adminHttp.del(destroyGroup.url(group.id));
                        message.success('分组删除成功');
                        void loadGroups(
                            activeGroupId === group.id ? null : activeGroupId,
                        );
                    } catch (error) {
                        message.error(
                            error instanceof Error ? error.message : '删除失败',
                        );
                    }
                },
            });
        },
        [modal, message, loadGroups, activeGroupId],
    );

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
                            : `请输入${item.title}地址或点击上传`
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
                        style={{ width: '100%', maxWidth: 260 }}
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

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                {/* 左侧配置分组卡片 */}
                <Card
                    size="small"
                    variant="outlined"
                    className="w-full shrink-0 lg:w-64"
                    title={
                        <Space size={6}>
                            <SettingOutlined
                                style={{ color: token.colorPrimary }}
                            />
                            <span>配置分组</span>
                        </Space>
                    }
                    extra={
                        <Space size={2}>
                            {can('system.config.group.create') && (
                                <Tooltip title="新建分组">
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<PlusOutlined />}
                                        onClick={openCreateGroupModal}
                                    />
                                </Tooltip>
                            )}
                            <Tooltip title="刷新分组">
                                <Button
                                    type="text"
                                    size="small"
                                    icon={<ReloadOutlined />}
                                    onClick={() =>
                                        void loadGroups(activeGroupId)
                                    }
                                />
                            </Tooltip>
                        </Space>
                    }
                    styles={{
                        header: cardHeaderStyle,
                        body: { padding: 12 },
                    }}
                >
                    <Flex vertical gap={10}>
                        <Input
                            allowClear
                            placeholder="请输入分组名称或标识"
                            prefix={
                                <SearchOutlined
                                    style={{ color: token.colorTextQuaternary }}
                                />
                            }
                            value={groupKeyword}
                            onChange={(e) => setGroupKeyword(e.target.value)}
                        />

                        <div className="max-h-[600px] min-h-48 overflow-y-auto">
                            {groupsLoading && groups.length === 0 ? (
                                <Skeleton active paragraph={{ rows: 4 }} />
                            ) : filteredGroups.length > 0 ? (
                                <Flex vertical gap={4}>
                                    {filteredGroups.map((group) => {
                                        const isActive =
                                            group.id === activeGroupId;
                                        const groupMenuItems: NonNullable<
                                            MenuProps['items']
                                        > = [];

                                        if (can('system.config.group.update')) {
                                            groupMenuItems.push({
                                                key: 'edit',
                                                label: '编辑分组',
                                                icon: <EditOutlined />,
                                                onClick: () => {
                                                    setEditingGroup(group);
                                                    groupForm.setFieldsValue(
                                                        group,
                                                    );
                                                    setGroupModalOpen(true);
                                                },
                                            });
                                        }
                                        if (can('system.config.group.delete')) {
                                            groupMenuItems.push({
                                                key: 'delete',
                                                label: '删除分组',
                                                icon: <DeleteOutlined />,
                                                danger: true,
                                                onClick: () =>
                                                    handleDeleteGroup(group),
                                            });
                                        }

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
                                                className="group flex cursor-pointer items-center justify-between gap-2 px-3 py-2 transition-colors"
                                                style={{
                                                    borderRadius:
                                                        token.borderRadiusSM,
                                                    backgroundColor: isActive
                                                        ? token.colorPrimaryBg
                                                        : 'transparent',
                                                    borderLeft: `3px solid ${
                                                        isActive
                                                            ? token.colorPrimary
                                                            : 'transparent'
                                                    }`,
                                                }}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div
                                                        className="truncate text-[13px]"
                                                        style={{
                                                            fontWeight: isActive
                                                                ? 600
                                                                : 400,
                                                            color: isActive
                                                                ? token.colorPrimary
                                                                : token.colorText,
                                                        }}
                                                    >
                                                        {group.title}
                                                    </div>
                                                    <div
                                                        className="truncate font-mono text-xs"
                                                        style={{
                                                            color: token.colorTextTertiary,
                                                        }}
                                                    >
                                                        {group.key}
                                                    </div>
                                                </div>

                                                {groupMenuItems.length > 0 && (
                                                    <span
                                                        className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    >
                                                        <Dropdown
                                                            trigger={['click']}
                                                            placement="bottomRight"
                                                            menu={{
                                                                items: groupMenuItems,
                                                            }}
                                                        >
                                                            <Button
                                                                type="text"
                                                                size="small"
                                                                aria-label="分组操作"
                                                                icon={
                                                                    <MoreOutlined />
                                                                }
                                                                style={{
                                                                    width: 22,
                                                                    height: 22,
                                                                    padding: 0,
                                                                    color: token.colorTextSecondary,
                                                                }}
                                                            />
                                                        </Dropdown>
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </Flex>
                            ) : (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="暂无配置分组"
                                />
                            )}
                        </div>
                    </Flex>
                </Card>

                {/* 右侧配置表单卡片 */}
                <Card
                    size="small"
                    variant="outlined"
                    className="min-w-0 flex-1"
                    title={
                        <Space size={8} wrap>
                            <span>{activeGroup?.title ?? '参数配置'}</span>
                            {activeGroup && (
                                <Tag
                                    style={{
                                        marginInlineEnd: 0,
                                        fontFamily: 'monospace',
                                        fontWeight: 400,
                                    }}
                                >
                                    {activeGroup.key}
                                </Tag>
                            )}
                            {activeGroup?.remark && (
                                <Typography.Text
                                    type="secondary"
                                    className="text-xs font-normal"
                                >
                                    {activeGroup.remark}
                                </Typography.Text>
                            )}
                        </Space>
                    }
                    extra={
                        <Space size={8}>
                            {can('system.config.items.refresh') && (
                                <Button
                                    size="small"
                                    icon={<ReloadOutlined />}
                                    loading={refreshingCache}
                                    onClick={() => void handleRefreshCache()}
                                >
                                    刷新缓存
                                </Button>
                            )}
                            {activeGroup &&
                                can('system.config.items.create') && (
                                    <Button
                                        size="small"
                                        type="primary"
                                        icon={<PlusOutlined />}
                                        onClick={openCreateItemModal}
                                    >
                                        新增配置项
                                    </Button>
                                )}
                        </Space>
                    }
                    styles={{
                        header: cardHeaderStyle,
                        body: { padding: '20px 24px' },
                    }}
                >
                    {itemsLoading ? (
                        <Flex vertical gap={16} className="max-w-3xl">
                            <Skeleton active paragraph={{ rows: 2 }} />
                            <Skeleton active paragraph={{ rows: 2 }} />
                            <Skeleton active paragraph={{ rows: 2 }} />
                        </Flex>
                    ) : !activeGroup ? (
                        <div className="py-16">
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="请先在左侧选择或创建一个配置分组"
                            />
                        </div>
                    ) : items.length === 0 ? (
                        <div className="py-16">
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="当前分组暂无配置项"
                            />
                        </div>
                    ) : (
                        <Form
                            form={valuesForm}
                            labelCol={{
                                xs: { span: 24 },
                                sm: { flex: '130px' },
                            }}
                            wrapperCol={{ xs: { span: 24 }, sm: { flex: 1 } }}
                            className="max-w-3xl"
                            onValuesChange={() => setIsDirty(true)}
                        >
                            {items.map((item) => {
                                const configPath = `${activeGroup.key}.${item.key}`;

                                return (
                                    <Form.Item
                                        key={item.id}
                                        label={item.title}
                                        extra={
                                            <Space
                                                size={8}
                                                wrap
                                                className="mt-1 text-xs"
                                            >
                                                {item.describe && (
                                                    <span>{item.describe}</span>
                                                )}
                                                <Tooltip
                                                    title={`点击复制：SiteConfigService::get('${configPath}')`}
                                                >
                                                    <button
                                                        type="button"
                                                        className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-mono text-xs hover:underline"
                                                        style={{
                                                            color: token.colorTextTertiary,
                                                        }}
                                                        onClick={() =>
                                                            void handleCopySnippet(
                                                                activeGroup.key,
                                                                item.key,
                                                            )
                                                        }
                                                    >
                                                        <span>
                                                            {configPath}
                                                        </span>
                                                        <CopyOutlined
                                                            style={{
                                                                fontSize: 11,
                                                            }}
                                                        />
                                                    </button>
                                                </Tooltip>
                                            </Space>
                                        }
                                    >
                                        <div className="group flex items-start gap-2">
                                            <div className="min-w-0 flex-1">
                                                <Form.Item
                                                    name={`item_${item.id}`}
                                                    valuePropName={
                                                        item.type === 'Switch'
                                                            ? 'checked'
                                                            : 'value'
                                                    }
                                                    noStyle
                                                >
                                                    {renderFieldControl(item)}
                                                </Form.Item>
                                            </div>

                                            <Space
                                                size={2}
                                                className="shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                                            >
                                                {can(
                                                    'system.config.items.update',
                                                ) && (
                                                    <Tooltip title="编辑配置项">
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
                                        </div>
                                    </Form.Item>
                                );
                            })}

                            {can('system.config.items.save') && (
                                <Form.Item
                                    wrapperCol={{
                                        xs: { span: 24 },
                                        sm: { offset: 0, flex: 1 },
                                    }}
                                    className="mb-0! border-t pt-4"
                                    style={{
                                        borderColor: token.colorBorderSecondary,
                                    }}
                                >
                                    <div className="sm:pl-[130px]">
                                        <Space size={10}>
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
                                            <Button
                                                icon={<ReloadOutlined />}
                                                disabled={!isDirty || savingAll}
                                                onClick={handleResetValues}
                                            >
                                                重置
                                            </Button>
                                        </Space>
                                    </div>
                                </Form.Item>
                            )}
                        </Form>
                    )}
                </Card>
            </div>

            {/* 新增 / 编辑配置分组弹窗 */}
            <Modal
                title={editingGroup ? '编辑配置分组' : '新增配置分组'}
                open={groupModalOpen}
                confirmLoading={groupSubmitting}
                onOk={() => void handleSaveGroup()}
                onCancel={() => setGroupModalOpen(false)}
                destroyOnHidden
            >
                <Form form={groupForm} layout="vertical" className="mt-3">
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
                        <Input.TextArea rows={2} placeholder="选填" />
                    </Form.Item>
                </Form>
            </Modal>

            {/* 新增 / 编辑配置项弹窗 */}
            <Modal
                title={editingItem ? '编辑配置项' : '新增配置项'}
                open={itemModalOpen}
                width={640}
                confirmLoading={itemSubmitting}
                onOk={() => void handleSaveItemDef()}
                onCancel={() => setItemModalOpen(false)}
                destroyOnHidden
            >
                <Form form={itemForm} layout="vertical" className="mt-3">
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
                                <Select options={CONFIG_TYPES} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="sort" label="排序">
                                <InputNumber
                                    min={0}
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="values" label="默认值">
                                <Input placeholder="可选，配置项默认值" />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="describe" label="配置说明">
                                <Input.TextArea rows={2} placeholder="选填" />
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
