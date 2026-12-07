import { Form } from '@inertiajs/react';
import { Alert, Button, Flex, Modal, Typography } from 'antd';
import type { InputRef } from 'antd';
import { useRef, useState } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import PasswordInput from '@/components/password-input';

export default function DeleteUser() {
    const passwordInput = useRef<InputRef>(null);
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Flex vertical gap="large">
            <Heading
                variant="small"
                title="删除账户"
                description="删除您的账户及其所有资源"
            />

            <Alert
                type="error"
                showIcon
                message="警告"
                description="此操作无法撤销，请谨慎操作。"
            />

            <div>
                <Button
                    danger
                    data-test="delete-user-button"
                    onClick={() => setIsOpen(true)}
                >
                    删除账户
                </Button>
            </div>

            <Modal
                open={isOpen}
                title="确定要删除您的账户吗？"
                onCancel={() => setIsOpen(false)}
                footer={null}
                destroyOnHidden
            >
                <Typography.Paragraph type="secondary">
                    账户一旦删除，其所有资源和数据将被永久删除。请输入密码以确认删除。
                </Typography.Paragraph>

                <Form
                    {...ProfileController.destroy.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    onError={() => passwordInput.current?.focus()}
                    onSuccess={() => setIsOpen(false)}
                    resetOnSuccess
                >
                    {({ resetAndClearErrors, processing, errors }) => (
                        <Flex vertical gap="middle">
                            <div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    ref={passwordInput}
                                    placeholder="密码"
                                    autoComplete="current-password"
                                    status={
                                        errors.password ? 'error' : undefined
                                    }
                                />
                                {errors.password && (
                                    <Typography.Text
                                        type="danger"
                                        style={{
                                            display: 'block',
                                            marginTop: 4,
                                        }}
                                    >
                                        {errors.password}
                                    </Typography.Text>
                                )}
                            </div>

                            <Flex justify="flex-end" gap="small">
                                <Button
                                    onClick={() => {
                                        resetAndClearErrors();
                                        setIsOpen(false);
                                    }}
                                >
                                    取消
                                </Button>
                                <Button
                                    danger
                                    type="primary"
                                    htmlType="submit"
                                    loading={processing}
                                    data-test="confirm-delete-user-button"
                                >
                                    删除账户
                                </Button>
                            </Flex>
                        </Flex>
                    )}
                </Form>
            </Modal>
        </Flex>
    );
}
