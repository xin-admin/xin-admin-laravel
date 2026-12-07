import { HistoryOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import {
    App,
    Avatar,
    Button,
    Card,
    Flex,
    Form,
    Input,
    List,
    Radio,
    Space,
    Tabs,
    Tag,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import {
    loginRecords as fetchLoginRecords,
    updateInfo,
    updatePassword,
    uploadAvatar,
} from '@/actions/App/Http/Controllers/Admin/ProfileController';
import { FileUploader } from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { ApiResponse, LoginRecordItem } from '@/types';

export default function AdminProfilePage() {
    const { message } = App.useApp();
    const { admin } = useAdminAuth();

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

    return (
        <>
            <Head title="个人中心" />

            <Card style={{ maxWidth: 860, margin: '0 auto' }}>
                <Tabs
                    tabPosition="left"
                    items={[
                        {
                            key: 'info',
                            label: (
                                <span>
                                    <UserOutlined /> 基本资料
                                </span>
                            ),
                            children: (
                                <Flex
                                    vertical
                                    gap={20}
                                    style={{ maxWidth: 520 }}
                                >
                                    <FileUploader
                                        variant="avatar"
                                        action={uploadAvatar.url()}
                                        avatarUrl={admin?.avatar_url}
                                        avatarSize={96}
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
                                        <Form.Item
                                            name="username"
                                            label="用户名"
                                        >
                                            <Input disabled />
                                        </Form.Item>
                                        <Form.Item
                                            name="nickname"
                                            label="昵称"
                                            rules={[
                                                {
                                                    required: true,
                                                    message: '请输入昵称',
                                                },
                                            ]}
                                        >
                                            <Input />
                                        </Form.Item>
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
                                        <Form.Item
                                            name="email"
                                            label="邮箱"
                                            rules={[
                                                {
                                                    required: true,
                                                    message: '请输入邮箱',
                                                },
                                                {
                                                    type: 'email',
                                                    message: '邮箱格式不正确',
                                                },
                                            ]}
                                        >
                                            <Input />
                                        </Form.Item>
                                        <Form.Item
                                            name="mobile"
                                            label="手机号"
                                            rules={[
                                                {
                                                    required: true,
                                                    message: '请输入手机号',
                                                },
                                            ]}
                                        >
                                            <Input />
                                        </Form.Item>
                                        <Form.Item name="bio" label="个人简介">
                                            <Input.TextArea rows={3} />
                                        </Form.Item>
                                        <Button
                                            type="primary"
                                            htmlType="submit"
                                            loading={savingProfile}
                                            block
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
                                <span>
                                    <LockOutlined /> 修改密码
                                </span>
                            ),
                            children: (
                                <Form
                                    form={passwordForm}
                                    layout="vertical"
                                    style={{ maxWidth: 460 }}
                                    onFinish={() => void handleUpdatePassword()}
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
                                        <Input.Password />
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
                                        <Input.Password />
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
                                        <Input.Password />
                                    </Form.Item>
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        loading={savingPassword}
                                        block
                                    >
                                        确认修改
                                    </Button>
                                </Form>
                            ),
                        },
                        {
                            key: 'loginlog',
                            label: (
                                <span>
                                    <HistoryOutlined /> 登录日志
                                </span>
                            ),
                            children: (
                                <List
                                    loading={recordsLoading}
                                    dataSource={records}
                                    renderItem={(item) => (
                                        <List.Item>
                                            <List.Item.Meta
                                                avatar={
                                                    <Avatar
                                                        style={{
                                                            backgroundColor:
                                                                item.status ===
                                                                '0'
                                                                    ? '#52c41a'
                                                                    : '#fa8c16',
                                                        }}
                                                    >
                                                        {item.status === '0'
                                                            ? '成'
                                                            : '败'}
                                                    </Avatar>
                                                }
                                                title={
                                                    <Space>
                                                        <span>
                                                            {item.username}
                                                        </span>
                                                        <Tag
                                                            color={
                                                                item.status ===
                                                                '0'
                                                                    ? 'success'
                                                                    : 'warning'
                                                            }
                                                        >
                                                            {item.msg ||
                                                                (item.status ===
                                                                '0'
                                                                    ? '登录成功'
                                                                    : '登录失败')}
                                                        </Tag>
                                                    </Space>
                                                }
                                                description={
                                                    <Space wrap size="middle">
                                                        <span>
                                                            时间：
                                                            {formatDateTime(
                                                                item.login_time,
                                                            )}
                                                        </span>
                                                        <span>
                                                            IP：{item.ipaddr} (
                                                            {
                                                                item.login_location
                                                            }
                                                            )
                                                        </span>
                                                        <span>
                                                            环境：{item.browser}{' '}
                                                            / {item.os}
                                                        </span>
                                                    </Space>
                                                }
                                            />
                                        </List.Item>
                                    )}
                                />
                            ),
                        },
                    ]}
                />
            </Card>
        </>
    );
}
