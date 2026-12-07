import {
    EyeInvisibleOutlined,
    EyeOutlined,
    LockOutlined,
    ReloadOutlined,
} from '@ant-design/icons';
import { Form } from '@inertiajs/react';
import { Button, Card, Flex, Skeleton, Typography, theme } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import { regenerateRecoveryCodes } from '@/routes/two-factor';

type Props = {
    recoveryCodesList: string[];
    fetchRecoveryCodes: () => Promise<void>;
    errors: string[];
};

export default function TwoFactorRecoveryCodes({
    recoveryCodesList,
    fetchRecoveryCodes,
    errors,
}: Props) {
    const { token } = theme.useToken();
    const [codesAreVisible, setCodesAreVisible] = useState<boolean>(false);
    const codesSectionRef = useRef<HTMLDivElement | null>(null);
    const canRegenerateCodes = recoveryCodesList.length > 0 && codesAreVisible;

    const toggleCodesVisibility = useCallback(async () => {
        if (!codesAreVisible && !recoveryCodesList.length) {
            await fetchRecoveryCodes();
        }

        setCodesAreVisible(!codesAreVisible);

        if (!codesAreVisible) {
            setTimeout(() => {
                codesSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                });
            });
        }
    }, [codesAreVisible, recoveryCodesList.length, fetchRecoveryCodes]);

    useEffect(() => {
        if (!recoveryCodesList.length) {
            void fetchRecoveryCodes();
        }
    }, [recoveryCodesList.length, fetchRecoveryCodes]);

    const recoveryCodeIcon = codesAreVisible ? (
        <EyeInvisibleOutlined />
    ) : (
        <EyeOutlined />
    );

    return (
        <Card style={{ width: '100%' }}>
            <Flex vertical gap="middle">
                <Flex vertical gap={4}>
                    <Typography.Title level={5} style={{ margin: 0 }}>
                        <Flex align="center" gap={8}>
                            <LockOutlined aria-hidden="true" />
                            两步验证恢复码
                        </Flex>
                    </Typography.Title>
                    <Typography.Text type="secondary">
                        丢失两步验证设备时，可使用恢复码重新访问账户。请将它们保存在安全的密码管理器中。
                    </Typography.Text>
                </Flex>

                <Flex gap="small" wrap>
                    <Button
                        icon={recoveryCodeIcon}
                        onClick={toggleCodesVisibility}
                        aria-expanded={codesAreVisible}
                        aria-controls="recovery-codes-section"
                    >
                        {codesAreVisible ? '隐藏' : '查看'}恢复码
                    </Button>

                    {canRegenerateCodes && (
                        <Form
                            {...regenerateRecoveryCodes.form()}
                            options={{ preserveScroll: true }}
                            onSuccess={fetchRecoveryCodes}
                        >
                            {({ processing }) => (
                                <Button
                                    htmlType="submit"
                                    loading={processing}
                                    icon={<ReloadOutlined />}
                                    aria-describedby="regenerate-warning"
                                >
                                    重新生成
                                </Button>
                            )}
                        </Form>
                    )}
                </Flex>

                <div
                    id="recovery-codes-section"
                    className={`relative overflow-hidden transition-all duration-300 ${codesAreVisible ? 'h-auto opacity-100' : 'h-0 opacity-0'}`}
                    aria-hidden={!codesAreVisible}
                >
                    <Flex vertical gap="middle" style={{ paddingTop: 4 }}>
                        {errors?.length ? (
                            <AlertError errors={errors} />
                        ) : (
                            <>
                                <div
                                    ref={codesSectionRef}
                                    className="grid gap-1 p-4 font-mono text-sm"
                                    style={{
                                        borderRadius: token.borderRadiusLG,
                                        backgroundColor:
                                            token.colorFillQuaternary,
                                    }}
                                    role="list"
                                    aria-label="恢复码"
                                >
                                    {recoveryCodesList.length ? (
                                        recoveryCodesList.map((code, index) => (
                                            <div
                                                key={index}
                                                role="listitem"
                                                className="select-text"
                                            >
                                                {code}
                                            </div>
                                        ))
                                    ) : (
                                        <Skeleton
                                            active
                                            title={false}
                                            paragraph={{ rows: 8 }}
                                            aria-label="正在加载恢复码"
                                        />
                                    )}
                                </div>

                                <Typography.Text
                                    type="secondary"
                                    style={{ fontSize: 12 }}
                                >
                                    <span id="regenerate-warning">
                                        每个恢复码只能使用一次，使用后会自动失效。如需更多恢复码，请点击上方
                                        <Typography.Text strong>
                                            重新生成
                                        </Typography.Text>
                                        。
                                    </span>
                                </Typography.Text>
                            </>
                        )}
                    </Flex>
                </div>
            </Flex>
        </Card>
    );
}
