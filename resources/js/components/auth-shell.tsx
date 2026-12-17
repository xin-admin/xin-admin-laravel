import { HomeOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Link } from '@inertiajs/react';
import { Button, Card, Flex, Tag, theme, Tooltip, Typography } from 'antd';
import type { ReactNode } from 'react';
import SiteLogo from '@/components/site-logo';
import { useAppearance } from '@/hooks/use-appearance';
import { useSiteConfig } from '@/hooks/use-site-config';
import { home } from '@/routes';

export interface AuthShellProps {
    title?: string;
    description?: string;
    badge?: string;
    badgeIcon?: ReactNode;
    footerSubtitle?: string;
    children: ReactNode;
}

export default function AuthShell({
    title = '',
    description = '',
    badge,
    badgeIcon,
    footerSubtitle,
    children,
}: AuthShellProps) {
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
                padding: '20px 16px',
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
                style={{ flex: 1, padding: '20px 0' }}
            >
                <Card
                    variant="outlined"
                    style={{
                        width: '100%',
                        maxWidth: 420,
                        borderRadius: token.borderRadiusLG,
                        boxShadow: token.boxShadowSecondary,
                    }}
                    styles={{
                        body: { padding: '32px 28px 28px' },
                    }}
                >
                    <Flex
                        vertical
                        align="center"
                        gap={12}
                        style={{ marginBottom: 24, textAlign: 'center' }}
                    >
                        <Link
                            href={home()}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 10,
                                textDecoration: 'none',
                                color: token.colorText,
                            }}
                        >
                            <SiteLogo size={34} style={{ borderRadius: 8 }} />
                            <Typography.Title
                                level={4}
                                style={{
                                    margin: 0,
                                    letterSpacing: '-0.02em',
                                    color: token.colorText,
                                }}
                            >
                                {siteConfig.title}
                            </Typography.Title>
                            {badge && (
                                <Tag
                                    color="blue"
                                    icon={badgeIcon}
                                    style={{ marginInlineEnd: 0 }}
                                >
                                    {badge}
                                </Tag>
                            )}
                        </Link>

                        {(title || description) && (
                            <Flex vertical gap={4}>
                                {title && (
                                    <Typography.Title
                                        level={4}
                                        style={{ margin: 0, fontSize: 18 }}
                                    >
                                        {title}
                                    </Typography.Title>
                                )}
                                {description && (
                                    <Typography.Text
                                        type="secondary"
                                        style={{ fontSize: 13 }}
                                    >
                                        {description}
                                    </Typography.Text>
                                )}
                            </Flex>
                        )}
                    </Flex>

                    {children}
                </Card>
            </Flex>

            <Typography.Text
                type="secondary"
                style={{ textAlign: 'center', fontSize: 12 }}
            >
                © {new Date().getFullYear()} {siteConfig.title}
                {(footerSubtitle ?? siteConfig.subtitle)
                    ? ` · ${footerSubtitle ?? siteConfig.subtitle}`
                    : ''}
            </Typography.Text>
        </main>
    );
}
