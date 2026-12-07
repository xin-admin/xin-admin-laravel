import { usePage } from '@inertiajs/react';
import { Flex, Typography, theme } from 'antd';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo({
    collapsed = false,
}: {
    collapsed?: boolean;
}) {
    const { name } = usePage().props;
    const { token } = theme.useToken();

    return (
        <Flex align="center" gap={8} style={{ minWidth: 0 }}>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 32,
                    height: 32,
                    flexShrink: 0,
                    borderRadius: token.borderRadius,
                    backgroundColor: token.colorPrimary,
                    color: token.colorTextLightSolid,
                }}
            >
                <AppLogoIcon className="size-5 fill-current" />
            </div>
            {!collapsed && (
                <Typography.Text
                    strong
                    ellipsis
                    style={{ fontSize: 14, lineHeight: 1.25 }}
                >
                    {name}
                </Typography.Text>
            )}
        </Flex>
    );
}
