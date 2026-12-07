import { Avatar, Flex, Typography, theme } from 'antd';
import { useInitials } from '@/hooks/use-initials';
import type { User } from '@/types';

export function UserInfo({
    user,
    showEmail = false,
    compact = false,
}: {
    user: User;
    showEmail?: boolean;
    compact?: boolean;
}) {
    const getInitials = useInitials();
    const { token } = theme.useToken();

    return (
        <Flex
            align="center"
            gap={8}
            style={{ minWidth: 0, flex: compact ? undefined : 1 }}
        >
            <Avatar
                size={32}
                src={user.avatar || undefined}
                alt={user.name}
                style={{
                    flexShrink: 0,
                    backgroundColor: token.colorFillSecondary,
                    color: token.colorText,
                }}
            >
                {getInitials(user.name)}
            </Avatar>
            {!compact && (
                <Flex
                    vertical
                    style={{ minWidth: 0, flex: 1, lineHeight: 1.25 }}
                >
                    <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
                        {user.name}
                    </Typography.Text>
                    {showEmail && (
                        <Typography.Text
                            type="secondary"
                            ellipsis
                            style={{ fontSize: 12 }}
                        >
                            {user.email}
                        </Typography.Text>
                    )}
                </Flex>
            )}
        </Flex>
    );
}
