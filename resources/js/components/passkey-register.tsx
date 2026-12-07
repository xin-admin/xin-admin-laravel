import { PlusOutlined } from '@ant-design/icons';
import { usePasskeyRegister } from '@laravel/passkeys/react';
import { Button, Card, Flex, Input, Typography } from 'antd';
import { useState } from 'react';
import InputError from '@/components/input-error';

type Props = {
    onSuccess: () => void;
};

export default function PasskeyRegistration({ onSuccess }: Props) {
    const [name, setName] = useState(() => {
        const ua = navigator.userAgent;

        const browser = [
            { pattern: /Edg|Edge/, name: 'Edge' },
            { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
            { pattern: /Firefox|FxiOS/, name: 'Firefox' },
            { pattern: /Chrome|CriOS/, name: 'Chrome' },
            { pattern: /Safari/, name: 'Safari' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        const os = [
            { pattern: /iPhone/, name: 'iPhone' },
            { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
            { pattern: /Android/, name: 'Android' },
            { pattern: /Mac/, name: 'Mac' },
            { pattern: /Windows/, name: 'Windows' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        return [browser, os].filter(Boolean).join(' on ') || '';
    });

    const [showForm, setShowForm] = useState(false);
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setName('');
            setShowForm(false);
            onSuccess();
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            return;
        }

        await register(name);
    };

    const handleCancel = () => {
        setShowForm(false);
        setName('');
    };

    if (!isSupported) {
        return (
            <Typography.Text type="secondary">
                当前浏览器不支持通行密钥。
            </Typography.Text>
        );
    }

    if (!showForm) {
        return (
            <Button icon={<PlusOutlined />} onClick={() => setShowForm(true)}>
                添加通行密钥
            </Button>
        );
    }

    return (
        <Card size="small">
            <form onSubmit={handleSubmit}>
                <Flex vertical gap="middle">
                    <Flex vertical gap={8}>
                        <Typography.Text strong>通行密钥名称</Typography.Text>
                        <Input
                            id="passkey-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="例如：MacBook Pro、iPhone"
                            autoFocus
                        />
                        <Typography.Text
                            type="secondary"
                            style={{ fontSize: 12 }}
                        >
                            起一个名字，方便日后识别这个通行密钥。
                        </Typography.Text>
                    </Flex>

                    {error && <InputError message={error} />}

                    <Flex gap="small">
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={isLoading}
                            disabled={!name.trim()}
                        >
                            注册通行密钥
                        </Button>
                        <Button htmlType="button" onClick={handleCancel}>
                            取消
                        </Button>
                    </Flex>
                </Flex>
            </form>
        </Card>
    );
}
