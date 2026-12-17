import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Head, router, setLayoutProps } from '@inertiajs/react';
import { Alert, Button, Checkbox, Flex, Form, Input, Typography } from 'antd';
import { useEffect, useState } from 'react';
import PasskeyVerify from '@/components/passkey-verify';
import TextLink from '@/components/text-link';
import { useSiteConfig } from '@/hooks/use-site-config';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

type LoginValues = {
    email: string;
    password: string;
    remember: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const siteConfig = useSiteConfig();
    const [form] = Form.useForm<LoginValues>();
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        setLayoutProps({
            title: '登录',
            description: `登录以继续使用 ${siteConfig.title}`,
        });
    }, [siteConfig.title]);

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
            <Head title="登录" />

            {status && (
                <Alert
                    type="success"
                    showIcon
                    title={status}
                    style={{ marginBottom: 16 }}
                />
            )}

            <PasskeyVerify />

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
                    label="邮箱"
                    name="email"
                    normalize={(value: string) => value.trim()}
                    validateFirst
                    rules={[
                        { required: true, message: '请输入邮箱' },
                        { type: 'email', message: '请输入有效的邮箱地址' },
                    ]}
                >
                    <Input
                        type="email"
                        autoFocus
                        autoComplete="email"
                        placeholder="email@example.com"
                        prefix={<MailOutlined />}
                    />
                </Form.Item>

                <Form.Item
                    label="密码"
                    name="password"
                    rules={[{ required: true, message: '请输入密码' }]}
                >
                    <Input.Password
                        autoComplete="current-password"
                        placeholder="请输入密码"
                        prefix={<LockOutlined />}
                    />
                </Form.Item>

                <Flex
                    align="center"
                    justify="space-between"
                    gap="small"
                    wrap
                    style={{ marginBottom: 20 }}
                >
                    <Form.Item
                        name="remember"
                        valuePropName="checked"
                        style={{ marginBottom: 0 }}
                    >
                        <Checkbox>记住我</Checkbox>
                    </Form.Item>
                    {canResetPassword && (
                        <TextLink href={request()}>忘记密码？</TextLink>
                    )}
                </Flex>

                <Form.Item style={{ marginBottom: 0 }}>
                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                        disabled={processing}
                    >
                        登录
                    </Button>
                </Form.Item>
            </Form>

            <div className="mt-4 text-center">
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    还没有账号？ <TextLink href={register()}>立即注册</TextLink>
                </Typography.Text>
            </div>
        </>
    );
}

Login.layout = {
    title: '登录',
    description: '登录以继续使用',
};
