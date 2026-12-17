import {
    HistoryOutlined,
    LockOutlined,
    ReloadOutlined,
    SaveOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import type { TableColumnsType } from 'antd';
import {
    App,
    Avatar,
    Button,
    Card,
    Col,
    Flex,
    Form,
    Input,
    Radio,
    Row,
    Table,
    Tabs,
    Tag,
    theme,
    Typography,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    loginRecords as fetchLoginRecords,
    updateInfo,
    updatePassword,
    uploadAvatar,
} from '@/actions/App/Http/Controllers/Admin/ProfileController';
import { AdminStatusBadge, FileUploader } from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useIsMobile } from '@/hooks/use-mobile';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { ApiResponse, LoginRecordItem } from '@/types';

export default function AdminProfilePage() {
    const { message } = App.useApp();
    const { token } = theme.useToken();
    const { admin, isSuperAdmin } = useAdminAuth();
    const isMobile = useIsMobile();

    const [profileForm] = Form.useForm();
    const [passwordForm] = Form.useForm();

    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    const [recordsLoading, setRecordsLoading] = useState(false);
    const [records, setRecords] = useState<LoginRecordItem[]>([]);

    useEffect(() => {
        if (admin) {
            profileForm.setFieldsValue({
                username: admin.username,
                nickname: admin.nickname,
                sex: admin.sex ?? 0,
                bio: admin.bio ?? '',
                email: admin.email,
                mobile: admin.mobile ?? '',
            });
        }
    }, [admin, profileForm]);

    const loadRecords = useCallback(async () => {
        setRecordsLoading(true);
        try {
            const res = await adminHttp.get<ApiResponse<LoginRecordItem[]>>(
                fetchLoginRecords.url(),
            );
            setRecords(res.data ?? []);
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '加载登录日志失败',
            );
        } finally {
            setRecordsLoading(false);
        }
    }, [message]);

    useEffect(() => {
        void loadRecords();
    }, [loadRecords]);

    const handleSaveProfile = async () => {
        try {
            const values = await profileForm.validateFields();
            setSavingProfile(true);
            await adminHttp.put(updateInfo.url(), {
                nickname: values.nickname,
                sex: values.sex,
                bio: values.bio,
                email: values.email,
                mobile: values.mobile,
            });
            message.success('个人信息更新成功');
            router.reload({ only: ['auth'] });
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSavingProfile(false);
        }
    };

    const handleUpdatePassword = async () => {
        try {
            const values = await passwordForm.validateFields();
            setSavingPassword(true);
            await adminHttp.put(updatePassword.url(), values);
            message.success('密码修改成功');
            passwordForm.resetFields();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSavingPassword(false);
        }
    };

    const recordColumns = useMemo<TableColumnsType<LoginRecordItem>>(
        () => [
            {
                title: '登录时间',
                dataIndex: 'login_time',
                width: 165,
                render: (value: string) => (
                    <span className="tabular-nums">
                        {formatDateTime(value)}
                    </span>
                ),
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 100,
                render: (status: string, record) => (
                    <AdminStatusBadge
                        active={status === '0'}
                        activeText={record.msg || '登录成功'}
                        inactiveText={record.msg || '登录失败'}
                    />
                ),
            },
            {
                title: 'IP 地址',
                dataIndex: 'ipaddr',
                width: 140,
                render: (ip: string) => (
                    <Typography.Text className="tabular-nums">
                        {ip || '-'}
                    </Typography.Text>
                ),
            },
            {
                title: '登录地点',
                dataIndex: 'login_location',
                align: 'left',
                ellipsis: true,
                render: (location: string) => location || '-',
            },
            {
                title: '终端环境',
                key: 'env',
                align: 'left',
                ellipsis: true,
                render: (_, record) =>
                    [record.browser, record.os].filter(Boolean).join(' / ') ||
                    '-',
            },
        ],
        [],
    );

    const displayName = admin?.nickname || admin?.username || '管理员';

    return (
        <>
            <Head title="个人中心" />

            <Flex
                vertical
                gap={16}
                style={{ maxWidth: 1040, margin: '0 auto', width: '100%' }}
            >
                <Card
                    size="small"
                    variant="outlined"
                    styles={{ body: { padding: '16px 20px' } }}
                >
                    <Flex align="center" gap={14} wrap>
                        <Avatar
                            size={48}
                            src={admin?.avatar_url || undefined}
                            icon={<UserOutlined />}
                            style={{
                                backgroundColor: token.colorPrimaryBg,
                                color: token.colorPrimary,
                                flexShrink: 0,
                            }}
                        />
                        <Flex vertical gap={2} className="min-w-0 flex-1">
                            <Flex align="center" gap={8} wrap>
                                <Typography.Title
                                    level={5}
                                    style={{ margin: 0 }}
                                >
                                    {displayName}
                                </Typography.Title>
                                {isSuperAdmin && (
                                    <Tag
                                        color="blue"
                                        style={{ marginInlineEnd: 0 }}
                                    >
                                        超级管理员
                                    </Tag>
                                )}
                            </Flex>
                            <Typography.Text
                                type="secondary"
                                style={{ fontSize: 13 }}
                            >
                                {[admin?.username, admin?.email, admin?.mobile]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </Typography.Text>
                        </Flex>
                    </Flex>
                </Card>

                <Card
                    size="small"
                    variant="outlined"
                    styles={{ body: { padding: isMobile ? 16 : '16px 20px' } }}
                >
                    <Tabs
                        tabPlacement={isMobile ? 'top' : 'start'}
                        items={[
                            {
                                key: 'info',
                                label: (
                                    <span className="inline-flex items-center gap-1.5">
                                        <UserOutlined />
                                        <span>基本资料</span>
                                    </span>
                                ),
                                children: (
                                    <Flex
                                        vertical
                                        gap={20}
                                        className={isMobile ? '' : 'pl-2'}
                                        style={{ maxWidth: 600 }}
                                    >
                                        <FileUploader
                                            variant="avatar"
                                            action={uploadAvatar.url()}
                                            avatarUrl={admin?.avatar_url}
                                            avatarSize={80}
                                            accept="image/*"
                                            maxSize={5}
                                            uploadText="更换头像"
                                            hint="支持 JPG / PNG / WebP，最大 5MB"
                                            reloadOnly={['auth']}
                                            onSuccess={() => {
                                                message.success('头像上传成功');
                                            }}
                                        />

                                        <Form
                                            form={profileForm}
                                            layout="vertical"
                                            onFinish={() =>
                                                void handleSaveProfile()
                                            }
                                        >
                                            <Row gutter={16}>
                                                <Col xs={24} sm={12}>
                                                    <Form.Item
                                                        name="username"
                                                        label="用户名"
                                                    >
                                                        <Input disabled />
                                                    </Form.Item>
                                                </Col>
                                                <Col xs={24} sm={12}>
                                                    <Form.Item
                                                        name="nickname"
                                                        label="昵称"
                                                        rules={[
                                                            {
                                                                required: true,
                                                                message:
                                                                    '请输入昵称',
                                                            },
                                                        ]}
                                                    >
                                                        <Input placeholder="请输入昵称" />
                                                    </Form.Item>
                                                </Col>
                                                <Col xs={24} sm={12}>
                                                    <Form.Item
                                                        name="email"
                                                        label="邮箱"
                                                        rules={[
                                                            {
                                                                required: true,
                                                                message:
                                                                    '请输入邮箱',
                                                            },
                                                            {
                                                                type: 'email',
                                                                message:
                                                                    '邮箱格式不正确',
                                                            },
                                                        ]}
                                                    >
                                                        <Input placeholder="请输入邮箱" />
                                                    </Form.Item>
                                                </Col>
                                                <Col xs={24} sm={12}>
                                                    <Form.Item
                                                        name="mobile"
                                                        label="手机号"
                                                        rules={[
                                                            {
                                                                required: true,
                                                                message:
                                                                    '请输入手机号',
                                                            },
                                                        ]}
                                                    >
                                                        <Input placeholder="请输入手机号" />
                                                    </Form.Item>
                                                </Col>
                                                <Col xs={24}>
                                                    <Form.Item
                                                        name="sex"
                                                        label="性别"
                                                        rules={[
                                                            { required: true },
                                                        ]}
                                                    >
                                                        <Radio.Group
                                                            optionType="button"
                                                            buttonStyle="solid"
                                                        >
                                                            <Radio.Button
                                                                value={0}
                                                            >
                                                                男
                                                            </Radio.Button>
                                                            <Radio.Button
                                                                value={1}
                                                            >
                                                                女
                                                            </Radio.Button>
                                                        </Radio.Group>
                                                    </Form.Item>
                                                </Col>
                                                <Col xs={24}>
                                                    <Form.Item
                                                        name="bio"
                                                        label="个人简介"
                                                    >
                                                        <Input.TextArea
                                                            rows={3}
                                                            placeholder="填写个人简介（选填）"
                                                        />
                                                    </Form.Item>
                                                </Col>
                                            </Row>

                                            <Button
                                                type="primary"
                                                htmlType="submit"
                                                icon={<SaveOutlined />}
                                                loading={savingProfile}
                                            >
                                                保存资料
                                            </Button>
                                        </Form>
                                    </Flex>
                                ),
                            },
                            {
                                key: 'security',
                                label: (
                                    <span className="inline-flex items-center gap-1.5">
                                        <LockOutlined />
                                        <span>修改密码</span>
                                    </span>
                                ),
                                children: (
                                    <Form
                                        form={passwordForm}
                                        layout="vertical"
                                        className={isMobile ? '' : 'pl-2'}
                                        style={{ maxWidth: 440 }}
                                        onFinish={() =>
                                            void handleUpdatePassword()
                                        }
                                    >
                                        <Form.Item
                                            name="oldPassword"
                                            label="当前密码"
                                            rules={[
                                                {
                                                    required: true,
                                                    message: '请输入当前密码',
                                                },
                                                {
                                                    min: 6,
                                                    message: '密码至少 6 位',
                                                },
                                            ]}
                                        >
                                            <Input.Password placeholder="请输入当前密码" />
                                        </Form.Item>
                                        <Form.Item
                                            name="newPassword"
                                            label="新密码"
                                            rules={[
                                                {
                                                    required: true,
                                                    message: '请输入新密码',
                                                },
                                                {
                                                    min: 6,
                                                    message: '密码至少 6 位',
                                                },
                                            ]}
                                        >
                                            <Input.Password placeholder="请输入新密码" />
                                        </Form.Item>
                                        <Form.Item
                                            name="rePassword"
                                            label="确认新密码"
                                            dependencies={['newPassword']}
                                            rules={[
                                                {
                                                    required: true,
                                                    message: '请再次输入新密码',
                                                },
                                                ({ getFieldValue }) => ({
                                                    validator(_, value) {
                                                        if (
                                                            !value ||
                                                            getFieldValue(
                                                                'newPassword',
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
                                            <Input.Password placeholder="请再次输入新密码" />
                                        </Form.Item>
                                        <Button
                                            type="primary"
                                            htmlType="submit"
                                            icon={<SaveOutlined />}
                                            loading={savingPassword}
                                        >
                                            确认修改
                                        </Button>
                                    </Form>
                                ),
                            },
                            {
                                key: 'loginlog',
                                label: (
                                    <span className="inline-flex items-center gap-1.5">
                                        <HistoryOutlined />
                                        <span>登录日志</span>
                                    </span>
                                ),
                                children: (
                                    <Flex
                                        vertical
                                        gap={12}
                                        className={isMobile ? '' : 'pl-2'}
                                    >
                                        <Flex
                                            justify="space-between"
                                            align="center"
                                        >
                                            <Typography.Text
                                                type="secondary"
                                                style={{ fontSize: 13 }}
                                            >
                                                最近登录记录（共{' '}
                                                {records.length} 条）
                                            </Typography.Text>
                                            <Button
                                                size="small"
                                                icon={<ReloadOutlined />}
                                                loading={recordsLoading}
                                                onClick={() =>
                                                    void loadRecords()
                                                }
                                            >
                                                刷新
                                            </Button>
                                        </Flex>

                                        <Table<LoginRecordItem>
                                            rowKey={(record) =>
                                                `${record.login_time}-${record.ipaddr}-${record.status}`
                                            }
                                            size="small"
                                            loading={recordsLoading}
                                            columns={recordColumns}
                                            dataSource={records}
                                            scroll={{ x: 640 }}
                                            pagination={{
                                                pageSize: 10,
                                                showTotal: (t) => `共 ${t} 条`,
                                            }}
                                        />
                                    </Flex>
                                ),
                            },
                        ]}
                    />
                </Card>
            </Flex>
        </>
    );
}
