import { SafetyOutlined } from '@ant-design/icons';
import { Form } from '@inertiajs/react';
import { Button, Flex, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import Heading from '@/components/heading';
import TwoFactorRecoveryCodes from '@/components/two-factor-recovery-codes';
import TwoFactorSetupModal from '@/components/two-factor-setup-modal';
import { useTwoFactorAuth } from '@/hooks/use-two-factor-auth';
import { disable, enable } from '@/routes/two-factor';

export type Props = {
    canManageTwoFactor?: boolean;
    requiresConfirmation?: boolean;
    twoFactorEnabled?: boolean;
};

export default function ManageTwoFactor(props: Props) {
    const requiresConfirmation = props.requiresConfirmation ?? false;
    const twoFactorEnabled = props.twoFactorEnabled ?? false;

    const {
        qrCodeSvg,
        hasSetupData,
        manualSetupKey,
        clearSetupData,
        clearTwoFactorAuthData,
        fetchSetupData,
        recoveryCodesList,
        fetchRecoveryCodes,
        errors,
    } = useTwoFactorAuth();
    const [showSetupModal, setShowSetupModal] = useState<boolean>(false);
    const prevTwoFactorEnabled = useRef(twoFactorEnabled);

    useEffect(() => {
        if (prevTwoFactorEnabled.current && !twoFactorEnabled) {
            clearTwoFactorAuthData();
        }

        prevTwoFactorEnabled.current = twoFactorEnabled;
    }, [twoFactorEnabled, clearTwoFactorAuthData]);

    if (!(props.canManageTwoFactor ?? false)) {
        return null;
    }

    return (
        <Flex vertical gap="large">
            <Heading
                variant="small"
                title="两步验证"
                description="管理您的两步验证设置"
            />
            {twoFactorEnabled ? (
                <Flex vertical align="flex-start" gap="middle">
                    <Typography.Paragraph
                        type="secondary"
                        style={{ margin: 0 }}
                    >
                        登录时系统会要求您输入一个动态验证码，您可以从手机上的
                        TOTP 验证器应用中获取。
                    </Typography.Paragraph>

                    <Form {...disable.form()}>
                        {({ processing }) => (
                            <Button
                                danger
                                htmlType="submit"
                                loading={processing}
                            >
                                关闭两步验证
                            </Button>
                        )}
                    </Form>

                    <TwoFactorRecoveryCodes
                        recoveryCodesList={recoveryCodesList}
                        fetchRecoveryCodes={fetchRecoveryCodes}
                        errors={errors}
                    />
                </Flex>
            ) : (
                <Flex vertical align="flex-start" gap="middle">
                    <Typography.Paragraph
                        type="secondary"
                        style={{ margin: 0 }}
                    >
                        启用两步验证后，登录时系统会要求您输入一个动态验证码。
                        您可以从手机上的 TOTP 验证器应用中获取该验证码。
                    </Typography.Paragraph>

                    <div>
                        {hasSetupData ? (
                            <Button
                                icon={<SafetyOutlined />}
                                onClick={() => setShowSetupModal(true)}
                            >
                                继续设置
                            </Button>
                        ) : (
                            <Form
                                {...enable.form()}
                                onSuccess={() => setShowSetupModal(true)}
                            >
                                {({ processing }) => (
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        loading={processing}
                                    >
                                        启用两步验证
                                    </Button>
                                )}
                            </Form>
                        )}
                    </div>
                </Flex>
            )}

            <TwoFactorSetupModal
                isOpen={showSetupModal}
                onClose={() => setShowSetupModal(false)}
                requiresConfirmation={requiresConfirmation}
                twoFactorEnabled={twoFactorEnabled}
                qrCodeSvg={qrCodeSvg}
                manualSetupKey={manualSetupKey}
                clearSetupData={clearSetupData}
                fetchSetupData={fetchSetupData}
                errors={errors}
            />
        </Flex>
    );
}
