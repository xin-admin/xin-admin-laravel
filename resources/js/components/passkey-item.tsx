import { DeleteOutlined, KeyOutlined } from '@ant-design/icons';
import { Button, Flex, Popconfirm, Tag, Typography, theme } from 'antd';
import { useState } from 'react';
import type { Passkey } from '@/types/auth';

type Props = {
    passkey: Passkey;
    onDelete: (id: number, onError: () => void) => void;
};

export default function PasskeyItem({ passkey, onDelete }: Props) {
    const [isDeleting, setIsDeleting] = useState(false);
    const { token } = theme.useToken();

    const handleDelete = () => {
        setIsDeleting(true);
        onDelete(passkey.id, () => setIsDeleting(false));
    };

    return (
        <Flex
            align="center"
            justify="space-between"
            gap="middle"
            style={{
                padding: token.padding,
                borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
        >
            <Flex align="center" gap="middle">
                <Flex
                    align="center"
                    justify="center"
                    style={{
                        width: 40,
                        height: 40,
                        flexShrink: 0,
                        borderRadius: token.borderRadiusLG,
                        background: token.colorFillSecondary,
                        color: token.colorTextSecondary,
                    }}
                >
                    <KeyOutlined style={{ fontSize: 20 }} />
                </Flex>
                <Flex vertical gap={4}>
                    <Flex align="center" gap={8}>
                        <Typography.Text strong>{passkey.name}</Typography.Text>
                        {passkey.authenticator && (
                            <Tag>{passkey.authenticator}</Tag>
                        )}
                    </Flex>
                    <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                        添加于 {passkey.created_at_diff}
                        {passkey.last_used_at_diff && (
                            <> · 上次使用 {passkey.last_used_at_diff}</>
                        )}
                    </Typography.Text>
                </Flex>
            </Flex>

            <Popconfirm
                title="移除通行密钥"
                description={`确定要移除「${passkey.name}」吗？移除后将无法再使用它登录。`}
                okText="移除"
                cancelText="取消"
                okButtonProps={{ danger: true, loading: isDeleting }}
                onConfirm={handleDelete}
            >
                <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label="移除"
                />
            </Popconfirm>
        </Flex>
    );
}
