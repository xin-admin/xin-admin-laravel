import { CheckOutlined, CopyOutlined, ScanOutlined } from '@ant-design/icons';
import { Form } from '@inertiajs/react';
import {
    Button,
    Divider,
    Flex,
    Input,
    Modal,
    Space,
    Spin,
    Typography,
    theme,
} from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import { useAppearance } from '@/hooks/use-appearance';
import { useClipboard } from '@/hooks/use-clipboard';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { confirm } from '@/routes/two-factor';

function GridScanIcon() {
    const { token } = theme.useToken();

    return (
        <div
            className="mb-3 rounded-full p-0.5 shadow-sm"
            style={{
                border: `1px solid ${token.colorBorderSecondary}`,
                backgroundColor: token.colorBgContainer,
            }}
        >
            <div
                className="relative flex items-center justify-center overflow-hidden rounded-full p-2.5"
                style={{
                    border: `1px solid ${token.colorBorderSecondary}`,
                    backgroundColor: token.colorFillQuaternary,
                }}
            >
                <ScanOutlined
                    style={{ fontSize: 22, color: token.colorText }}
                />
            </div>
        </div>
    );
}

function TwoFactorSetupStep({
    qrCodeSvg,
    manualSetupKey,
    buttonText,
    onNextStep,
    errors,
}: {
    qrCodeSvg: string | null;
    manualSetupKey: string | null;
    buttonText: string;
    onNextStep: () => void;
    errors: string[];
}) {
    const { resolvedAppearance } = useAppearance();
    const { token } = theme.useToken();
    const [copiedText, copy] = useClipboard();
    const copyIcon =
        copiedText === manualSetupKey ? <CheckOutlined /> : <CopyOutlined />;

    if (errors?.length) {
        return <AlertError errors={errors} />;
    }

    return (
        <Flex vertical gap="middle" style={{ width: '100%' }}>
            <Flex justify="center">
                <div
                    className="aspect-square w-64"
                    style={{
                        borderRadius: token.borderRadiusLG,
                        border: `1px solid ${token.colorBorderSecondary}`,
                    }}
                >
                    <div className="flex h-full w-full items-center justify-center p-5">
                        {qrCodeSvg ? (
                            <div
                                className="aspect-square w-full rounded-lg bg-white p-2 [&_svg]:size-full"
                                dangerouslySetInnerHTML={{
                                    __html: qrCodeSvg,
                                }}
                                style={{
                                    filter:
                                        resolvedAppearance === 'dark'
                                            ? 'invert(1) brightness(1.5)'
                                            : undefined,
                                }}
                            />
                        ) : (
                            <Spin />
                        )}
                    </div>
                </div>
            </Flex>

            <Button type="primary" block onClick={onNextStep}>
                {buttonText}
            </Button>

            <Divider plain style={{ fontSize: 12, margin: 0 }}>
                或手动输入密钥
            </Divider>

            {!manualSetupKey ? (
                <Flex
                    align="center"
                    justify="center"
                    style={{
                        padding: 12,
                        borderRadius: token.borderRadiusLG,
                        border: `1px solid ${token.colorBorderSecondary}`,
                        backgroundColor: token.colorFillQuaternary,
                    }}
                >
                    <Spin />
                </Flex>
            ) : (
                <Space.Compact style={{ width: '100%' }}>
                    <Input readOnly value={manualSetupKey} />
                    <Button
                        icon={copyIcon}
                        onClick={() => copy(manualSetupKey)}
                        aria-label="复制密钥"
                    />
                </Space.Compact>
            )}
        </Flex>
    );
}

function TwoFactorVerificationStep({
    onClose,
    onBack,
}: {
    onClose: () => void;
    onBack: () => void;
}) {
    const [code, setCode] = useState<string>('');

    return (
        <Form
            {...confirm.form()}
            onSuccess={() => onClose()}
            resetOnError
            resetOnSuccess
        >
            {({
                processing,
                errors,
            }: {
                processing: boolean;
                errors?: { confirmTwoFactorAuthentication?: { code?: string } };
            }) => (
                <Flex vertical gap="middle" style={{ width: '100%' }}>
                    <Flex vertical align="center" gap={12}>
                        <Input.OTP
                            length={OTP_MAX_LENGTH}
                            value={code}
                            onChange={setCode}
                            disabled={processing}
                            formatter={(str) => str.replace(/\D/g, '')}
                            autoFocus
                        />
                        <input type="hidden" name="code" value={code} />
                        <InputError
                            message={
                                errors?.confirmTwoFactorAuthentication?.code
                            }
                        />
                    </Flex>

                    <Flex gap="middle">
                        <Button
                            block
                            htmlType="button"
                            onClick={onBack}
                            disabled={processing}
                        >
                            返回
                        </Button>
                        <Button
                            block
                            type="primary"
                            htmlType="submit"
                            loading={processing}
                            disabled={code.length < OTP_MAX_LENGTH}
                        >
                            确认
                        </Button>
                    </Flex>
                </Flex>
            )}
        </Form>
    );
}

type Props = {
    isOpen: boolean;
    onClose: () => void;
    requiresConfirmation: boolean;
    twoFactorEnabled: boolean;
    qrCodeSvg: string | null;
    manualSetupKey: string | null;
    clearSetupData: () => void;
    fetchSetupData: () => Promise<void>;
    errors: string[];
};

export default function TwoFactorSetupModal({
    isOpen,
    onClose,
    requiresConfirmation,
    twoFactorEnabled,
    qrCodeSvg,
    manualSetupKey,
    clearSetupData,
    fetchSetupData,
    errors,
}: Props) {
    const [showVerificationStep, setShowVerificationStep] =
        useState<boolean>(false);

    const modalConfig = useMemo<{
        title: string;
        description: string;
        buttonText: string;
    }>(() => {
        if (twoFactorEnabled) {
            return {
                title: '两步验证已启用',
                description:
                    '两步验证现已启用。请扫描二维码或在验证器应用中输入密钥完成绑定。',
                buttonText: '关闭',
            };
        }

        if (showVerificationStep) {
            return {
                title: '验证动态验证码',
                description: '请输入验证器应用生成的 6 位验证码',
                buttonText: '继续',
            };
        }

        return {
            title: '启用两步验证',
            description:
                '请扫描二维码或在验证器应用中输入密钥，完成两步验证的启用',
            buttonText: '继续',
        };
    }, [twoFactorEnabled, showVerificationStep]);

    const resetModalState = useCallback(() => {
        if (twoFactorEnabled) {
            clearSetupData();
        }

        setShowVerificationStep(false);
    }, [clearSetupData, twoFactorEnabled]);

    const handleClose = useCallback(() => {
        resetModalState();
        onClose();
    }, [onClose, resetModalState]);

    const handleModalNextStep = useCallback(() => {
        if (requiresConfirmation) {
            setShowVerificationStep(true);

            return;
        }

        clearSetupData();
        handleClose();
    }, [requiresConfirmation, clearSetupData, handleClose]);

    const fetchSetupDataRef = useRef(fetchSetupData);

    useEffect(() => {
        fetchSetupDataRef.current = fetchSetupData;
    }, [fetchSetupData]);

    useEffect(() => {
        if (isOpen && !qrCodeSvg) {
            void fetchSetupDataRef.current();
        }
    }, [isOpen, qrCodeSvg]);

    return (
        <Modal
            open={isOpen}
            onCancel={handleClose}
            footer={null}
            width={480}
            centered
            destroyOnHidden
            title={
                <Flex justify="center" style={{ width: '100%' }}>
                    {modalConfig.title}
                </Flex>
            }
        >
            <Flex
                vertical
                align="center"
                gap="middle"
                style={{ paddingTop: 8 }}
            >
                <GridScanIcon />
                <Typography.Paragraph
                    type="secondary"
                    style={{ textAlign: 'center', margin: 0 }}
                >
                    {modalConfig.description}
                </Typography.Paragraph>

                {showVerificationStep ? (
                    <TwoFactorVerificationStep
                        onClose={handleClose}
                        onBack={() => setShowVerificationStep(false)}
                    />
                ) : (
                    <TwoFactorSetupStep
                        qrCodeSvg={qrCodeSvg}
                        manualSetupKey={manualSetupKey}
                        buttonText={modalConfig.buttonText}
                        onNextStep={handleModalNextStep}
                        errors={errors}
                    />
                )}
            </Flex>
        </Modal>
    );
}
