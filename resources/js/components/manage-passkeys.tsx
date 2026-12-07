import { KeyOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { Card, Empty, Flex } from 'antd';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import Heading from '@/components/heading';
import PasskeyItem from '@/components/passkey-item';
import PasskeyRegistration from '@/components/passkey-register';
import type { Passkey } from '@/types/auth';

export type Props = {
    canManagePasskeys?: boolean;
    passkeys?: Passkey[];
};

export default function ManagePasskeys(props: Props) {
    const passkeys = props.passkeys ?? [];

    const handleDelete = (id: number, onError: () => void) => {
        router.delete(destroy.url(id), {
            preserveScroll: true,
            onError,
        });
    };

    const handleRegisterSuccess = () => {
        router.reload();
    };

    if (!(props.canManagePasskeys ?? false)) {
        return null;
    }

    return (
        <Flex vertical gap="large">
            <Heading
                variant="small"
                title="通行密钥"
                description="管理用于无密码登录的通行密钥"
            />

            <Card styles={{ body: { padding: 0 } }}>
                {passkeys.length > 0 ? (
                    passkeys.map((passkey) => (
                        <PasskeyItem
                            key={passkey.id}
                            passkey={passkey}
                            onDelete={handleDelete}
                        />
                    ))
                ) : (
                    <Empty
                        image={<KeyOutlined style={{ fontSize: 40 }} />}
                        description="暂无通行密钥，添加后即可无密码登录"
                        style={{ padding: 32 }}
                    />
                )}
            </Card>

            <PasskeyRegistration onSuccess={handleRegisterSuccess} />
        </Flex>
    );
}
