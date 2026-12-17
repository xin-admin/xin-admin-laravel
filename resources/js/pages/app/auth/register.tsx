import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Button, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

type RegisterValues = {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function Register({ passwordRules }: Props) {
    const [form] = Form.useForm<RegisterValues>();
    const [processing, setProcessing] = useState(false);

    function submit(values: RegisterValues) {
        if (processing) {
            return;
        }

        router.post(
            store(),
            { ...values, name: values.name.trim(), email: values.email.trim() },
            {
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () =>
                    form.resetFields(['password', 'password_confirmation']),
                onError: (errors) => {
                    form.setFields(
                        (
                            [
                                'name',
                                'email',
                                'password',
                                'password_confirmation',
                            ] as const
                        ).map((name) => {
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
            },
        );
    }

    return (
        <>
            <Head title="注册" />

            <Form<RegisterValues>
                form={form}
                layout="vertical"
                size="large"
                validateTrigger={['onChange', 'onBlur']}
                onFinish={submit}
                disabled={processing}
                requiredMark={false}
                noValidate
            >
                <Form.Item
                    label="姓名"
                    name="name"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: '请输入姓名',
                        },
                    ]}
                >
                    <Input
                        autoComplete="name"
                        placeholder="请输入姓名"
                        prefix={<UserOutlined />}
                    />
                </Form.Item>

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
                        placeholder="email@example.com"
                        prefix={<MailOutlined />}
                    />
                </Form.Item>

                <Form.Item
                    label="密码"
                    name="password"
                    rules={[{ required: true, message: '请输入密码' }]}
                >
                    <PasswordInput
                        placeholder="请输入密码"
                        prefix={<LockOutlined />}
                        passwordrules={passwordRules}
                    />
                </Form.Item>

                <Form.Item
                    label="确认密码"
                    name="password_confirmation"
                    dependencies={['password']}
                    validateFirst
                    rules={[
                        { required: true, message: '请再次输入密码' },
                        ({ getFieldValue }) => ({
                            validator: (_, value: string) =>
                                value === getFieldValue('password')
                                    ? Promise.resolve()
                                    : Promise.reject(
                                          new Error('两次输入的密码不一致'),
                                      ),
                        }),
                    ]}
                >
                    <PasswordInput
                        placeholder="再次输入密码"
                        prefix={<LockOutlined />}
                        passwordrules={passwordRules}
                    />
                </Form.Item>

                <Form.Item style={{ marginBottom: 0 }}>
                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                        disabled={processing}
                    >
                        创建账号
                    </Button>
                </Form.Item>
            </Form>

            <div className="mt-4 text-center">
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    已有账号？ <TextLink href={login()}>直接登录</TextLink>
                </Typography.Text>
            </div>
        </>
    );
}

Register.layout = {
    title: '创建账号',
    description: '请填写以下信息完成注册',
};
