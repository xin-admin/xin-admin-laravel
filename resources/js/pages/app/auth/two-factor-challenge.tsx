import { Head, router, setLayoutProps } from '@inertiajs/react';
import { Button, Flex, Form, Input, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { store } from '@/routes/two-factor/login';

type ChallengeValues = {
    code?: string;
    recovery_code?: string;
};

export default function TwoFactorChallenge() {
    const [form] = Form.useForm<ChallengeValues>();
    const [processing, setProcessing] = useState(false);
    const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);

    const authConfigContent = useMemo<{
        title: string;
        description: string;
        toggleText: string;
    }>(() => {
        if (showRecoveryInput) {
            return {
                title: '恢复码',
                description: '请输入您的一个紧急恢复码以确认账户访问权限。',
                toggleText: '改用验证码登录',
            };
        }

        return {
            title: '两步验证',
            description: '请输入验证器应用生成的动态验证码。',
            toggleText: '改用恢复码登录',
        };
    }, [showRecoveryInput]);

    setLayoutProps({
        title: authConfigContent.title,
        description: authConfigContent.description,
    });

    function submit({ code, recovery_code }: ChallengeValues) {
        if (processing) {
            return;
        }

        const name = showRecoveryInput ? 'recovery_code' : 'code';
        const values = showRecoveryInput
            ? { recovery_code: recovery_code?.trim() }
            : { code };

        router.post(store(), values, {
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => form.resetFields(),
            onError: (errors) => {
                const error = errors[name];
                form.resetFields();
                form.setFields([
                    {
                        name,
                        errors:
                            typeof error === 'string' ? [error] : (error ?? []),
                    },
                ]);
            },
        });
    }

    function toggleRecoveryMode() {
        form.resetFields();
        setShowRecoveryInput((current) => !current);
    }

    return (
        <>
            <Head title="两步验证" />

            <Form
                form={form}
                layout="vertical"
                size="large"
                validateTrigger={['onChange', 'onBlur']}
                onFinish={submit}
                disabled={processing}
                requiredMark={false}
            >
                {showRecoveryInput ? (
                    <Form.Item
                        key="recovery"
                        label="恢复码"
                        name="recovery_code"
                        preserve={false}
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: '请输入恢复码',
                            },
                        ]}
                    >
                        <Input
                            autoComplete="off"
                            placeholder="请输入恢复码"
                            autoFocus
                        />
                    </Form.Item>
                ) : (
                    <Form.Item
                        key="otp"
                        label="动态验证码"
                        name="code"
                        preserve={false}
                        trigger="onInput"
                        validateTrigger="onInput"
                        getValueFromEvent={(cells: string[]) => cells.join('')}
                        // OTP manages its own cells so deleting one digit does not shift the others.
                        getValueProps={() => ({})}
                        validateFirst
                        rules={[
                            { required: true, message: '请输入动态验证码' },
                            {
                                pattern: new RegExp(`^\\d{${OTP_MAX_LENGTH}}$`),
                                message: `请输入 ${OTP_MAX_LENGTH} 位数字验证码`,
                            },
                        ]}
                    >
                        <Input.OTP
                            aria-label="动态验证码"
                            length={OTP_MAX_LENGTH}
                            autoComplete="one-time-code"
                            inputMode="numeric"
                            disabled={processing}
                            formatter={(value) => value.replace(/[^\d ]/g, '')}
                            autoFocus
                        />
                    </Form.Item>
                )}

                <Flex vertical gap={14}>
                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        loading={processing}
                    >
                        继续
                    </Button>
                    <div className="text-center">
                        <Typography.Text
                            type="secondary"
                            style={{ fontSize: 13 }}
                        >
                            或者
                            <Button
                                type="link"
                                size="small"
                                onClick={toggleRecoveryMode}
                            >
                                {authConfigContent.toggleText}
                            </Button>
                        </Typography.Text>
                    </div>
                </Flex>
            </Form>
        </>
    );
}
