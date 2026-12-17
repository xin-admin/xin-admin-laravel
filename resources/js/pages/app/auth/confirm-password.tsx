import { LockOutlined } from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Button, Form } from 'antd';
import { useState } from 'react';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import { store } from '@/routes/password/confirm';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';

type ConfirmPasswordValues = { password: string };

export default function ConfirmPassword() {
    const [form] = Form.useForm<ConfirmPasswordValues>();
    const [processing, setProcessing] = useState(false);

    function submit(values: ConfirmPasswordValues) {
        if (processing) {
            return;
        }

        router.post(store(), values, {
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => form.resetFields(['password']),
            onError: ({ password }) => {
                form.setFields([
                    {
                        name: 'password',
                        errors:
                            typeof password === 'string'
                                ? [password]
                                : (password ?? []),
                    },
                ]);
            },
        });
    }

    return (
        <>
            <Head title="确认密码" />

            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label="使用通行密钥确认"
                loadingLabel="确认中..."
                separator="或使用密码确认"
            />

            <Form
                form={form}
                layout="vertical"
                size="large"
                validateTrigger={['onChange', 'onBlur']}
                onFinish={submit}
                disabled={processing}
                requiredMark={false}
            >
                <Form.Item
                    label="密码"
                    name="password"
                    rules={[{ required: true, message: '请输入密码' }]}
                >
                    <PasswordInput
                        placeholder="请输入密码"
                        autoComplete="current-password"
                        prefix={<LockOutlined />}
                        autoFocus
                    />
                </Form.Item>

                <Form.Item style={{ marginBottom: 0 }}>
                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                        data-test="confirm-password-button"
                    >
                        确认密码
                    </Button>
                </Form.Item>
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: '确认密码',
    description: '这是应用的安全区域，继续操作前请先确认您的密码。',
};
