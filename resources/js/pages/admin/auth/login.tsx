import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Alert, Button, Checkbox, Form, Input } from 'antd';
import { useState } from 'react';
import { store } from '@/routes/admin/login';

type Props = {
    status?: string;
};

type LoginValues = {
    email: string;
    password: string;
    remember: boolean;
};

export default function Login({ status }: Props) {
    const [form] = Form.useForm<LoginValues>();
    const [processing, setProcessing] = useState(false);

    function submit(values: LoginValues) {
        if (processing) {
            return;
        }

        router.post(store(), values, {
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => form.resetFields(['password']),
            onError: (errors) => {
                form.setFields(
                    (['email', 'password', 'remember'] as const).map((name) => {
                        const error = errors[name];

                        return {
                            name,
                            errors:
                                typeof error === 'string'
                                    ? [error]
                                    : (error ?? []),
                        };
                    }),
                );
            },
        });
    }

    return (
        <>
            <Head title="管理员登录" />

            {status && (
                <Alert
                    type="success"
                    showIcon
                    message={status}
                    style={{ marginBottom: 20 }}
                />
            )}

            <Form<LoginValues>
                form={form}
                layout="vertical"
                size="large"
                initialValues={{ remember: false }}
                validateTrigger={['onChange', 'onBlur']}
                onFinish={submit}
                disabled={processing}
                requiredMark={false}
            >
                <Form.Item
                    label="管理员邮箱"
                    name="email"
                    normalize={(value: string) => value.trim()}
                    validateFirst
                    rules={[
                        { required: true, message: '请输入管理员邮箱' },
                        { type: 'email', message: '请输入有效的邮箱地址' },
                    ]}
                >
                    <Input
                        id="email"
                        type="email"
                        autoFocus
                        autoComplete="email"
                        placeholder="admin@example.com"
                        prefix={<MailOutlined />}
                    />
                </Form.Item>

                <Form.Item
                    label="密码"
                    name="password"
                    rules={[{ required: true, message: '请输入密码' }]}
                >
                    <Input.Password
                        id="password"
                        autoComplete="current-password"
                        placeholder="请输入管理员密码"
                        prefix={<LockOutlined />}
                    />
                </Form.Item>

                <Form.Item
                    name="remember"
                    valuePropName="checked"
                    style={{ marginBottom: 20 }}
                >
                    <Checkbox>记住登录状态</Checkbox>
                </Form.Item>

                <Form.Item style={{ marginBottom: 0 }}>
                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                        disabled={processing}
                        data-test="admin-login-button"
                    >
                        登录后台
                    </Button>
                </Form.Item>
            </Form>
        </>
    );
}

Login.layout = {
    title: '管理员登录',
    description: '请输入管理员账号与密码以访问控制台',
};
