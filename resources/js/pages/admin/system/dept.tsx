import {
    BankOutlined,
    DeleteOutlined,
    EditOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType, TreeSelectProps } from 'antd';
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
    Popconfirm,
    Radio,
    Row,
    Select,
    Space,
    Table,
    Tag,
    TreeSelect,
    Typography,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    destroy,
    index as fetchDepts,
    store,
    update,
    users as fetchDeptUsers,
} from '@/actions/App/Http/Controllers/Admin/DeptController';
import {
    AdminFilterCard,
    AdminStatusBadge,
    AdminTableCard,
    TableActions,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import type { TableDensity } from '@/hooks/use-admin-table';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type {
    AdminRecord,
    ApiResponse,
    DeptRecord,
    PaginatedResponse,
} from '@/types';

const DEPT_TYPE_META: Record<number, { label: string; color: string }> = {
    0: { label: '公司', color: 'blue' },
    1: { label: '部门', color: 'cyan' },
    2: { label: '岗位', color: 'purple' },
};

function deptIcon(type: number) {
    if (type === 0) {
        return <BankOutlined />;
    }
    if (type === 1) {
        return <TeamOutlined />;
    }
    return <UserOutlined />;
}

function toTreeSelectData(
    nodes: DeptRecord[],
): NonNullable<TreeSelectProps['treeData']> {
    return nodes.map((node) => ({
        title: node.name,
        value: node.id,
        children: node.children ? toTreeSelectData(node.children) : undefined,
    }));
}

function collectExpandableIds(nodes: DeptRecord[]): number[] {
    const ids: number[] = [];
    for (const node of nodes) {
        if (node.children && node.children.length > 0) {
            ids.push(node.id);
            ids.push(...collectExpandableIds(node.children));
        }
    }
    return ids;
}

function filterDeptTree(
    nodes: DeptRecord[],
    keyword: string,
    statusFilter: number | undefined,
    typeFilter: number | undefined,
): DeptRecord[] {
    const normalizedKeyword = keyword.trim().toLowerCase();
    const result: DeptRecord[] = [];

    for (const node of nodes) {
        const filteredChildren = node.children
            ? filterDeptTree(node.children, keyword, statusFilter, typeFilter)
            : [];

        const matchesKeyword =
            normalizedKeyword === '' ||
            node.name.toLowerCase().includes(normalizedKeyword) ||
            node.code.toLowerCase().includes(normalizedKeyword);
        const matchesStatus =
            statusFilter === undefined || node.status === statusFilter;
        const matchesType =
            typeFilter === undefined || node.type === typeFilter;

        if (
            (matchesKeyword && matchesStatus && matchesType) ||
            filteredChildren.length > 0
        ) {
            const nextNode: DeptRecord = { ...node };
            if (filteredChildren.length > 0) {
                nextNode.children = filteredChildren;
            } else {
                delete nextNode.children;
            }
            result.push(nextNode);
        }
    }

    return result;
}

export default function AdminDeptsPage() {
    const { message } = App.useApp();
    const { can } = useAdminAuth();

    const [loading, setLoading] = useState(false);
    const [deptTree, setDeptTree] = useState<DeptRecord[]>([]);
    const [expandedRowKeys, setExpandedRowKeys] = useState<number[]>([]);
    const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([]);

    const [keyword, setKeyword] = useState('');
    const [appliedKeyword, setAppliedKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState<number | undefined>();
    const [typeFilter, setTypeFilter] = useState<number | undefined>();
    const [density, setDensity] = useState<TableDensity>('middle');
    const [bordered, setBordered] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<DeptRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm();

    const [membersDrawerOpen, setMembersDrawerOpen] = useState(false);
    const [membersDept, setMembersDept] = useState<DeptRecord | null>(null);
    const [usersLoading, setUsersLoading] = useState(false);
    const [deptUsers, setDeptUsers] = useState<AdminRecord[]>([]);
    const [usersTotal, setUsersTotal] = useState(0);
    const [usersPage, setUsersPage] = useState(1);

    const treeSelectData = useMemo(
        () => [{ title: '顶级部门', value: 0 }, ...toTreeSelectData(deptTree)],
        [deptTree],
    );

    const filteredTree = useMemo(
        () =>
            filterDeptTree(deptTree, appliedKeyword, statusFilter, typeFilter),
        [deptTree, appliedKeyword, statusFilter, typeFilter],
    );

    const allExpandableIds = useMemo(
        () => collectExpandableIds(filteredTree),
        [filteredTree],
    );

    const isAllExpanded =
        allExpandableIds.length > 0 &&
        allExpandableIds.every((id) => expandedRowKeys.includes(id));

    const loadDepts = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminHttp.get<ApiResponse<DeptRecord[]>>(
                fetchDepts.url(),
            );
            const list = res.data ?? [];
            setDeptTree(list);
            setExpandedRowKeys(collectExpandableIds(list));
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '加载部门列表失败',
            );
        } finally {
            setLoading(false);
        }
    }, [message]);

    useEffect(() => {
        void loadDepts();
    }, [loadDepts]);

    const loadDeptUsers = useCallback(
        async (dept: DeptRecord, page = 1) => {
            setMembersDept(dept);
            setMembersDrawerOpen(true);
            setUsersLoading(true);
            try {
                const res = await adminHttp.get<PaginatedResponse<AdminRecord>>(
                    fetchDeptUsers.url(dept.id, {
                        query: { page, pageSize: 10 },
                    }),
                );
                setDeptUsers(res.data);
                setUsersTotal(res.total);
                setUsersPage(res.current);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载部门成员失败',
                );
            } finally {
                setUsersLoading(false);
            }
        },
        [message],
    );

    const openCreateModal = useCallback(
        (parentId = 0) => {
            setEditing(null);
            form.resetFields();
            form.setFieldsValue({
                parent_id: parentId,
                type: parentId === 0 ? 0 : 1,
                sort: 0,
                status: 0,
            });
            setModalOpen(true);
        },
        [form],
    );

    const openEditModal = useCallback(
        (record: DeptRecord) => {
            setEditing(record);
            form.setFieldsValue({
                parent_id: record.parent_id,
                name: record.name,
                code: record.code,
                type: record.type,
                sort: record.sort,
                status: record.status,
                phone: record.phone ?? '',
                email: record.email ?? '',
                address: record.address ?? '',
                remark: record.remark ?? '',
            });
            setModalOpen(true);
        },
        [form],
    );

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);

            if (editing) {
                await adminHttp.put(update.url(editing.id), values);
                message.success('部门信息更新成功');
            } else {
                await adminHttp.post(store.url(), values);
                message.success('部门创建成功');
            }

            setModalOpen(false);
            await loadDepts();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = useCallback(
        async (ids: number[]) => {
            if (ids.length === 0) {
                return;
            }
            try {
                await adminHttp.del(destroy.url(), { ids });
                message.success('删除成功');
                setSelectedRowKeys((prev) =>
                    prev.filter((id) => !ids.includes(id)),
                );
                await loadDepts();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '删除失败',
                );
            }
        },
        [loadDepts, message],
    );

    const handleResetFilters = () => {
        setKeyword('');
        setAppliedKeyword('');
        setStatusFilter(undefined);
        setTypeFilter(undefined);
        setExpandedRowKeys(collectExpandableIds(deptTree));
    };

    const columns = useMemo<TableColumnsType<DeptRecord>>(
        () => [
            {
                title: '部门名称',
                dataIndex: 'name',
                align: 'left',
                ellipsis: true,
                render: (name: string, record) => (
                    <Space size={6}>
                        {deptIcon(record.type)}
                        <Typography.Text strong>{name}</Typography.Text>
                    </Space>
                ),
            },
            {
                title: '部门编码',
                dataIndex: 'code',
                width: 130,
                render: (code: string) => <Tag>{code}</Tag>,
            },
            {
                title: '类型',
                dataIndex: 'type',
                width: 90,
                render: (type: number) => {
                    const meta = DEPT_TYPE_META[type] ?? DEPT_TYPE_META[1];
                    return <Tag color={meta.color}>{meta.label}</Tag>;
                },
            },
            {
                title: '排序',
                dataIndex: 'sort',
                width: 72,
                render: (sort: number) => (
                    <span className="tabular-nums">{sort}</span>
                ),
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 90,
                render: (status: number) => (
                    <AdminStatusBadge active={status === 0} />
                ),
            },
            {
                title: '联系电话',
                dataIndex: 'phone',
                width: 135,
                render: (phone: string | null) =>
                    phone ? <span className="tabular-nums">{phone}</span> : '-',
            },
            {
                title: '创建时间',
                dataIndex: 'created_at',
                width: 165,
                render: (value: string) => (
                    <span className="tabular-nums">
                        {formatDateTime(value)}
                    </span>
                ),
            },
            {
                title: '操作',
                key: 'actions',
                align: 'center',
                fixed: 'right',
                width: 195,
                render: (_, record) => (
                    <TableActions
                        items={[
                            {
                                key: 'edit',
                                label: '编辑',
                                icon: <EditOutlined />,
                                hidden: !can('system.dept.update'),
                                onClick: () => openEditModal(record),
                            },
                            {
                                key: 'add-child',
                                label: '新增下级',
                                icon: <PlusOutlined />,
                                hidden: !can('system.dept.create'),
                                onClick: () => openCreateModal(record.id),
                            },
                            {
                                key: 'users',
                                label: '部门成员',
                                icon: <TeamOutlined />,
                                hidden: !can('system.dept.users'),
                                onClick: () => loadDeptUsers(record, 1),
                            },
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                hidden: !can('system.dept.delete'),
                                confirm: {
                                    title: `确认删除「${record.name}」？`,
                                    description:
                                        '若存在下级部门则无法直接删除，请先处理子部门。',
                                },
                                onClick: () => handleDelete([record.id]),
                            },
                        ]}
                    />
                ),
            },
        ],
        [can, handleDelete, loadDeptUsers, openCreateModal, openEditModal],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    const userColumns: TableColumnsType<AdminRecord> = [
        {
            title: 'ID',
            dataIndex: 'id',
            width: 68,
            render: (id: number) => <span className="tabular-nums">{id}</span>,
        },
        { title: '用户名', dataIndex: 'username', align: 'left' },
        { title: '昵称', dataIndex: 'nickname', align: 'left' },
        { title: '邮箱', dataIndex: 'email', align: 'left', ellipsis: true },
        {
            title: '手机号',
            dataIndex: 'mobile',
            width: 125,
            render: (mobile: string) => (
                <span className="tabular-nums">{mobile || '-'}</span>
            ),
        },
        {
            title: '状态',
            dataIndex: 'status',
            width: 85,
            render: (status: number) => (
                <AdminStatusBadge active={status === 1} />
            ),
        },
    ];

    return (
        <>
            <Head title="部门管理" />

            <Flex vertical gap={16}>
                <AdminFilterCard>
                    <Form layout="inline" className="gap-y-2.5">
                        <Form.Item label="关键词" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="部门名称 / 编码"
                                style={{ width: 220 }}
                                value={keyword}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setKeyword(val);
                                    if (val === '') {
                                        setAppliedKeyword('');
                                    }
                                }}
                                onPressEnter={() => {
                                    setAppliedKeyword(keyword);
                                    setExpandedRowKeys(
                                        collectExpandableIds(deptTree),
                                    );
                                }}
                            />
                        </Form.Item>
                        <Form.Item label="部门类型" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部类型"
                                style={{ width: 120 }}
                                value={typeFilter}
                                options={[
                                    { label: '公司', value: 0 },
                                    { label: '部门', value: 1 },
                                    { label: '岗位', value: 2 },
                                ]}
                                onChange={(val) => {
                                    setTypeFilter(val);
                                    setExpandedRowKeys(
                                        collectExpandableIds(deptTree),
                                    );
                                }}
                            />
                        </Form.Item>
                        <Form.Item label="状态" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部状态"
                                style={{ width: 120 }}
                                value={statusFilter}
                                options={[
                                    { label: '正常', value: 0 },
                                    { label: '停用', value: 1 },
                                ]}
                                onChange={(val) => {
                                    setStatusFilter(val);
                                    setExpandedRowKeys(
                                        collectExpandableIds(deptTree),
                                    );
                                }}
                            />
                        </Form.Item>
                        <Form.Item className="mb-0!">
                            <Space size={8}>
                                <Button
                                    type="primary"
                                    icon={<SearchOutlined />}
                                    onClick={() => {
                                        setAppliedKeyword(keyword);
                                        setExpandedRowKeys(
                                            collectExpandableIds(deptTree),
                                        );
                                    }}
                                >
                                    搜索
                                </Button>
                                <Button
                                    icon={<ReloadOutlined />}
                                    onClick={handleResetFilters}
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
                            <Space wrap size={8}>
                                {can('system.dept.create') && (
                                    <Button
                                        type="primary"
                                        icon={<PlusOutlined />}
                                        onClick={() => openCreateModal(0)}
                                    >
                                        新增部门
                                    </Button>
                                )}
                                {allExpandableIds.length > 0 && (
                                    <Button
                                        icon={
                                            isAllExpanded ? (
                                                <MenuFoldOutlined />
                                            ) : (
                                                <MenuUnfoldOutlined />
                                            )
                                        }
                                        onClick={() =>
                                            setExpandedRowKeys(
                                                isAllExpanded
                                                    ? []
                                                    : allExpandableIds,
                                            )
                                        }
                                    >
                                        {isAllExpanded
                                            ? '全部收起'
                                            : '全部展开'}
                                    </Button>
                                )}
                                {selectedRowKeys.length > 0 &&
                                    can('system.dept.delete') && (
                                        <Popconfirm
                                            title={`确认删除选中的 ${selectedRowKeys.length} 个部门？`}
                                            description="存在下级部门的节点将无法删除。"
                                            onConfirm={() =>
                                                void handleDelete(
                                                    selectedRowKeys,
                                                )
                                            }
                                        >
                                            <Button
                                                danger
                                                icon={<DeleteOutlined />}
                                            >
                                                批量删除 (
                                                {selectedRowKeys.length})
                                            </Button>
                                        </Popconfirm>
                                    )}
                            </Space>
                        }
                        onReload={() => void loadDepts()}
                        density={density}
                        onDensityChange={setDensity}
                        bordered={bordered}
                        onBorderedChange={setBordered}
                        columnOptions={columnOptions}
                        hiddenColumnKeys={hiddenKeys}
                        onToggleColumn={toggleColumn}
                        onResetColumns={resetColumns}
                    />

                    <Table<DeptRecord>
                        rowKey="id"
                        size={density}
                        bordered={bordered}
                        loading={loading}
                        columns={visibleColumns}
                        dataSource={filteredTree}
                        pagination={false}
                        scroll={{ x: 960 }}
                        expandable={{
                            expandedRowKeys,
                            onExpandedRowsChange: (keys) =>
                                setExpandedRowKeys(keys.map(Number)),
                        }}
                        rowSelection={
                            can('system.dept.delete')
                                ? {
                                      checkStrictly: true,
                                      selectedRowKeys,
                                      onChange: (keys) =>
                                          setSelectedRowKeys(keys.map(Number)),
                                  }
                                : undefined
                        }
                    />
                </AdminTableCard>
            </Flex>

            <Modal
                title={editing ? '编辑部门' : '新增部门'}
                open={modalOpen}
                width={720}
                confirmLoading={submitting}
                onOk={() => void handleSubmit()}
                onCancel={() => setModalOpen(false)}
                destroyOnHidden
            >
                <Form form={form} layout="vertical" className="mt-3">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="name"
                                label="部门名称"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入部门名称',
                                    },
                                ]}
                            >
                                <Input placeholder="请输入部门名称" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="code"
                                label="部门编码"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入部门编码',
                                    },
                                ]}
                            >
                                <Input placeholder="请输入部门编码" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="parent_id"
                                label="上级部门"
                                rules={[
                                    {
                                        required: true,
                                        message: '请选择上级部门',
                                    },
                                ]}
                            >
                                <TreeSelect
                                    disabled={editing !== null}
                                    treeDefaultExpandAll
                                    treeData={treeSelectData}
                                    placeholder="请选择上级部门"
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="type"
                                label="部门类型"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group
                                    optionType="button"
                                    buttonStyle="solid"
                                >
                                    <Radio.Button value={0}>公司</Radio.Button>
                                    <Radio.Button value={1}>部门</Radio.Button>
                                    <Radio.Button value={2}>岗位</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="sort"
                                label="排序"
                                rules={[{ required: true }]}
                            >
                                <InputNumber
                                    min={0}
                                    style={{ width: '100%' }}
                                />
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
                            <Form.Item name="phone" label="联系电话">
                                <Input placeholder="请输入联系电话" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="email"
                                label="部门邮箱"
                                rules={[
                                    {
                                        type: 'email',
                                        message: '邮箱格式不正确',
                                    },
                                ]}
                            >
                                <Input placeholder="请输入部门邮箱" />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="address" label="办公地址">
                                <Input placeholder="请输入办公地址" />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="remark" label="备注">
                                <Input.TextArea
                                    rows={2}
                                    placeholder="请输入备注"
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>

            <Drawer
                title={`部门成员：${membersDept?.name ?? ''}`}
                open={membersDrawerOpen}
                size={760}
                onClose={() => setMembersDrawerOpen(false)}
                destroyOnHidden
            >
                <Table<AdminRecord>
                    rowKey="id"
                    size="small"
                    loading={usersLoading}
                    columns={userColumns}
                    dataSource={deptUsers}
                    pagination={{
                        current: usersPage,
                        pageSize: 10,
                        total: usersTotal,
                        showTotal: (t) => `共 ${t} 人`,
                        onChange: (p) =>
                            membersDept && void loadDeptUsers(membersDept, p),
                    }}
                />
            </Drawer>
        </>
    );
}
