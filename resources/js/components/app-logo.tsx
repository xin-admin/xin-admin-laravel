import { Flex, Typography, theme } from 'antd';
import SiteLogo from '@/components/site-logo';
import { useSiteConfig } from '@/hooks/use-site-config';

export default function AppLogo({
    collapsed = false,
}: {
    collapsed?: boolean;
}) {
    const siteConfig = useSiteConfig();
    const { token } = theme.useToken();

    return (
        <Flex align="center" gap={8} style={{ minWidth: 0 }}>
            <SiteLogo size={32} style={{ borderRadius: token.borderRadius }} />
            {!collapsed && (
                <Typography.Text
                    strong
                    ellipsis
                    style={{ fontSize: 14, lineHeight: 1.25 }}
                >
                    {siteConfig.title}
                </Typography.Text>
            )}
        </Flex>
    );
}
