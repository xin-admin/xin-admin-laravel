import { KeyOutlined } from '@ant-design/icons';
import type { UrlMethodPair } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import { Button, Divider } from 'antd';
import InputError from '@/components/input-error';

type Props = {
    routes?: {
        options: UrlMethodPair;
        submit: UrlMethodPair;
    };
    label?: string;
    loadingLabel?: string;
    separator?: string;
};

export default function PasskeyVerify({
    routes,
    label,
    loadingLabel,
    separator,
}: Props = {}) {
    const { verify, isLoading, error, isSupported } = usePasskeyVerify({
        ...(routes && {
            routes: {
                options: routes.options.url,
                submit: routes.submit.url,
            },
        }),
        onSuccess: (response) => {
            router.visit(response.redirect ?? '/dashboard');
        },
    });

    if (!isSupported) {
        return null;
    }

    return (
        <>
            <Button
                block
                size="large"
                icon={<KeyOutlined />}
                loading={isLoading}
                onClick={verify}
            >
                {isLoading
                    ? (loadingLabel ?? '验证中...')
                    : (label ?? '使用通行密钥登录')}
            </Button>
            {error && (
                <InputError
                    message={error}
                    style={{
                        display: 'block',
                        textAlign: 'center',
                        marginTop: 8,
                    }}
                />
            )}

            <Divider plain style={{ fontSize: 12 }}>
                {separator ?? '或使用邮箱登录'}
            </Divider>
        </>
    );
}
