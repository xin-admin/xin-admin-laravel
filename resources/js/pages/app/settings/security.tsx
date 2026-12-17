import { Form, Head } from '@inertiajs/react';
import type { InputRef } from 'antd';
import { Button, Divider, Flex, Form as AntdForm } from 'antd';
import { useRef } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import Heading from '@/components/heading';
import PasswordInput from '@/components/password-input';
import { edit } from '@/routes/security';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';

// oxfmt-ignore
type Props = {
  passwordRules: string;
} & ManagePasskeysProps &
  ManageTwoFactorProps;

export default function Security(props: Props) {
    const passwordInput = useRef<InputRef>(null);
    const currentPasswordInput = useRef<InputRef>(null);

    return (
        <>
            <Head title="安全设置" />

            <h1 className="sr-only">安全设置</h1>

            <Flex vertical gap={24}>
                <Flex vertical gap={16}>
                    <Heading
                        variant="small"
                        title="修改密码"
                        description="请使用足够长且随机的密码，保障账户安全"
                    />

                    <Form
                        {...SecurityController.update.form()}
                        options={{
                            preserveScroll: true,
                        }}
                        resetOnError={[
                            'password',
                            'password_confirmation',
                            'current_password',
                        ]}
                        resetOnSuccess
                        onError={(errors) => {
                            if (errors.password) {
                                passwordInput.current?.focus();
                            }

                            if (errors.current_password) {
                                currentPasswordInput.current?.focus();
                            }
                        }}
                    >
                        {({ errors, processing }) => (
                            <Flex vertical gap={16} style={{ maxWidth: 480 }}>
                                <AntdForm.Item
                                    layout="vertical"
                                    label="当前密码"
                                    htmlFor="current_password"
                                    required
                                    validateStatus={
                                        errors.current_password
                                            ? 'error'
                                            : undefined
                                    }
                                    help={errors.current_password}
                                    style={{ marginBottom: 0 }}
                                >
                                    <PasswordInput
                                        id="current_password"
                                        ref={currentPasswordInput}
                                        name="current_password"
                                        autoComplete="current-password"
                                        placeholder="当前密码"
                                    />
                                </AntdForm.Item>

                                <AntdForm.Item
                                    layout="vertical"
                                    label="新密码"
                                    htmlFor="password"
                                    required
                                    validateStatus={
                                        errors.password ? 'error' : undefined
                                    }
                                    help={errors.password}
                                    style={{ marginBottom: 0 }}
                                >
                                    <PasswordInput
                                        id="password"
                                        ref={passwordInput}
                                        name="password"
                                        autoComplete="new-password"
                                        placeholder="新密码"
                                        passwordrules={props.passwordRules}
                                    />
                                </AntdForm.Item>

                                <AntdForm.Item
                                    layout="vertical"
                                    label="确认密码"
                                    htmlFor="password_confirmation"
                                    required
                                    validateStatus={
                                        errors.password_confirmation
                                            ? 'error'
                                            : undefined
                                    }
                                    help={errors.password_confirmation}
                                    style={{ marginBottom: 0 }}
                                >
                                    <PasswordInput
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        autoComplete="new-password"
                                        placeholder="再次输入新密码"
                                        passwordrules={props.passwordRules}
                                    />
                                </AntdForm.Item>

                                <div>
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        loading={processing}
                                        data-test="update-password-button"
                                    >
                                        保存
                                    </Button>
                                </div>
                            </Flex>
                        )}
                    </Form>
                </Flex>

                {props.canManageTwoFactor && <Divider style={{ margin: 0 }} />}

                <ManageTwoFactor
                    canManageTwoFactor={props.canManageTwoFactor}
                    requiresConfirmation={props.requiresConfirmation}
                    twoFactorEnabled={props.twoFactorEnabled}
                />

                {props.canManagePasskeys && <Divider style={{ margin: 0 }} />}

                <ManagePasskeys
                    canManagePasskeys={props.canManagePasskeys}
                    passkeys={props.passkeys}
                />
            </Flex>
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: '安全设置',
            href: edit(),
        },
    ],
};
