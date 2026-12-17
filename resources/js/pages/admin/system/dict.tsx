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
    Select,
    Space,
    Table,
    Tag,
    Typography,
} from 'antd';
import { useCallback, useMemo, useState } from 'react';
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
import {
    AdminFilterCard,
    AdminStatusBadge,
    AdminTableCard,
    TableActions,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useAdminTable } from '@/hooks/use-admin-table';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { DictItemRecord, DictRecord, PaginatedResponse } from '@/types';

type DictQueryParams = {
    status?: number;
};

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

    const table = useAdminTable<DictRecord, DictQueryParams>({
        defaultPageSize: 15,
        request: (query) =>
            adminHttp.get<PaginatedResponse<DictRecord>>(
                fetchDicts.url({ query }),
            ),
    });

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
            await table.reload();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setDictSubmitting(false);
        }
    };

    const handleDeleteDict = useCallback(
        async (id: number) => {
            try {
                await adminHttp.del(destroyDict.url(id));
                message.success('删除成功');
                await table.reload();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '删除失败',
                );
            }
        },
        [message, table],
    );

    const openItemsDrawer = useCallback(
        (dict: DictRecord) => {
            setActiveDict(dict);
            setDrawerOpen(true);
            void loadItems(dict.id, 1);
        },
        [loadItems],
    );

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

    const handleDeleteItem = useCallback(
        async (id: number) => {
            if (!activeDict) {
                return;
            }
            try {
                await adminHttp.del(destroyItem.url(id));
                message.success('删除成功');
                void loadItems(activeDict.id, itemsPage);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '删除失败',
                );
            }
        },
        [activeDict, itemsPage, loadItems, message],
    );

    const dictColumns = useMemo<TableColumnsType<DictRecord>>(
        () => [
            {
                title: 'ID',
                dataIndex: 'id',
                width: 68,
                render: (id: number) => (
                    <span className="tabular-nums">{id}</span>
                ),
            },
            {
                title: '字典名称',
                dataIndex: 'name',
                align: 'left',
                width: 155,
                render: (name: string) => (
                    <Typography.Text strong>{name}</Typography.Text>
                ),
            },
            {
                title: '字典编码',
                dataIndex: 'code',
                width: 185,
                render: (code: string) => (
                    <Tag color="blue" style={{ fontFamily: 'monospace' }}>
                        {code}
                    </Tag>
                ),
            },
            {
                title: '描述',
                dataIndex: 'describe',
                align: 'left',
                ellipsis: true,
                render: (desc: string | null) =>
                    desc || (
                        <Typography.Text type="secondary">-</Typography.Text>
                    ),
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 88,
                render: (s: number) => <AdminStatusBadge active={s === 0} />,
            },
            {
                title: '排序',
                dataIndex: 'sort',
                width: 68,
                render: (sort: number) => (
                    <span className="tabular-nums">{sort}</span>
                ),
            },
            {
                title: '创建时间',
                dataIndex: 'created_at',
                width: 165,
                render: (v: string) => (
                    <span className="tabular-nums">{formatDateTime(v)}</span>
                ),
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
        ],
        [can, dictForm, handleDeleteDict, openItemsDrawer],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(dictColumns);

    const itemColumns: TableColumnsType<DictItemRecord> = [
        { title: '标签', dataIndex: 'label', align: 'left' },
        {
            title: '值',
            dataIndex: 'value',
            render: (val: string) => (
                <Typography.Text code>{val}</Typography.Text>
            ),
        },
        {
            title: '颜色',
            dataIndex: 'color',
            width: 105,
            render: (color: string) => (
                <Tag color={color || 'default'}>{color || 'default'}</Tag>
            ),
        },
        {
            title: '排序',
            dataIndex: 'sort',
            width: 70,
            render: (sort: number) => (
                <span className="tabular-nums">{sort}</span>
            ),
        },
        {
            title: '状态',
            dataIndex: 'status',
            width: 88,
            render: (s: number) => <AdminStatusBadge active={s === 0} />,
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
                <AdminFilterCard>
                    <Form layout="inline" className="gap-y-2.5">
                        <Form.Item label="关键词" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="字典名称 / 编码 / 描述"
                                style={{ width: 220 }}
                                value={table.keyword}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    table.setKeyword(val);
                                    if (val === '') {
                                        void table.searchByKeyword('');
                                    }
                                }}
                                onPressEnter={() =>
                                    void table.searchByKeyword(table.keyword)
                                }
                            />
                        </Form.Item>
                        <Form.Item label="状态" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部状态"
                                style={{ width: 120 }}
                                value={table.params.status}
                                options={[
                                    { label: '正常', value: 0 },
                                    { label: '停用', value: 1 },
                                ]}
                                onChange={(val) =>
                                    void table.search({ status: val })
                                }
                            />
                        </Form.Item>
                        <Form.Item className="mb-0!">
                            <Space size={8}>
                                <Button
                                    type="primary"
                                    icon={<SearchOutlined />}
                                    onClick={() =>
                                        void table.searchByKeyword(
                                            table.keyword,
                                        )
                                    }
                                >
                                    搜索
                                </Button>
                                <Button
                                    icon={<ReloadOutlined />}
                                    onClick={() => void table.reset()}
                                >
                                    重置
                                </Button>
                            </Space>
                        </Form.Item>
                    </Form>
                </AdminFilterCard>

                <AdminTableCard>
                    <TableToolbar
                        left={
                            can('system.dict.list.create') && (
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
                            )
                        }
                        onReload={() => void table.reload()}
                        density={table.density}
                        onDensityChange={table.setDensity}
                        bordered={table.bordered}
                        onBorderedChange={table.setBordered}
                        columnOptions={columnOptions}
                        hiddenColumnKeys={hiddenKeys}
                        onToggleColumn={toggleColumn}
                        onResetColumns={resetColumns}
                    />

                    <Table<DictRecord>
                        {...table.tableProps}
                        rowKey="id"
                        columns={visibleColumns}
                        scroll={{ x: 940 }}
                    />
                </AdminTableCard>
            </Flex>

            <Modal
                title={editingDict ? '编辑字典' : '新增字典'}
                open={dictModalOpen}
                confirmLoading={dictSubmitting}
                onOk={() => void handleSaveDict()}
                onCancel={() => setDictModalOpen(false)}
                destroyOnHidden
            >
                <Form form={dictForm} layout="vertical" className="mt-3">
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
                                <Input placeholder="请输入字典名称" />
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
                                <Input placeholder="请输入字典编码" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="status"
                                label="状态"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group
                                    optionType="button"
                                    buttonStyle="solid"
                                >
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
                                <Input.TextArea
                                    rows={3}
                                    placeholder="请输入字典描述"
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>

            <Drawer
                title={`字典项管理：${activeDict?.name ?? ''} (${activeDict?.code ?? ''})`}
                open={drawerOpen}
                size={760}
                onClose={() => setDrawerOpen(false)}
                destroyOnHidden
                extra={
                    can('system.dict.item.create') && (
                        <Button
                            type="primary"
                            size="small"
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
                        showTotal: (t) => `共 ${t} 条`,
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
                <Form form={itemForm} layout="vertical" className="mt-3">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="label"
                                label="标签"
                                rules={[
                                    { required: true, message: '请输入标签' },
                                ]}
                            >
                                <Input placeholder="请输入显示标签" />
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
                                <Input placeholder="请输入字典值" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="status"
                                label="状态"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group
                                    optionType="button"
                                    buttonStyle="solid"
                                >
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
