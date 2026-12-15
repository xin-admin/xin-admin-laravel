import { MailOutlined } from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Alert, Button, Flex, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import TextLink from '@/components/text-link';
import { login } from '@/routes';
import { email } from '@/routes/password';

type ForgotPasswordValues = { email: string };

export default function ForgotPassword({ status }: { status?: string }) {
    const [form] = Form.useForm<ForgotPasswordValues>();
    const [processing, setProcessing] = useState(false);

    function submit(values: ForgotPasswordValues) {
        if (processing) {
            return;
        }

        router.post(
            email(),
            { email: values.email.trim() },
            {
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onError: ({ email: error }) => {
                    form.setFields([
                        {
                            name: 'email',
                            errors:
                                typeof error === 'string'
                                    ? [error]
                                    : (error ?? []),
                        },
                    ]);
                },
            },
        );
    }

    return (
        <>
            <Head title="忘记密码" />

            {status && (
                <Alert
                    type="success"
                    showIcon
                    title={status}
                    style={{ marginBottom: 16 }}
                />
            )}

            <Flex vertical gap="large">
                <Form
                    form={form}
                    layout="vertical"
                    validateTrigger={['onChange', 'onBlur']}
                    onFinish={submit}
                    disabled={processing}
                    noValidate
                >
                    <Form.Item
                        label="邮箱"
                        name="email"
                        validateFirst
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: '请输入邮箱',
                            },
                            {
                                type: 'email',
                                transform: (value: string) => value.trim(),
                                message: '请输入有效的邮箱地址',
                            },
                        ]}
                    >
                        <Input
                            type="email"
                            autoComplete="email"
                            autoFocus
                            placeholder="email@example.com"
                            prefix={<MailOutlined />}
                        />
                    </Form.Item>

                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                        data-test="email-password-reset-link-button"
                    >
                        发送重置链接
                    </Button>
                </Form>

                <Typography.Text
                    type="secondary"
                    style={{ textAlign: 'center' }}
                >
                    或者返回 <TextLink href={login()}>登录</TextLink>
                </Typography.Text>
            </Flex>
        </>
    );
}

ForgotPassword.layout = {
    title: '忘记密码',
    description: '输入邮箱，我们将向您发送密码重置链接',
};
