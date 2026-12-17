import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Alert, Button, Form, Input } from 'antd';
import { useState } from 'react';
import PasswordInput from '@/components/password-input';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

type ResetPasswordValues = {
    email: string;
    password: string;
    password_confirmation: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const [form] = Form.useForm<ResetPasswordValues>();
    const [processing, setProcessing] = useState(false);
    const [tokenErrors, setTokenErrors] = useState<string[]>([]);

    function submit(values: ResetPasswordValues) {
        if (processing) {
            return;
        }

        router.post(
            update(),
            { ...values, token, email },
            {
                onStart: () => {
                    setProcessing(true);
                    setTokenErrors([]);
                },
                onFinish: () => setProcessing(false),
                onSuccess: () =>
                    form.resetFields(['password', 'password_confirmation']),
                onError: (errors) => {
                    form.setFields(
                        (
                            [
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
                    setTokenErrors(
                        typeof errors.token === 'string'
                            ? [errors.token]
                            : (errors.token ?? []),
                    );
                },
            },
        );
    }

    return (
        <>
            <Head title="重置密码" />

            {tokenErrors.length > 0 && (
                <Alert
                    type="error"
                    showIcon
                    title={tokenErrors.join('；')}
                    style={{ marginBottom: 16 }}
                />
            )}

            <Form
                form={form}
                layout="vertical"
                size="large"
                initialValues={{ email }}
                validateTrigger={['onChange', 'onBlur']}
                onFinish={submit}
                disabled={processing}
                requiredMark={false}
                noValidate
            >
                <Form.Item label="邮箱" name="email">
                    <Input
                        type="email"
                        autoComplete="email"
                        prefix={<MailOutlined />}
                        readOnly
                    />
                </Form.Item>

                <Form.Item
                    label="新密码"
                    name="password"
                    rules={[{ required: true, message: '请输入新密码' }]}
                >
                    <PasswordInput
                        autoComplete="new-password"
                        autoFocus
                        placeholder="请输入新密码"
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
                        autoComplete="new-password"
                        placeholder="再次输入新密码"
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
                        data-test="reset-password-button"
                    >
                        重置密码
                    </Button>
                </Form.Item>
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: '重置密码',
    description: '请输入您的新密码',
};
