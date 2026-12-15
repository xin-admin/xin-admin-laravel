import {
    HomeOutlined,
    MoonOutlined,
    SafetyCertificateOutlined,
    SunOutlined,
} from '@ant-design/icons';
import { Link } from '@inertiajs/react';
import { Button, Card, Flex, Tag, Tooltip, Typography, theme } from 'antd';
import type { ReactNode } from 'react';
import SiteLogo from '@/components/site-logo';
import { useAppearance } from '@/hooks/use-appearance';
import { useSiteConfig } from '@/hooks/use-site-config';
import { home } from '@/routes';

type AdminAuthLayoutProps = {
    title?: string;
    description?: string;
    children: ReactNode;
};

export default function AdminAuthLayout({
    title = '管理员登录',
    description = '',
    children,
}: AdminAuthLayoutProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const siteConfig = useSiteConfig();
    const { token } = theme.useToken();
    const isDark = resolvedAppearance === 'dark';

    return (
        <main
            style={{
                minHeight: '100dvh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
                padding: '24px 16px',
                backgroundColor: token.colorBgLayout,
                backgroundImage: isDark
                    ? `radial-gradient(circle at 50% 0%, ${token.colorPrimaryBg} 0%, transparent 55%)`
                    : `radial-gradient(circle at 50% 0%, ${token.colorPrimaryBg} 0%, transparent 60%)`,
            }}
        >
            <Flex
                align="center"
                justify="space-between"
                style={{ width: '100%', maxWidth: 1120, margin: '0 auto' }}
            >
                <Link href={home()} style={{ textDecoration: 'none' }}>
                    <Button type="text" icon={<HomeOutlined />}>
                        返回首页
                    </Button>
                </Link>

                <Tooltip title={isDark ? '切换到浅色模式' : '切换到深色模式'}>
                    <Button
                        type="text"
                        icon={isDark ? <SunOutlined /> : <MoonOutlined />}
                        onClick={() =>
                            updateAppearance(isDark ? 'light' : 'dark')
                        }
                        aria-label="切换主题"
                    />
                </Tooltip>
            </Flex>

            <Flex
                vertical
                align="center"
                justify="center"
                style={{ flex: 1, padding: '24px 0' }}
            >
                <Card
                    style={{
                        width: '100%',
                        maxWidth: 420,
                        borderRadius: token.borderRadiusLG * 1.5,
                        boxShadow: token.boxShadowSecondary,
                    }}
                    styles={{
                        body: { padding: '36px 32px 32px' },
                    }}
                >
                    <Flex
                        vertical
                        align="center"
                        gap={12}
                        style={{ marginBottom: 28, textAlign: 'center' }}
                    >
                        <Flex align="center" gap={10}>
                            <SiteLogo size={36} style={{ borderRadius: 8 }} />
                            <Typography.Title
                                level={4}
                                style={{ margin: 0, letterSpacing: '-0.02em' }}
                            >
                                {siteConfig.title}
                            </Typography.Title>
                            <Tag
                                color="blue"
                                icon={<SafetyCertificateOutlined />}
                                style={{ marginInlineEnd: 0 }}
                            >
                                管理后台
                            </Tag>
                        </Flex>

                        <Flex vertical gap={4}>
                            <Typography.Title level={4} style={{ margin: 0 }}>
                                {title}
                            </Typography.Title>
                            {description && (
                                <Typography.Text type="secondary">
                                    {description}
                                </Typography.Text>
                            )}
                        </Flex>
                    </Flex>

                    {children}
                </Card>
            </Flex>

            <Typography.Text
                type="secondary"
                style={{ textAlign: 'center', fontSize: 12 }}
            >
                © {new Date().getFullYear()} {siteConfig.title} ·{' '}
                {siteConfig.subtitle || '后台管理系统'}
            </Typography.Text>
        </main>
    );
}
