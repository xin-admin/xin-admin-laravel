import {
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
    SaveOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import {
    App,
    Button,
    Card,
    Checkbox,
    Col,
    Divider,
    Empty,
    Flex,
    Form,
    Input,
    InputNumber,
    Menu,
    Modal,
    Popconfirm,
    Radio,
    Row,
    Select,
    Space,
    Switch,
    Typography,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { adminHttp } from '@/lib/admin-http';
import type {
    ApiResponse,
    SiteConfigGroupRecord,
    SiteConfigItemRecord,
    SiteConfigTypeValue,
} from '@/types';

const CONFIG_TYPES: { label: string; value: SiteConfigTypeValue }[] = [
    { label: '单行文本 (Input)', value: 'Input' },
    { label: '多行文本 (TextArea)', value: 'TextArea' },
    { label: '数字输入 (InputNumber)', value: 'InputNumber' },
    { label: '开关 (Switch)', value: 'Switch' },
    { label: '单选框 (Radio)', value: 'Radio' },
    { label: '多选框 (Checkbox)', value: 'Checkbox' },
];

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

export default function AdminSiteConfigsPage() {
    const { message } = App.useApp();
    const { can } = useAdminAuth();

    const [groups, setGroups] = useState<SiteConfigGroupRecord[]>([]);
    const [activeGroupId, setActiveGroupId] = useState<number | null>(null);
    const [items, setItems] = useState<SiteConfigItemRecord[]>([]);
    const [itemsLoading, setItemsLoading] = useState(false);
    const [savingAll, setSavingAll] = useState(false);

    const [valuesForm] = Form.useForm();

    const [groupModalOpen, setGroupModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<SiteConfigGroupRecord | null>(null);
    const [groupSubmitting, setGroupSubmitting] = useState(false);
    const [groupForm] = Form.useForm();

    const [itemModalOpen, setItemModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<SiteConfigItemRecord | null>(null);
    const [itemSubmitting, setItemSubmitting] = useState(false);
    const [itemForm] = Form.useForm();

    const activeGroup = useMemo(
        () => groups.find((g) => g.id === activeGroupId) ?? null,
        [groups, activeGroupId],
    );

    const loadItems = useCallback(
        async (groupId: number) => {
            if (!can('system.config.items.query')) {
                return;
            }
            setItemsLoading(true);
            try {
                const res = await adminHttp.get<ApiResponse<SiteConfigItemRecord[]>>(
                    fetchItems.url({ query: { group_id: groupId } }),
                );
                const list = res.data ?? [];
                setItems(list);

                const initialValues: Record<string, unknown> = {};
                for (const item of list) {
                    initialValues[`item_${item.id}`] = item.values;
                }
                valuesForm.setFieldsValue(initialValues);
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
            try {
                const res = await adminHttp.get<ApiResponse<SiteConfigGroupRecord[]>>(
                    fetchGroups.url(),
                );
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
                }
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载配置分组失败',
                );
            }
        },
        [loadItems, message],
    );

    useEffect(() => {
        void loadGroups();
    }, []);

    const handleSaveGroup = async () => {
        try {
            const values = await groupForm.validateFields();
            setGroupSubmitting(true);
            if (editingGroup) {
                await adminHttp.put(updateGroup.url(editingGroup.id), values);
                message.success('配置分组更新成功');
            } else {
                await adminHttp.post(storeGroup.url(), values);
                message.success('配置分组创建成功');
            }
            setGroupModalOpen(false);
            void loadGroups(activeGroupId);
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
            void loadItems(activeGroupId);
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
            void loadItems(activeGroupId);
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const handleSaveAllValues = async () => {
        if (items.length === 0) {
            return;
        }
        try {
            const formValues = valuesForm.getFieldsValue();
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
                void loadItems(activeGroupId);
            }
        } catch (error) {
            message.error(error instanceof Error ? error.message : '保存失败');
        } finally {
            setSavingAll(false);
        }
    };

    const handleRefreshCache = async () => {
        try {
            await adminHttp.post(refreshCache.url());
            message.success('配置缓存已刷新');
        } catch (error) {
            message.error(error instanceof Error ? error.message : '刷新缓存失败');
        }
    };

    const renderFieldControl = (item: SiteConfigItemRecord) => {
        const parsedOptions = parseJsonSafe<Array<{ label: string; value: string }>>(
            item.options_json,
            [],
        );
        const options = Array.isArray(parsedOptions) ? parsedOptions : [];
        const props = parseJsonSafe<Record<string, unknown>>(item.props_json, {});

        switch (item.type) {
            case 'TextArea':
                return <Input.TextArea rows={3} {...props} />;
            case 'InputNumber':
                return <InputNumber style={{ width: '100%' }} {...props} />;
            case 'Switch':
                return <Switch {...props} />;
            case 'Radio':
                return <Radio.Group options={options} {...props} />;
            case 'Checkbox':
                return <Checkbox.Group options={options} {...props} />;
            case 'Input':
            default:
                return <Input {...props} />;
        }
    };

    return (
        <>
            <Head title="站点设置" />

            <Flex vertical gap={16}>
                <div>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                        站点设置
                    </Typography.Title>
                    <Typography.Text type="secondary">
                        按分组动态管理系统配置项并实时同步缓存
                    </Typography.Text>
                </div>

                <Row gutter={[16, 16]}>
                    <Col xs={24} lg={6}>
                        <Card
                            title="配置分组"
                            size="small"
                            extra={
                                can('system.config.group.create') && (
                                    <Button
                                        type="primary"
                                        size="small"
                                        icon={<PlusOutlined />}
                                        onClick={() => {
                                            setEditingGroup(null);
                                            groupForm.resetFields();
                                            setGroupModalOpen(true);
                                        }}
                                    >
                                        新增
                                    </Button>
                                )
                            }
                        >
                            {groups.length > 0 ? (
                                <Menu
                                    mode="inline"
                                    selectedKeys={
                                        activeGroupId !== null
                                            ? [String(activeGroupId)]
                                            : []
                                    }
                                    onClick={({ key }) => {
                                        const id = Number(key);
                                        setActiveGroupId(id);
                                        void loadItems(id);
                                    }}
                                    items={groups.map((group) => ({
                                        key: String(group.id),
                                        label: (
                                            <Flex justify="space-between" align="center">
                                                <span>{group.title}</span>
                                                <Space
                                                    size={2}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {can('system.config.group.update') && (
                                                        <Button
                                                            type="text"
                                                            size="small"
                                                            icon={<EditOutlined />}
                                                            onClick={() => {
                                                                setEditingGroup(group);
                                                                groupForm.setFieldsValue(group);
                                                                setGroupModalOpen(true);
                                                            }}
                                                        />
                                                    )}
                                                    {can('system.config.group.delete') && (
                                                        <Popconfirm
                                                            title="确认删除该配置分组？"
                                                            onConfirm={() =>
                                                                void handleDeleteGroup(group.id)
                                                            }
                                                        >
                                                            <Button
                                                                type="text"
                                                                size="small"
                                                                danger
                                                                icon={<DeleteOutlined />}
                                                            />
                                                        </Popconfirm>
                                                    )}
                                                </Space>
                                            </Flex>
                                        ),
                                    }))}
                                />
                            ) : (
                                <Empty description="暂无配置分组" />
                            )}
                        </Card>
                    </Col>

                    <Col xs={24} lg={18}>
                        <Card
                            title={
                                activeGroup
                                    ? `${activeGroup.title} (${activeGroup.key})`
                                    : '配置项'
                            }
                            loading={itemsLoading}
                            extra={
                                activeGroup && (
                                    <Space wrap>
                                        {can('system.config.items.refresh') && (
                                            <Button
                                                icon={<ReloadOutlined />}
                                                onClick={() => void handleRefreshCache()}
                                            >
                                                刷新缓存
                                            </Button>
                                        )}
                                        {can('system.config.items.save') && items.length > 0 && (
                                            <Button
                                                type="primary"
                                                icon={<SaveOutlined />}
                                                loading={savingAll}
                                                onClick={() => void handleSaveAllValues()}
                                            >
                                                保存全部
                                            </Button>
                                        )}
                                        {can('system.config.items.create') && (
                                            <Button
                                                icon={<PlusOutlined />}
                                                onClick={() => {
                                                    setEditingItem(null);
                                                    itemForm.resetFields();
                                                    itemForm.setFieldsValue({
                                                        type: 'Input',
                                                        sort: 0,
                                                    });
                                                    setItemModalOpen(true);
                                                }}
                                            >
                                                新增配置项
                                            </Button>
                                        )}
                                    </Space>
                                )
                            }
                        >
                            {items.length === 0 ? (
                                <Empty description="当前分组暂无配置项" />
                            ) : (
                                <Form form={valuesForm} layout="vertical">
                                    {items.map((item, index) => (
                                        <div key={item.id}>
                                            <Form.Item
                                                name={`item_${item.id}`}
                                                valuePropName={
                                                    item.type === 'Switch'
                                                        ? 'checked'
                                                        : 'value'
                                                }
                                                label={
                                                    <Flex
                                                        align="center"
                                                        gap={8}
                                                        wrap
                                                    >
                                                        <Typography.Text strong>
                                                            {item.title}
                                                        </Typography.Text>
                                                        <Typography.Text
                                                            code
                                                            copyable
                                                            type="secondary"
                                                        >
                                                            {`SiteConfigService::get('${activeGroup?.key}.${item.key}')`}
                                                        </Typography.Text>
                                                        {can('system.config.items.update') && (
                                                            <Button
                                                                type="link"
                                                                size="small"
                                                                icon={<EditOutlined />}
                                                                onClick={() => {
                                                                    setEditingItem(item);
                                                                    itemForm.setFieldsValue({
                                                                        ...item,
                                                                        values:
                                                                            typeof item.values ===
                                                                            'string'
                                                                                ? item.values
                                                                                : JSON.stringify(
                                                                                      item.values ??
                                                                                          '',
                                                                                  ),
                                                                    });
                                                                    setItemModalOpen(true);
                                                                }}
                                                            >
                                                                编辑
                                                            </Button>
                                                        )}
                                                        {can('system.config.items.delete') && (
                                                            <Popconfirm
                                                                title="确认删除该配置项？"
                                                                onConfirm={() =>
                                                                    void handleDeleteItem(item.id)
                                                                }
                                                            >
                                                                <Button
                                                                    type="link"
                                                                    size="small"
                                                                    danger
                                                                    icon={<DeleteOutlined />}
                                                                >
                                                                    删除
                                                                </Button>
                                                            </Popconfirm>
                                                        )}
                                                    </Flex>
                                                }
                                                extra={item.describe || undefined}
                                            >
                                                {renderFieldControl(item)}
                                            </Form.Item>
                                            {index < items.length - 1 && <Divider />}
                                        </div>
                                    ))}
                                </Form>
                            )}
                        </Card>
                    </Col>
                </Row>
            </Flex>

            <Modal
                title={editingGroup ? '编辑配置分组' : '新增配置分组'}
                open={groupModalOpen}
                confirmLoading={groupSubmitting}
                onOk={() => void handleSaveGroup()}
                onCancel={() => setGroupModalOpen(false)}
                destroyOnHidden
            >
                <Form form={groupForm} layout="vertical">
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
                        rules={[{ required: true, message: '请输入分组标识' }]}
                    >
                        <Input placeholder="例如：web" />
                    </Form.Item>
                    <Form.Item name="remark" label="备注">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal
                title={editingItem ? '编辑配置项' : '新增配置项'}
                open={itemModalOpen}
                width={680}
                confirmLoading={itemSubmitting}
                onOk={() => void handleSaveItemDef()}
                onCancel={() => setItemModalOpen(false)}
                destroyOnHidden
            >
                <Form form={itemForm} layout="vertical">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="title"
                                label="配置标题"
                                rules={[{ required: true, message: '请输入配置标题' }]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="key"
                                label="配置键名"
                                rules={[
                                    { required: true, message: '请输入配置键名' },
                                    { min: 2, message: '至少 2 个字符' },
                                ]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="type" label="控件类型" rules={[{ required: true }]}>
                                <Select options={CONFIG_TYPES} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="sort" label="排序">
                                <InputNumber min={0} style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="values" label="默认值">
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="describe" label="配置说明">
                                <Input.TextArea rows={2} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="options"
                                label="选项配置（每行 value=label）"
                            >
                                <Input.TextArea
                                    rows={3}
                                    placeholder={"0=关闭\n1=开启"}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="props"
                                label="组件属性（每行 key=value）"
                            >
                                <Input.TextArea
                                    rows={3}
                                    placeholder={"disabled=false\nplaceholder=请输入"}
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </>
    );
}
