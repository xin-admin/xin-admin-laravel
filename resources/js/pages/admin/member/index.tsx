import {
    CheckCircleOutlined,
    ClockCircleOutlined,
    DeleteOutlined,
    EditOutlined,
    KeyOutlined,
    PlusOutlined,
    RedoOutlined,
    ReloadOutlined,
    SafetyCertificateOutlined,
    SearchOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType } from 'antd';
import {
    App,
    Avatar,
    Button,
    Col,
    Flex,
    Form,
    Input,
    Modal,
    Row,
    Select,
    Space,
    Switch,
    Table,
    Tag,
    theme,
    Tooltip,
    Typography,
} from 'antd';
import { useCallback, useMemo, useState } from 'react';
import {
    destroy,
    disableTwoFactor,
    index as fetchMembers,
    resetPassword,
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/MemberController';
import {
    AdminFilterCard,
    AdminTableCard,
    TableActions,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useAdminTable } from '@/hooks/use-admin-table';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { MemberRecord, PaginatedResponse } from '@/types';

type MemberQueryParams = {
    email_verified?: string;
    two_factor?: string;
};

type MemberFormValues = {
    name: string;
    email: string;
    email_verified?: boolean;
    password?: string;
    rePassword?: string;
};

type ResetPasswordFormValues = {
    password: string;
    rePassword: string;
};

function getInitial(name: string): string {
    const trimmed = name.trim();
    return trimmed ? trimmed.slice(0, 1).toUpperCase() : 'U';
}

export default function AdminMembersPage() {
    const { message } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<MemberRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm<MemberFormValues>();

    const [resetOpen, setResetOpen] = useState(false);
    const [resetTarget, setResetTarget] = useState<MemberRecord | null>(null);
    const [resetSubmitting, setResetSubmitting] = useState(false);
    const [resetForm] = Form.useForm<ResetPasswordFormValues>();

    const table = useAdminTable<MemberRecord, MemberQueryParams>({
        defaultPageSize: 15,
        request: (query) =>
            adminHttp.get<PaginatedResponse<MemberRecord>>(
                fetchMembers.url({ query }),
            ),
    });

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({ email_verified: true });
        setModalOpen(true);
    };

    const openEdit = useCallback(
        (record: MemberRecord) => {
            setEditing(record);
            form.setFieldsValue({
                name: record.name,
                email: record.email,
                email_verified: Boolean(record.email_verified_at),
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
                message.success('前台用户更新成功');
            } else {
                await adminHttp.post(store.url(), values);
                message.success('前台用户创建成功');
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

    const handleDisableTwoFactor = useCallback(
        async (id: number) => {
            try {
                await adminHttp.put(disableTwoFactor.url(id));
                message.success('已关闭该用户的两步验证');
                await table.reload();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '操作失败',
                );
            }
        },
        [message, table],
    );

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

    const columns = useMemo<TableColumnsType<MemberRecord>>(
        () => [
            {
                title: 'ID',
                dataIndex: 'id',
                width: 72,
                sorter: true,
                render: (id: number) => (
                    <span className="tabular-nums">{id}</span>
                ),
            },
            {
                title: '用户名称',
                dataIndex: 'name',
                align: 'left',
                width: 185,
                sorter: true,
                render: (name: string) => (
                    <Space size={8}>
                        <Avatar
                            size="small"
                            style={{
                                backgroundColor: token.colorPrimaryBg,
                                color: token.colorPrimary,
                                fontWeight: 600,
                            }}
                        >
                            {getInitial(name)}
                        </Avatar>
                        <Typography.Text strong>{name}</Typography.Text>
                    </Space>
                ),
            },
            {
                title: '邮箱',
                dataIndex: 'email',
                align: 'left',
                ellipsis: true,
                render: (email: string) => (
                    <Typography.Text copyable>{email}</Typography.Text>
                ),
            },
            {
                title: '邮箱验证',
                dataIndex: 'email_verified_at',
                width: 115,
                render: (verifiedAt: string | null) =>
                    verifiedAt ? (
                        <Tooltip
                            title={`验证时间：${formatDateTime(verifiedAt)}`}
                        >
                            <Tag color="success" icon={<CheckCircleOutlined />}>
                                已验证
                            </Tag>
                        </Tooltip>
                    ) : (
                        <Tag color="warning" icon={<ClockCircleOutlined />}>
                            未验证
                        </Tag>
                    ),
            },
            {
                title: '安全认证',
                key: 'security',
                width: 185,
                render: (_, record) => {
                    const has2fa = Boolean(record.two_factor_confirmed_at);
                    const passkeysCount = record.passkeys_count ?? 0;

                    return (
                        <Space size={[4, 4]} wrap>
                            {has2fa ? (
                                <Tooltip
                                    title={`开启时间：${formatDateTime(record.two_factor_confirmed_at)}`}
                                >
                                    <Tag
                                        color="blue"
                                        icon={<SafetyCertificateOutlined />}
                                    >
                                        2FA 已开启
                                    </Tag>
                                </Tooltip>
                            ) : (
                                <Tag>2FA 未开启</Tag>
                            )}
                            {passkeysCount > 0 && (
                                <Tag color="purple" icon={<KeyOutlined />}>
                                    通行密钥 ×{passkeysCount}
                                </Tag>
                            )}
                        </Space>
                    );
                },
            },
            {
                title: '注册时间',
                dataIndex: 'created_at',
                width: 165,
                sorter: true,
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
                width: 225,
                render: (_, record) => (
                    <TableActions
                        items={[
                            {
                                key: 'edit',
                                label: '编辑',
                                icon: <EditOutlined />,
                                hidden: !can('member.update'),
                                onClick: () => openEdit(record),
                            },
                            {
                                key: 'reset-password',
                                label: '重置密码',
                                icon: <RedoOutlined />,
                                hidden: !can('member.resetPassword'),
                                onClick: () => {
                                    setResetTarget(record);
                                    resetForm.resetFields();
                                    setResetOpen(true);
                                },
                            },
                            {
                                key: 'disable-2fa',
                                label: '关闭 2FA',
                                icon: <SafetyCertificateOutlined />,
                                hidden:
                                    !can('member.update') ||
                                    !record.two_factor_confirmed_at,
                                confirm: {
                                    title: '确认关闭该用户的两步验证？',
                                    description:
                                        '关闭后用户再次登录将无需输入动态验证码。',
                                },
                                onClick: () =>
                                    handleDisableTwoFactor(record.id),
                            },
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                hidden: !can('member.delete'),
                                confirm: {
                                    title: '确认删除该前台用户？',
                                    description:
                                        '删除后将同时清除该用户的会话与通行密钥，且不可恢复。',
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
            handleDelete,
            handleDisableTwoFactor,
            openEdit,
            resetForm,
            token.colorPrimary,
            token.colorPrimaryBg,
        ],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    return (
        <>
            <Head title="前台用户" />

            <Flex vertical gap={16}>
                <AdminFilterCard>
                    <Form layout="inline" className="gap-y-2.5">
                        <Form.Item label="关键词" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="用户名称 / 邮箱"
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
                        <Form.Item label="邮箱验证" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部状态"
                                style={{ width: 120 }}
                                value={table.params.email_verified}
                                options={[
                                    { label: '已验证', value: '1' },
                                    { label: '未验证', value: '0' },
                                ]}
                                onChange={(val) =>
                                    void table.search({
                                        email_verified: val,
                                    })
                                }
                            />
                        </Form.Item>
                        <Form.Item label="两步验证" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部状态"
                                style={{ width: 120 }}
                                value={table.params.two_factor}
                                options={[
                                    { label: '已开启', value: '1' },
                                    { label: '未开启', value: '0' },
                                ]}
                                onChange={(val) =>
                                    void table.search({
                                        two_factor: val,
                                    })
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
                            can('member.create') && (
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    onClick={openCreate}
                                >
                                    新增用户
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

                    <Table<MemberRecord>
                        {...table.tableProps}
                        rowKey="id"
                        columns={visibleColumns}
                        scroll={{ x: 980 }}
                    />
                </AdminTableCard>
            </Flex>

            <Modal
                title={editing ? '编辑前台用户' : '新增前台用户'}
                open={modalOpen}
                width={560}
                confirmLoading={submitting}
                onOk={() => void handleSubmit()}
                onCancel={() => setModalOpen(false)}
                destroyOnHidden
            >
                <Form<MemberFormValues>
                    form={form}
                    layout="vertical"
                    className="mt-3"
                >
                    <Form.Item
                        name="name"
                        label="用户名称"
                        rules={[
                            { required: true, message: '请输入用户名称' },
                            {
                                max: 255,
                                message: '用户名称不能超过 255 个字符',
                            },
                        ]}
                    >
                        <Input placeholder="请输入用户名称" />
                    </Form.Item>

                    <Form.Item
                        name="email"
                        label="邮箱"
                        rules={[
                            { required: true, message: '请输入邮箱地址' },
                            { type: 'email', message: '请输入正确的邮箱格式' },
                        ]}
                    >
                        <Input placeholder="请输入邮箱地址" />
                    </Form.Item>

                    {!editing && (
                        <Row gutter={16}>
                            <Col span={12}>
                                <Form.Item
                                    name="password"
                                    label="登录密码"
                                    rules={[
                                        {
                                            required: true,
                                            message: '请输入登录密码',
                                        },
                                        { min: 6, message: '密码至少 6 位' },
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
                        </Row>
                    )}

                    <Form.Item
                        name="email_verified"
                        label="邮箱已验证"
                        valuePropName="checked"
                        extra="开启后该用户无需再次点击验证邮件即可正常使用全部前台功能"
                    >
                        <Switch
                            checkedChildren="已验证"
                            unCheckedChildren="未验证"
                        />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal
                title={`重置密码：${resetTarget?.name ?? ''}`}
                open={resetOpen}
                confirmLoading={resetSubmitting}
                onOk={() => void handleResetPassword()}
                onCancel={() => setResetOpen(false)}
                destroyOnHidden
            >
                <Form<ResetPasswordFormValues>
                    form={resetForm}
                    layout="vertical"
                    className="mt-3"
                >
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
