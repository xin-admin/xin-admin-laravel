import {
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
    UnorderedListOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType } from 'antd';
import {
    App,
    Badge,
    Button,
    Col,
    Drawer,
    Flex,
    Form,
    Input,
    InputNumber,
    Modal,
    Radio,
    Row,
    Space,
    Table,
    Tag,
    Typography,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import {
    destroy as destroyDict,
    index as fetchDicts,
    store as storeDict,
    update as updateDict,
} from '@/actions/App/Http/Controllers/Admin/DictController';
import {
    destroy as destroyItem,
    index as fetchItems,
    store as storeItem,
    update as updateItem,
} from '@/actions/App/Http/Controllers/Admin/DictItemController';
import { TableActions } from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { DictItemRecord, DictRecord, PaginatedResponse } from '@/types';

const TAG_COLORS = [
    'default',
    'blue',
    'green',
    'red',
    'orange',
    'purple',
    'cyan',
    'gold',
    'lime',
    'geekblue',
    'magenta',
    'volcano',
];

export default function AdminDictsPage() {
    const { message } = App.useApp();
    const { can } = useAdminAuth();

    const [loading, setLoading] = useState(false);
    const [dicts, setDicts] = useState<DictRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [current, setCurrent] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [keyword, setKeyword] = useState('');

    const [dictModalOpen, setDictModalOpen] = useState(false);
    const [editingDict, setEditingDict] = useState<DictRecord | null>(null);
    const [dictSubmitting, setDictSubmitting] = useState(false);
    const [dictForm] = Form.useForm();

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [activeDict, setActiveDict] = useState<DictRecord | null>(null);
    const [itemsLoading, setItemsLoading] = useState(false);
    const [items, setItems] = useState<DictItemRecord[]>([]);
    const [itemsTotal, setItemsTotal] = useState(0);
    const [itemsPage, setItemsPage] = useState(1);

    const [itemModalOpen, setItemModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<DictItemRecord | null>(null);
    const [itemSubmitting, setItemSubmitting] = useState(false);
    const [itemForm] = Form.useForm();

    const loadDicts = useCallback(
        async (page = current, size = pageSize, kw = keyword) => {
            setLoading(true);
            try {
                const query: Record<string, string | number> = {
                    page,
                    pageSize: size,
                };
                if (kw.trim() !== '') {
                    query.keywordSearch = kw.trim();
                }
                const res = await adminHttp.get<PaginatedResponse<DictRecord>>(
                    fetchDicts.url({ query }),
                );
                setDicts(res.data);
                setTotal(res.total);
                setCurrent(res.current);
                setPageSize(res.pageSize);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载字典列表失败',
                );
            } finally {
                setLoading(false);
            }
        },
        [current, pageSize, keyword, message],
    );

    const loadItems = useCallback(
        async (dictId: number, page = 1) => {
            setItemsLoading(true);
            try {
                const res = await adminHttp.get<
                    PaginatedResponse<DictItemRecord>
                >(
                    fetchItems.url({
                        query: { dict_id: dictId, page, pageSize: 15 },
                    }),
                );
                setItems(res.data);
                setItemsTotal(res.total);
                setItemsPage(res.current);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载字典项失败',
                );
            } finally {
                setItemsLoading(false);
            }
        },
        [message],
    );

    useEffect(() => {
        void loadDicts(1, pageSize, keyword);
    }, []);

    const handleSaveDict = async () => {
        try {
            const values = await dictForm.validateFields();
            setDictSubmitting(true);
            if (editingDict) {
                await adminHttp.put(updateDict.url(editingDict.id), values);
                message.success('字典更新成功');
            } else {
                await adminHttp.post(storeDict.url(), values);
                message.success('字典创建成功');
            }
            setDictModalOpen(false);
            void loadDicts();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setDictSubmitting(false);
        }
    };

    const handleDeleteDict = async (id: number) => {
        try {
            await adminHttp.del(destroyDict.url(id));
            message.success('删除成功');
            void loadDicts();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const openItemsDrawer = (dict: DictRecord) => {
        setActiveDict(dict);
        setDrawerOpen(true);
        void loadItems(dict.id, 1);
    };

    const handleSaveItem = async () => {
        if (!activeDict) {
            return;
        }
        try {
            const values = await itemForm.validateFields();
            setItemSubmitting(true);
            const payload = { ...values, dict_id: activeDict.id };
            if (editingItem) {
                await adminHttp.put(updateItem.url(editingItem.id), payload);
                message.success('字典项更新成功');
            } else {
                await adminHttp.post(storeItem.url(), payload);
                message.success('字典项创建成功');
            }
            setItemModalOpen(false);
            void loadItems(activeDict.id, itemsPage);
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setItemSubmitting(false);
        }
    };

    const handleDeleteItem = async (id: number) => {
        if (!activeDict) {
            return;
        }
        try {
            await adminHttp.del(destroyItem.url(id));
            message.success('删除成功');
            void loadItems(activeDict.id, itemsPage);
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const dictColumns: TableColumnsType<DictRecord> = [
        { title: 'ID', dataIndex: 'id', width: 64 },
        { title: '字典名称', dataIndex: 'name', width: 140 },
        {
            title: '字典编码',
            dataIndex: 'code',
            width: 175,
            render: (code: string) => <Tag color="blue">{code}</Tag>,
        },
        { title: '描述', dataIndex: 'describe', ellipsis: true },
        {
            title: '状态',
            dataIndex: 'status',
            width: 85,
            render: (s: number) =>
                s === 0 ? (
                    <Badge status="success" text="正常" />
                ) : (
                    <Badge status="error" text="停用" />
                ),
        },
        { title: '排序', dataIndex: 'sort', width: 65 },
        {
            title: '创建时间',
            dataIndex: 'created_at',
            width: 165,
            render: (v: string) => formatDateTime(v),
        },
        {
            title: '操作',
            key: 'actions',
            align: 'center',
            fixed: 'right',
            width: 210,
            render: (_, record) => (
                <TableActions
                    items={[
                        {
                            key: 'items',
                            label: '字典项',
                            icon: <UnorderedListOutlined />,
                            hidden: !can('system.dict.item.query'),
                            onClick: () => openItemsDrawer(record),
                        },
                        {
                            key: 'edit',
                            label: '编辑',
                            icon: <EditOutlined />,
                            hidden: !can('system.dict.list.update'),
                            onClick: () => {
                                setEditingDict(record);
                                dictForm.setFieldsValue(record);
                                setDictModalOpen(true);
                            },
                        },
                        {
                            key: 'delete',
                            label: '删除',
                            icon: <DeleteOutlined />,
                            danger: true,
                            hidden: !can('system.dict.list.delete'),
                            confirm: {
                                title: '确认删除该字典？',
                            },
                            onClick: () => handleDeleteDict(record.id),
                        },
                    ]}
                />
            ),
        },
    ];

    const itemColumns: TableColumnsType<DictItemRecord> = [
        { title: '标签', dataIndex: 'label' },
        { title: '值', dataIndex: 'value' },
        {
            title: '颜色',
            dataIndex: 'color',
            width: 100,
            render: (color: string) => (
                <Tag color={color || 'default'}>{color || 'default'}</Tag>
            ),
        },
        { title: '排序', dataIndex: 'sort', width: 70 },
        {
            title: '状态',
            dataIndex: 'status',
            width: 90,
            render: (s: number) =>
                s === 0 ? (
                    <Badge status="success" text="正常" />
                ) : (
                    <Badge status="error" text="停用" />
                ),
        },
        {
            title: '操作',
            key: 'actions',
            align: 'center',
            width: 145,
            render: (_, record) => (
                <TableActions
                    items={[
                        {
                            key: 'edit',
                            label: '编辑',
                            icon: <EditOutlined />,
                            hidden: !can('system.dict.item.update'),
                            onClick: () => {
                                setEditingItem(record);
                                itemForm.setFieldsValue(record);
                                setItemModalOpen(true);
                            },
                        },
                        {
                            key: 'delete',
                            label: '删除',
                            icon: <DeleteOutlined />,
                            danger: true,
                            hidden: !can('system.dict.item.delete'),
                            confirm: {
                                title: '确认删除该字典项？',
                            },
                            onClick: () => handleDeleteItem(record.id),
                        },
                    ]}
                />
            ),
        },
    ];

    return (
        <>
            <Head title="字典管理" />

            <Flex vertical gap={16}>
                <Flex justify="space-between" align="center" wrap gap={12}>
                    <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                            字典管理
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            管理系统通用数据字典及字典项枚举配置
                        </Typography.Text>
                    </div>
                    <Space>
                        <Input
                            allowClear
                            placeholder="搜索字典名称 / 编码"
                            prefix={<SearchOutlined />}
                            style={{ width: 220 }}
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            onPressEnter={() =>
                                void loadDicts(1, pageSize, keyword)
                            }
                        />
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => void loadDicts()}
                        >
                            刷新
                        </Button>
                        {can('system.dict.list.create') && (
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={() => {
                                    setEditingDict(null);
                                    dictForm.resetFields();
                                    dictForm.setFieldsValue({
                                        status: 0,
                                        sort: 0,
                                    });
                                    setDictModalOpen(true);
                                }}
                            >
                                新增字典
                            </Button>
                        )}
                    </Space>
                </Flex>

                <Table<DictRecord>
                    rowKey="id"
                    size="middle"
                    loading={loading}
                    columns={dictColumns}
                    dataSource={dicts}
                    scroll={{ x: 920 }}
                    pagination={{
                        current,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        showTotal: (t) => `共 ${t} 条`,
                        onChange: (p, s) => void loadDicts(p, s, keyword),
                    }}
                />
            </Flex>

            <Modal
                title={editingDict ? '编辑字典' : '新增字典'}
                open={dictModalOpen}
                confirmLoading={dictSubmitting}
                onOk={() => void handleSaveDict()}
                onCancel={() => setDictModalOpen(false)}
                destroyOnHidden
            >
                <Form form={dictForm} layout="vertical">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="name"
                                label="字典名称"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入字典名称',
                                    },
                                ]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="code"
                                label="字典编码"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入字典编码',
                                    },
                                ]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="status"
                                label="状态"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group optionType="button">
                                    <Radio.Button value={0}>正常</Radio.Button>
                                    <Radio.Button value={1}>停用</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="sort" label="排序">
                                <InputNumber
                                    min={0}
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="describe" label="描述">
                                <Input.TextArea rows={3} />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>

            <Drawer
                title={`字典项管理：${activeDict?.name ?? ''} (${activeDict?.code ?? ''})`}
                open={drawerOpen}
                width={760}
                onClose={() => setDrawerOpen(false)}
                destroyOnHidden
                extra={
                    can('system.dict.item.create') && (
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => {
                                setEditingItem(null);
                                itemForm.resetFields();
                                itemForm.setFieldsValue({
                                    color: 'default',
                                    status: 0,
                                    sort: 0,
                                });
                                setItemModalOpen(true);
                            }}
                        >
                            新增字典项
                        </Button>
                    )
                }
            >
                <Table<DictItemRecord>
                    rowKey="id"
                    size="small"
                    loading={itemsLoading}
                    columns={itemColumns}
                    dataSource={items}
                    pagination={{
                        current: itemsPage,
                        pageSize: 15,
                        total: itemsTotal,
                        onChange: (p) => {
                            if (activeDict) {
                                void loadItems(activeDict.id, p);
                            }
                        },
                    }}
                />
            </Drawer>

            <Modal
                title={editingItem ? '编辑字典项' : '新增字典项'}
                open={itemModalOpen}
                width={580}
                confirmLoading={itemSubmitting}
                onOk={() => void handleSaveItem()}
                onCancel={() => setItemModalOpen(false)}
                destroyOnHidden
            >
                <Form form={itemForm} layout="vertical">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="label"
                                label="标签"
                                rules={[
                                    { required: true, message: '请输入标签' },
                                ]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="value"
                                label="值"
                                rules={[
                                    { required: true, message: '请输入值' },
                                ]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="status"
                                label="状态"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group>
                                    <Radio value={0}>正常</Radio>
                                    <Radio value={1}>停用</Radio>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="sort" label="排序">
                                <InputNumber
                                    min={0}
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="color" label="标签颜色">
                                <Radio.Group>
                                    <Space wrap>
                                        {TAG_COLORS.map((c) => (
                                            <Radio key={c} value={c}>
                                                <Tag color={c}>{c}</Tag>
                                            </Radio>
                                        ))}
                                    </Space>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </>
    );
}
