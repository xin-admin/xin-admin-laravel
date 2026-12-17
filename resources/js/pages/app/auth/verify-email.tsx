import { Head, router } from '@inertiajs/react';
import { Alert, Button, Flex, Form } from 'antd';
import { useState } from 'react';
import TextLink from '@/components/text-link';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    function submit() {
        if (processing) {
            return;
        }

        router.post(
            send(),
            {},
            {
                onStart: () => {
                    setProcessing(true);
                    setErrors([]);
                },
                onFinish: () => setProcessing(false),
                onError: (errors) =>
                    setErrors(
                        Object.values(errors).flatMap((error) => error ?? []),
                    ),
            },
        );
    }

    return (
        <>
            <Head title="邮箱验证" />

            {errors.length > 0 ? (
                <Alert
                    type="error"
                    showIcon
                    title={errors.join('；')}
                    style={{ marginBottom: 16 }}
                />
            ) : (
                status === 'verification-link-sent' && (
                    <Alert
                        type="success"
                        showIcon
                        title="新的验证链接已发送到您注册时填写的邮箱。"
                        style={{ marginBottom: 16 }}
                    />
                )
            )}

            <Form
                layout="vertical"
                size="large"
                onFinish={submit}
                disabled={processing}
            >
                <Flex vertical align="center" gap={14}>
                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                    >
                        重新发送验证邮件
                    </Button>

                    <TextLink href={logout()}>退出登录</TextLink>
                </Flex>
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: '邮箱验证',
    description: '我们刚刚向您发送了一封验证邮件，请点击邮件中的链接完成验证。',
};
