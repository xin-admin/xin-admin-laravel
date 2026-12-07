import {
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
    SafetyCertificateOutlined,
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
    Space,
    Switch,
    Table,
    Tag,
    Tooltip,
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
import { TableActions } from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type {
    AdminRecord,
    ApiResponse,
    PaginatedResponse,
    PermissionTreeNode,
    RoleRecord,
} from '@/types';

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

    const [loading, setLoading] = useState(false);
    const [roles, setRoles] = useState<RoleRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [current, setCurrent] = useState(1);
    const [pageSize, setPageSize] = useState(15);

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

    const loadRoles = useCallback(
        async (page = current, size = pageSize) => {
            setLoading(true);
            try {
                const res = await adminHttp.get<PaginatedResponse<RoleRecord>>(
                    fetchRoles.url({ query: { page, pageSize: size } }),
                );
                setRoles(res.data);
                setTotal(res.total);
                setCurrent(res.current);
                setPageSize(res.pageSize);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载角色列表失败',
                );
            } finally {
                setLoading(false);
            }
        },
        [current, pageSize, message],
    );

    useEffect(() => {
        void loadRoles(1, pageSize);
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
            void loadRoles();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleStatus = async (role: RoleRecord) => {
        try {
            await adminHttp.put(toggleStatus.url(role.id));
            message.success('状态更新成功');
            void loadRoles();
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '状态切换失败',
            );
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await adminHttp.del(destroy.url(id));
            message.success('删除成功');
            void loadRoles();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const openPermissionDrawer = (role: RoleRecord) => {
        setPermTarget(role);
        setCheckedPermissions(role.permissions ?? []);
        setPermDrawerOpen(true);
    };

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
            void loadRoles();
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '权限分配失败',
            );
        } finally {
            setSavingPermissions(false);
        }
    };

    const loadRoleUsers = async (role: RoleRecord, page = 1) => {
        setUsersTarget(role);
        setUsersDrawerOpen(true);
        setUsersLoading(true);
        try {
            const res = await adminHttp.get<PaginatedResponse<AdminRecord>>(
                fetchRoleUsers.url(role.id, { query: { page, pageSize: 10 } }),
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
    };

    const columns: TableColumnsType<RoleRecord> = [
        { title: 'ID', dataIndex: 'id', width: 65 },
        {
            title: '角色名称',
            dataIndex: 'name',
            render: (name: string, record) => (
                <Tooltip title={record.description || '无描述'}>
                    <Tag color="blue">{name}</Tag>
                </Tooltip>
            ),
        },
        {
            title: '排序',
            dataIndex: 'sort',
            width: 80,
            render: (sort: number) => <Tag color="purple">{sort}</Tag>,
        },
        {
            title: '成员数量',
            dataIndex: 'count_user',
            width: 105,
            render: (count: number, record) =>
                can('system.role.users') ? (
                    <Button
                        type="link"
                        size="small"
                        icon={<TeamOutlined />}
                        onClick={() => void loadRoleUsers(record, 1)}
                    >
                        {count} 人
                    </Button>
                ) : (
                    `${count} 人`
                ),
        },
        {
            title: '状态',
            dataIndex: 'status',
            width: 85,
            render: (status: number, record) => (
                <Switch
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
            render: (v: string) => formatDateTime(v),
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
                                record.id === 1 || !can('system.role.update'),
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
                                record.id === 1 || !can('system.role.delete'),
                            confirm: {
                                title: '确认删除该角色？',
                            },
                            onClick: () => handleDelete(record.id),
                        },
                    ]}
                />
            ),
        },
    ];

    const selectedLeafCount = checkedPermissions.filter((key) =>
        leafSet.has(key),
    ).length;

    return (
        <>
            <Head title="角色管理" />

            <Flex vertical gap={16}>
                <Flex justify="space-between" align="center" wrap gap={12}>
                    <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                            角色管理
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            管理系统角色、成员分布与枚举权限点分配
                        </Typography.Text>
                    </div>
                    <Space>
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => void loadRoles()}
                        >
                            刷新
                        </Button>
                        {can('system.role.create') && (
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={() => {
                                    setEditing(null);
                                    form.resetFields();
                                    form.setFieldsValue({ sort: 0, status: 1 });
                                    setModalOpen(true);
                                }}
                            >
                                新增角色
                            </Button>
                        )}
                    </Space>
                </Flex>

                <Table<RoleRecord>
                    rowKey="id"
                    size="middle"
                    loading={loading}
                    columns={columns}
                    dataSource={roles}
                    scroll={{ x: 840 }}
                    pagination={{
                        current,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        showTotal: (t) => `共 ${t} 条`,
                        onChange: (p, s) => void loadRoles(p, s),
                    }}
                />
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
                <Form form={form} layout="vertical">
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
                                <Input />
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
                                <Radio.Group optionType="button">
                                    <Radio.Button value={1}>正常</Radio.Button>
                                    <Radio.Button value={0}>停用</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item name="description" label="角色描述">
                                <Input.TextArea rows={3} />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>

            <Drawer
                title={`权限分配：${permTarget?.name ?? ''}`}
                open={permDrawerOpen}
                width={520}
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
                    <Space wrap>
                        <Typography.Text type="secondary">
                            已选 {selectedLeafCount} /{' '}
                            {allLeafPermissions.length} 项
                        </Typography.Text>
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
                width={760}
                onClose={() => setUsersDrawerOpen(false)}
            >
                <Table<AdminRecord>
                    rowKey="id"
                    size="small"
                    bordered
                    loading={usersLoading}
                    dataSource={roleUsers}
                    columns={[
                        { title: 'ID', dataIndex: 'id', width: 70 },
                        { title: '用户名', dataIndex: 'username' },
                        { title: '昵称', dataIndex: 'nickname' },
                        { title: '邮箱', dataIndex: 'email' },
                        { title: '手机号', dataIndex: 'mobile' },
                        {
                            title: '状态',
                            dataIndex: 'status',
                            width: 80,
                            render: (s: number) =>
                                s === 1 ? (
                                    <Tag color="success">正常</Tag>
                                ) : (
                                    <Tag color="error">停用</Tag>
                                ),
                        },
                    ]}
                    pagination={{
                        current: roleUsersPage,
                        pageSize: 10,
                        total: roleUsersTotal,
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
