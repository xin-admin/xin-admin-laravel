import {
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
    SafetyCertificateOutlined,
    SearchOutlined,
    TeamOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType, TreeDataNode } from 'antd';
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
    Switch,
    Table,
    Tree,
    Typography,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    destroy,
    index as fetchRoles,
    permissionTree as fetchPermissionTree,
    setPermissions,
    store,
    toggleStatus,
    update,
    users as fetchRoleUsers,
} from '@/actions/App/Http/Controllers/Admin/RoleController';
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
import type {
    AdminRecord,
    ApiResponse,
    PaginatedResponse,
    PermissionTreeNode,
    RoleRecord,
} from '@/types';

type RoleQueryParams = {
    status?: number;
};

function toPermissionTreeData(nodes: PermissionTreeNode[]): TreeDataNode[] {
    return nodes.map((node) => ({
        key: node.key,
        title: node.title,
        children: node.children
            ? toPermissionTreeData(node.children)
            : undefined,
    }));
}

function collectLeafKeys(
    nodes: PermissionTreeNode[],
    acc: string[] = [],
): string[] {
    for (const node of nodes) {
        if (node.children && node.children.length > 0) {
            collectLeafKeys(node.children, acc);
        } else {
            acc.push(node.key);
        }
    }
    return acc;
}

function collectGroupKeys(nodes: PermissionTreeNode[]): string[] {
    return nodes
        .filter((node) => node.children && node.children.length > 0)
        .map((node) => node.key);
}

export default function AdminRolesPage() {
    const { message } = App.useApp();
    const { can } = useAdminAuth();

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<RoleRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm();

    const [permissionNodes, setPermissionNodes] = useState<
        PermissionTreeNode[]
    >([]);
    const [permDrawerOpen, setPermDrawerOpen] = useState(false);
    const [permTarget, setPermTarget] = useState<RoleRecord | null>(null);
    const [checkedPermissions, setCheckedPermissions] = useState<string[]>([]);
    const [expandedKeys, setExpandedKeys] = useState<string[]>([]);
    const [savingPermissions, setSavingPermissions] = useState(false);

    const [usersDrawerOpen, setUsersDrawerOpen] = useState(false);
    const [usersTarget, setUsersTarget] = useState<RoleRecord | null>(null);
    const [usersLoading, setUsersLoading] = useState(false);
    const [roleUsers, setRoleUsers] = useState<AdminRecord[]>([]);
    const [roleUsersTotal, setRoleUsersTotal] = useState(0);
    const [roleUsersPage, setRoleUsersPage] = useState(1);

    const table = useAdminTable<RoleRecord, RoleQueryParams>({
        defaultPageSize: 15,
        request: (query) =>
            adminHttp.get<PaginatedResponse<RoleRecord>>(
                fetchRoles.url({ query }),
            ),
    });

    const allLeafPermissions = useMemo(
        () => collectLeafKeys(permissionNodes),
        [permissionNodes],
    );
    const allGroupKeys = useMemo(
        () => collectGroupKeys(permissionNodes),
        [permissionNodes],
    );
    const permTreeData = useMemo(
        () => toPermissionTreeData(permissionNodes),
        [permissionNodes],
    );
    const leafSet = useMemo(
        () => new Set(allLeafPermissions),
        [allLeafPermissions],
    );

    useEffect(() => {
        if (can('system.role.permissionList')) {
            void adminHttp
                .get<ApiResponse<PermissionTreeNode[]>>(
                    fetchPermissionTree.url(),
                )
                .then((res) => {
                    const list = res.data ?? [];
                    setPermissionNodes(list);
                    setExpandedKeys(collectGroupKeys(list));
                })
                .catch(() => {});
        }
    }, [can]);

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);
            if (editing) {
                await adminHttp.put(update.url(editing.id), values);
                message.success('角色更新成功');
            } else {
                await adminHttp.post(store.url(), values);
                message.success('角色创建成功');
            }
            setModalOpen(false);
            await table.reload();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleStatus = useCallback(
        async (role: RoleRecord) => {
            try {
                await adminHttp.put(toggleStatus.url(role.id));
                message.success('状态更新成功');
                await table.reload();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '状态切换失败',
                );
            }
        },
        [message, table],
    );

    const handleDelete = useCallback(
        async (id: number) => {
            try {
                await adminHttp.del(destroy.url(id));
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

    const openPermissionDrawer = useCallback((role: RoleRecord) => {
        setPermTarget(role);
        setCheckedPermissions(role.permissions ?? []);
        setPermDrawerOpen(true);
    }, []);

    const handleSavePermissions = async () => {
        if (!permTarget) {
            return;
        }
        setSavingPermissions(true);
        try {
            const leafOnly = checkedPermissions.filter((key) =>
                leafSet.has(key),
            );
            await adminHttp.post(setPermissions.url(), {
                role_id: permTarget.id,
                permissions: leafOnly,
            });
            message.success('权限分配成功');
            setPermDrawerOpen(false);
            await table.reload();
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '权限分配失败',
            );
        } finally {
            setSavingPermissions(false);
        }
    };

    const loadRoleUsers = useCallback(
        async (role: RoleRecord, page = 1) => {
            setUsersTarget(role);
            setUsersDrawerOpen(true);
            setUsersLoading(true);
            try {
                const res = await adminHttp.get<PaginatedResponse<AdminRecord>>(
                    fetchRoleUsers.url(role.id, {
                        query: { page, pageSize: 10 },
                    }),
                );
                setRoleUsers(res.data);
                setRoleUsersTotal(res.total);
                setRoleUsersPage(res.current);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载角色成员失败',
                );
            } finally {
                setUsersLoading(false);
            }
        },
        [message],
    );

    const columns = useMemo<TableColumnsType<RoleRecord>>(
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
                title: '角色名称',
                dataIndex: 'name',
                align: 'left',
                width: 165,
                render: (name: string) => (
                    <Typography.Text strong>{name}</Typography.Text>
                ),
            },
            {
                title: '描述',
                dataIndex: 'description',
                align: 'left',
                ellipsis: true,
                render: (desc: string | null) =>
                    desc ? (
                        desc
                    ) : (
                        <Typography.Text type="secondary">-</Typography.Text>
                    ),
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
                title: '成员数量',
                dataIndex: 'count_user',
                width: 110,
                render: (count: number, record) =>
                    can('system.role.users') ? (
                        <Button
                            type="link"
                            size="small"
                            icon={<TeamOutlined />}
                            onClick={() => void loadRoleUsers(record, 1)}
                        >
                            <span className="tabular-nums">{count}</span> 人
                        </Button>
                    ) : (
                        <span className="tabular-nums">{count} 人</span>
                    ),
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 88,
                render: (status: number, record) => (
                    <Switch
                        size="small"
                        checked={status === 1}
                        disabled={record.id === 1 || !can('system.role.status')}
                        onChange={() => void handleToggleStatus(record)}
                    />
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
                width: 225,
                render: (_, record) => (
                    <TableActions
                        items={[
                            {
                                key: 'permissions',
                                label: '分配权限',
                                icon: <SafetyCertificateOutlined />,
                                hidden: !can('system.role.setPermission'),
                                onClick: () => openPermissionDrawer(record),
                            },
                            {
                                key: 'edit',
                                label: '编辑',
                                icon: <EditOutlined />,
                                hidden:
                                    record.id === 1 ||
                                    !can('system.role.update'),
                                onClick: () => {
                                    setEditing(record);
                                    form.setFieldsValue(record);
                                    setModalOpen(true);
                                },
                            },
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                hidden:
                                    record.id === 1 ||
                                    !can('system.role.delete'),
                                confirm: {
                                    title: '确认删除该角色？',
                                },
                                onClick: () => handleDelete(record.id),
                            },
                        ]}
                    />
                ),
            },
        ],
        [
            can,
            form,
            handleDelete,
            handleToggleStatus,
            loadRoleUsers,
            openPermissionDrawer,
        ],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    const selectedLeafCount = checkedPermissions.filter((key) =>
        leafSet.has(key),
    ).length;

    return (
        <>
            <Head title="角色管理" />

            <Flex vertical gap={16}>
                <AdminFilterCard>
                    <Form layout="inline" className="gap-y-2.5">
                        <Form.Item label="关键词" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="角色名称 / 描述"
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
                                    { label: '正常', value: 1 },
                                    { label: '停用', value: 0 },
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
                            can('system.role.create') && (
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    onClick={() => {
                                        setEditing(null);
                                        form.resetFields();
                                        form.setFieldsValue({
                                            sort: 0,
                                            status: 1,
                                        });
                                        setModalOpen(true);
                                    }}
                                >
                                    新增角色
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

                    <Table<RoleRecord>
                        {...table.tableProps}
                        rowKey="id"
                        columns={visibleColumns}
                        scroll={{ x: 920 }}
                    />
                </AdminTableCard>
            </Flex>

            <Modal
                title={editing ? '编辑角色' : '新增角色'}
                open={modalOpen}
                width={640}
                confirmLoading={submitting}
                onOk={() => void handleSubmit()}
                onCancel={() => setModalOpen(false)}
                destroyOnHidden
            >
                <Form form={form} layout="vertical" className="mt-3">
                    <Row gutter={16}>
                        <Col span={10}>
                            <Form.Item
                                name="name"
                                label="角色名称"
                                rules={[
                                    {
                                        required: true,
                                        message: '请输入角色名称',
                                    },
                                ]}
                            >
                                <Input placeholder="请输入角色名称" />
                            </Form.Item>
                        </Col>
                        <Col span={7}>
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
                        <Col span={7}>
                            <Form.Item
                                name="status"
                                label="状态"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group
                                    optionType="button"
                                    buttonStyle="solid"
                                >
                                    <Radio.Button value={1}>正常</Radio.Button>
                                    <Radio.Button value={0}>停用</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="description" label="角色描述">
                                <Input.TextArea
                                    rows={3}
                                    placeholder="请输入角色描述"
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>

            <Drawer
                title={`权限分配：${permTarget?.name ?? ''}`}
                open={permDrawerOpen}
                size={520}
                onClose={() => setPermDrawerOpen(false)}
                extra={
                    <Button
                        type="primary"
                        loading={savingPermissions}
                        disabled={permTarget?.id === 1}
                        onClick={() => void handleSavePermissions()}
                    >
                        保存权限
                    </Button>
                }
            >
                <Flex vertical gap={12}>
                    <Flex justify="space-between" align="center" wrap gap={8}>
                        <Typography.Text
                            type="secondary"
                            className="text-xs tabular-nums"
                        >
                            已选 {selectedLeafCount} /{' '}
                            {allLeafPermissions.length} 项
                        </Typography.Text>
                        <Space wrap size={6}>
                            <Button
                                size="small"
                                onClick={() => setExpandedKeys(allGroupKeys)}
                            >
                                全部展开
                            </Button>
                            <Button
                                size="small"
                                onClick={() => setExpandedKeys([])}
                            >
                                全部收起
                            </Button>
                            <Button
                                size="small"
                                disabled={permTarget?.id === 1}
                                onClick={() =>
                                    setCheckedPermissions(allLeafPermissions)
                                }
                            >
                                全选
                            </Button>
                            <Button
                                size="small"
                                disabled={permTarget?.id === 1}
                                onClick={() => setCheckedPermissions([])}
                            >
                                清空
                            </Button>
                        </Space>
                    </Flex>

                    <Tree
                        checkable
                        disabled={permTarget?.id === 1}
                        treeData={permTreeData}
                        expandedKeys={expandedKeys}
                        checkedKeys={checkedPermissions}
                        onExpand={(keys) => setExpandedKeys(keys.map(String))}
                        onCheck={(checked) => {
                            const list = Array.isArray(checked)
                                ? checked
                                : checked.checked;
                            setCheckedPermissions(
                                list
                                    .map(String)
                                    .filter((key) => leafSet.has(key)),
                            );
                        }}
                    />
                </Flex>
            </Drawer>

            <Drawer
                title={`角色成员：${usersTarget?.name ?? ''}`}
                open={usersDrawerOpen}
                size={760}
                onClose={() => setUsersDrawerOpen(false)}
                destroyOnHidden
            >
                <Table<AdminRecord>
                    rowKey="id"
                    size="small"
                    loading={usersLoading}
                    dataSource={roleUsers}
                    columns={[
                        {
                            title: 'ID',
                            dataIndex: 'id',
                            width: 68,
                            render: (id: number) => (
                                <span className="tabular-nums">{id}</span>
                            ),
                        },
                        {
                            title: '用户名',
                            dataIndex: 'username',
                            align: 'left',
                        },
                        { title: '昵称', dataIndex: 'nickname', align: 'left' },
                        {
                            title: '邮箱',
                            dataIndex: 'email',
                            align: 'left',
                            ellipsis: true,
                        },
                        {
                            title: '手机号',
                            dataIndex: 'mobile',
                            width: 125,
                            render: (mobile: string) => (
                                <span className="tabular-nums">
                                    {mobile || '-'}
                                </span>
                            ),
                        },
                        {
                            title: '状态',
                            dataIndex: 'status',
                            width: 85,
                            render: (s: number) => (
                                <AdminStatusBadge active={s === 1} />
                            ),
                        },
                    ]}
                    pagination={{
                        current: roleUsersPage,
                        pageSize: 10,
                        total: roleUsersTotal,
                        showTotal: (t) => `共 ${t} 人`,
                        onChange: (p) => {
                            if (usersTarget) {
                                void loadRoleUsers(usersTarget, p);
                            }
                        },
                    }}
                />
            </Drawer>
        </>
    );
}
