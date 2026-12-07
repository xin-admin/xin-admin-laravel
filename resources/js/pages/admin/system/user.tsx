import {
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
    RedoOutlined,
    ReloadOutlined,
    SearchOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType, TreeSelectProps } from 'antd';
import {
    App,
    Avatar,
    Button,
    Col,
    Flex,
    Form,
    Input,
    Modal,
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
    depts as fetchDeptOptions,
    destroy,
    index as fetchUsers,
    resetPassword,
    roles as fetchRoleOptions,
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/AdminUserController';
import { TableActions } from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type {
    AdminRecord,
    ApiResponse,
    DeptOptionNode,
    PaginatedResponse,
    RoleOption,
} from '@/types';

type DeptTreeSelectData = NonNullable<TreeSelectProps['treeData']>;

function toDeptTreeData(nodes: DeptOptionNode[]): DeptTreeSelectData {
    return nodes.map((node) => ({
        title: node.name,
        value: node.dept_id,
        children: node.children ? toDeptTreeData(node.children) : undefined,
    }));
}

function flattenDeptMap(
    nodes: DeptOptionNode[],
    acc: Record<number, string> = {},
): Record<number, string> {
    for (const node of nodes) {
        acc[node.dept_id] = node.name;
        if (node.children) {
            flattenDeptMap(node.children, acc);
        }
    }
    return acc;
}

export default function AdminUsersPage() {
    const { message } = App.useApp();
    const { can } = useAdminAuth();

    const [loading, setLoading] = useState(false);
    const [records, setRecords] = useState<AdminRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [current, setCurrent] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [keyword, setKeyword] = useState('');
    const [deptFilter, setDeptFilter] = useState<number | undefined>();
    const [statusFilter, setStatusFilter] = useState<number | undefined>();

    const [roleOptions, setRoleOptions] = useState<RoleOption[]>([]);
    const [deptTree, setDeptTree] = useState<DeptOptionNode[]>([]);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AdminRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm();

    const [resetOpen, setResetOpen] = useState(false);
    const [resetTarget, setResetTarget] = useState<AdminRecord | null>(null);
    const [resetSubmitting, setResetSubmitting] = useState(false);
    const [resetForm] = Form.useForm();

    const roleMap = useMemo(() => {
        const map: Record<number, string> = {};
        for (const r of roleOptions) {
            map[r.role_id] = r.name;
        }
        return map;
    }, [roleOptions]);

    const deptMap = useMemo(() => flattenDeptMap(deptTree), [deptTree]);
    const deptTreeData = useMemo(() => toDeptTreeData(deptTree), [deptTree]);

    const loadList = useCallback(
        async (
            page = current,
            size = pageSize,
            kw = keyword,
            deptId = deptFilter,
            status = statusFilter,
        ) => {
            setLoading(true);
            try {
                const query: Record<string, string | number> = {
                    page,
                    pageSize: size,
                };
                if (kw.trim() !== '') {
                    query.keywordSearch = kw.trim();
                }
                if (deptId !== undefined) {
                    query.dept_id = deptId;
                }
                if (status !== undefined) {
                    query.status = status;
                }
                const res = await adminHttp.get<PaginatedResponse<AdminRecord>>(
                    fetchUsers.url({ query }),
                );
                setRecords(res.data);
                setTotal(res.total);
                setCurrent(res.current);
                setPageSize(res.pageSize);
            } catch (error) {
                message.error(
                    error instanceof Error
                        ? error.message
                        : '加载管理员列表失败',
                );
            } finally {
                setLoading(false);
            }
        },
        [current, pageSize, keyword, deptFilter, statusFilter, message],
    );

    useEffect(() => {
        void loadList(1, pageSize, keyword, deptFilter, statusFilter);
    }, []);

    useEffect(() => {
        if (can('system.user.role')) {
            void adminHttp
                .get<ApiResponse<RoleOption[]>>(fetchRoleOptions.url())
                .then((res) => setRoleOptions(res.data ?? []))
                .catch(() => {});
        }
        if (can('system.user.dept')) {
            void adminHttp
                .get<ApiResponse<DeptOptionNode[]>>(fetchDeptOptions.url())
                .then((res) => setDeptTree(res.data ?? []))
                .catch(() => {});
        }
    }, [can]);

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({ sex: 0, status: 1 });
        setModalOpen(true);
    };

    const openEdit = (record: AdminRecord) => {
        setEditing(record);
        form.setFieldsValue({
            username: record.username,
            nickname: record.nickname,
            sex: record.sex,
            email: record.email,
            mobile: record.mobile,
            dept_id: record.dept_id || undefined,
            role_id: record.role_id,
            status: record.status,
            bio: record.bio ?? '',
        });
        setModalOpen(true);
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);

            if (editing) {
                await adminHttp.put(update.url(editing.id), values);
                message.success('管理员更新成功');
            } else {
                await adminHttp.post(store.url(), values);
                message.success('管理员创建成功');
            }

            setModalOpen(false);
            void loadList();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await adminHttp.del(destroy.url(id));
            message.success('删除成功');
            void loadList();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const handleResetPassword = async () => {
        if (!resetTarget) {
            return;
        }
        try {
            const values = await resetForm.validateFields();
            setResetSubmitting(true);
            await adminHttp.put(resetPassword.url(), {
                id: resetTarget.id,
                ...values,
            });
            message.success('密码重置成功');
            setResetOpen(false);
            resetForm.resetFields();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setResetSubmitting(false);
        }
    };

    const columns: TableColumnsType<AdminRecord> = [
        { title: 'ID', dataIndex: 'id', width: 70 },
        {
            title: '头像',
            dataIndex: 'avatar_url',
            width: 70,
            render: (url: string) => (
                <Avatar
                    size="small"
                    src={url || undefined}
                    icon={<UserOutlined />}
                />
            ),
        },
        { title: '用户名', dataIndex: 'username', width: 130 },
        { title: '昵称', dataIndex: 'nickname', width: 120 },
        {
            title: '性别',
            dataIndex: 'sex',
            width: 80,
            render: (sex: number) => (sex === 1 ? '女' : '男'),
        },
        { title: '邮箱', dataIndex: 'email', width: 190 },
        { title: '手机号', dataIndex: 'mobile', width: 130 },
        {
            title: '部门',
            dataIndex: 'dept_id',
            width: 140,
            render: (deptId: number, record) => {
                const name = deptMap[deptId] || record.dept_name;
                return name ? <Tag color="volcano">{name}</Tag> : '-';
            },
        },
        {
            title: '角色',
            dataIndex: 'role_id',
            width: 180,
            render: (roleIds: number[]) => (
                <Space wrap size={[4, 4]}>
                    {(roleIds ?? []).map((id) => (
                        <Tag key={id} color="magenta">
                            {roleMap[id] ?? `#${id}`}
                        </Tag>
                    ))}
                </Space>
            ),
        },
        {
            title: '状态',
            dataIndex: 'status',
            width: 90,
            render: (status: number) =>
                status === 1 ? (
                    <Tag color="success">正常</Tag>
                ) : (
                    <Tag color="error">停用</Tag>
                ),
        },
        {
            title: '创建时间',
            dataIndex: 'created_at',
            width: 170,
            render: (v: string) => formatDateTime(v),
        },
        {
            title: '操作',
            key: 'actions',
            align: 'center',
            fixed: 'right',
            width: 225,
            render: (_, record) =>
                record.id === 1 ? (
                    <Tag style={{ marginInlineEnd: 0 }}>超级管理员</Tag>
                ) : (
                    <TableActions
                        items={[
                            {
                                key: 'edit',
                                label: '编辑',
                                icon: <EditOutlined />,
                                hidden: !can('system.user.update'),
                                onClick: () => openEdit(record),
                            },
                            {
                                key: 'reset-password',
                                label: '重置密码',
                                icon: <RedoOutlined />,
                                hidden: !can('system.user.resetPassword'),
                                onClick: () => {
                                    setResetTarget(record);
                                    resetForm.resetFields();
                                    setResetOpen(true);
                                },
                            },
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                hidden: !can('system.user.delete'),
                                confirm: {
                                    title: '确认删除该管理员？',
                                },
                                onClick: () => handleDelete(record.id),
                            },
                        ]}
                    />
                ),
        },
    ];

    return (
        <>
            <Head title="管理员管理" />

            <Flex vertical gap={16}>
                <Flex justify="space-between" align="center" wrap gap={12}>
                    <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                            管理员管理
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            管理系统后台用户账号、所属部门、角色及状态
                        </Typography.Text>
                    </div>
                    <Space>
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => void loadList()}
                        >
                            刷新
                        </Button>
                        {can('system.user.create') && (
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={openCreate}
                            >
                                新增管理员
                            </Button>
                        )}
                    </Space>
                </Flex>

                <Flex wrap gap={12}>
                    <Input
                        allowClear
                        placeholder="搜索用户名 / 昵称 / 邮箱 / 手机"
                        prefix={<SearchOutlined />}
                        style={{ width: 260 }}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        onPressEnter={() =>
                            void loadList(
                                1,
                                pageSize,
                                keyword,
                                deptFilter,
                                statusFilter,
                            )
                        }
                    />
                    <TreeSelect
                        allowClear
                        placeholder="按部门筛选"
                        style={{ width: 200 }}
                        treeData={deptTreeData}
                        value={deptFilter}
                        onChange={(val) => {
                            setDeptFilter(val);
                            void loadList(
                                1,
                                pageSize,
                                keyword,
                                val,
                                statusFilter,
                            );
                        }}
                    />
                    <Select
                        allowClear
                        placeholder="状态"
                        style={{ width: 120 }}
                        value={statusFilter}
                        options={[
                            { label: '正常', value: 1 },
                            { label: '停用', value: 0 },
                        ]}
                        onChange={(val) => {
                            setStatusFilter(val);
                            void loadList(
                                1,
                                pageSize,
                                keyword,
                                deptFilter,
                                val,
                            );
                        }}
                    />
                    <Button
                        type="primary"
                        onClick={() =>
                            void loadList(
                                1,
                                pageSize,
                                keyword,
                                deptFilter,
                                statusFilter,
                            )
                        }
                    >
                        查询
                    </Button>
                </Flex>

                <Table<AdminRecord>
                    rowKey="id"
                    loading={loading}
                    columns={columns}
                    dataSource={records}
                    scroll={{ x: 1400 }}
                    size="middle"
                    pagination={{
                        current,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        showTotal: (t) => `共 ${t} 条`,
                        onChange: (p, s) =>
                            void loadList(
                                p,
                                s,
                                keyword,
                                deptFilter,
                                statusFilter,
                            ),
                    }}
                />
            </Flex>

            <Modal
                title={editing ? '编辑管理员' : '新增管理员'}
                open={modalOpen}
                width={760}
                confirmLoading={submitting}
                onOk={() => void handleSubmit()}
                onCancel={() => setModalOpen(false)}
                destroyOnHidden
            >
                <Form form={form} layout="vertical">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="username"
                                label="用户名"
                                rules={[
                                    { required: true, message: '请输入用户名' },
                                ]}
                            >
                                <Input placeholder="请输入用户名" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="nickname"
                                label="昵称"
                                rules={[
                                    { required: true, message: '请输入昵称' },
                                ]}
                            >
                                <Input placeholder="请输入昵称" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="email"
                                label="邮箱"
                                rules={[
                                    { required: true, message: '请输入邮箱' },
                                    {
                                        type: 'email',
                                        message: '请输入正确的邮箱格式',
                                    },
                                ]}
                            >
                                <Input placeholder="请输入邮箱" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="mobile"
                                label="手机号"
                                rules={[
                                    { required: true, message: '请输入手机号' },
                                ]}
                            >
                                <Input placeholder="请输入手机号" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="dept_id"
                                label="所属部门"
                                rules={[
                                    {
                                        required: true,
                                        message: '请选择所属部门',
                                    },
                                ]}
                            >
                                <TreeSelect
                                    treeDefaultExpandAll
                                    treeData={deptTreeData}
                                    placeholder="请选择部门"
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="role_id"
                                label="分配角色"
                                rules={[
                                    { required: true, message: '请选择角色' },
                                ]}
                            >
                                <Select
                                    mode="multiple"
                                    placeholder="请选择角色"
                                    options={roleOptions.map((r) => ({
                                        label: r.name,
                                        value: r.role_id,
                                    }))}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="sex"
                                label="性别"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group>
                                    <Radio value={0}>男</Radio>
                                    <Radio value={1}>女</Radio>
                                </Radio.Group>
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
                                    <Radio.Button value={1}>正常</Radio.Button>
                                    <Radio.Button value={0}>停用</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        {!editing && (
                            <>
                                <Col span={12}>
                                    <Form.Item
                                        name="password"
                                        label="登录密码"
                                        rules={[
                                            {
                                                required: true,
                                                message: '请输入密码',
                                            },
                                            {
                                                min: 6,
                                                message: '密码至少 6 位',
                                            },
                                        ]}
                                    >
                                        <Input.Password placeholder="请输入密码" />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item
                                        name="rePassword"
                                        label="确认密码"
                                        dependencies={['password']}
                                        rules={[
                                            {
                                                required: true,
                                                message: '请再次输入密码',
                                            },
                                            ({ getFieldValue }) => ({
                                                validator(_, value) {
                                                    if (
                                                        !value ||
                                                        getFieldValue(
                                                            'password',
                                                        ) === value
                                                    ) {
                                                        return Promise.resolve();
                                                    }
                                                    return Promise.reject(
                                                        new Error(
                                                            '两次输入的密码不一致',
                                                        ),
                                                    );
                                                },
                                            }),
                                        ]}
                                    >
                                        <Input.Password placeholder="请再次输入密码" />
                                    </Form.Item>
                                </Col>
                            </>
                        )}
                    </Row>
                </Form>
            </Modal>

            <Modal
                title={`重置密码：${resetTarget?.username ?? ''}`}
                open={resetOpen}
                confirmLoading={resetSubmitting}
                onOk={() => void handleResetPassword()}
                onCancel={() => setResetOpen(false)}
                destroyOnHidden
            >
                <Form form={resetForm} layout="vertical">
                    <Form.Item
                        name="password"
                        label="新密码"
                        rules={[
                            { required: true, message: '请输入新密码' },
                            { min: 6, message: '密码至少 6 位' },
                        ]}
                    >
                        <Input.Password placeholder="请输入新密码" />
                    </Form.Item>
                    <Form.Item
                        name="rePassword"
                        label="确认新密码"
                        dependencies={['password']}
                        rules={[
                            { required: true, message: '请再次输入新密码' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (
                                        !value ||
                                        getFieldValue('password') === value
                                    ) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(
                                        new Error('两次输入的密码不一致'),
                                    );
                                },
                            }),
                        ]}
                    >
                        <Input.Password placeholder="请再次输入新密码" />
                    </Form.Item>
                </Form>
            </Modal>
        </>
    );
}
