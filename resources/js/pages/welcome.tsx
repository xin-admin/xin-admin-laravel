import {
    ArrowRightOutlined,
    DashboardOutlined,
    LoginOutlined,
    MoonOutlined,
    NodeIndexOutlined,
    RocketOutlined,
    SafetyCertificateOutlined,
    SunOutlined,
} from '@ant-design/icons';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Button,
    Card,
    Col,
    Flex,
    Layout,
    Row,
    Space,
    Tag,
    theme,
    Tooltip,
    Typography,
} from 'antd';
import type { ComponentType, CSSProperties } from 'react';
import SiteLogo from '@/components/site-logo';
import { useAppearance } from '@/hooks/use-appearance';
import { useSiteConfig } from '@/hooks/use-site-config';
import { dashboard, home, login, register } from '@/routes';

type Feature = {
    icon: ComponentType<{ style?: CSSProperties }>;
    title: string;
    description: string;
};

const features: Feature[] = [
    {
        icon: SafetyCertificateOutlined,
        title: '安全认证',
        description: '内置登录注册、两步验证与 Passkeys 无密码登录，开箱即用。',
    },
    {
        icon: RocketOutlined,
        title: '现代技术栈',
        description:
            'Laravel + Inertia v3 + React 19，无需构建 API 即可拥有流畅的单页体验。',
    },
    {
        icon: NodeIndexOutlined,
        title: '类型安全路由',
        description:
            'Wayfinder 自动生成 TypeScript 路由函数，前后端路由始终保持一致。',
    },
    {
        icon: MoonOutlined,
        title: '深色模式',
        description: '跟随系统或手动切换外观，浅色与深色同样精致。',
    },
];

function WelcomeContent() {
    const { auth } = usePage().props;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const siteConfig = useSiteConfig();
    const { token } = theme.useToken();
    const isLoggedIn = Boolean(auth.user);
    const isDark = resolvedAppearance === 'dark';
    const siteDescription =
        siteConfig.describe && siteConfig.describe !== '没有描述'
            ? siteConfig.describe
            : '现代化后台管理脚手架，内置完整认证体系、深色模式与类型安全路由，让你专注于业务本身。';

    return (
        <Layout
            style={{
                minHeight: '100vh',
                backgroundColor: token.colorBgLayout,
                backgroundImage: isDark
                    ? `radial-gradient(circle at 50% 0%, ${token.colorPrimaryBg} 0%, transparent 48%)`
                    : `radial-gradient(circle at 50% 0%, ${token.colorPrimaryBg} 0%, transparent 52%)`,
            }}
        >
            <Layout.Header
                style={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 20,
                    height: 56,
                    lineHeight: 'normal',
                    padding: '0 20px',
                    backgroundColor: isDark
                        ? 'rgba(17, 17, 20, 0.82)'
                        : 'rgba(255, 255, 255, 0.86)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    borderBottom: `1px solid ${token.colorBorder}`,
                }}
            >
                <Flex
                    align="center"
                    justify="space-between"
                    gap={12}
                    style={{
                        height: '100%',
                        maxWidth: 1120,
                        margin: '0 auto',
                    }}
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
                        <SiteLogo size={30} style={{ borderRadius: 7 }} />
                        <span
                            className="text-[16px] font-semibold tracking-tight"
                            style={{ color: token.colorText }}
                        >
                            {siteConfig.title}
                        </span>
                    </Link>

                    <Space size={6}>
                        <Tooltip
                            title={isDark ? '切换到浅色模式' : '切换到深色模式'}
                        >
                            <Button
                                type="text"
                                icon={
                                    isDark ? <SunOutlined /> : <MoonOutlined />
                                }
                                onClick={() =>
                                    updateAppearance(isDark ? 'light' : 'dark')
                                }
                                aria-label="切换主题"
                            />
                        </Tooltip>
                        {isLoggedIn ? (
                            <Button
                                type="primary"
                                icon={<DashboardOutlined />}
                                onClick={() => router.visit(dashboard().url)}
                            >
                                控制台
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="text"
                                    onClick={() => router.visit(login().url)}
                                >
                                    登录
                                </Button>
                                <Button
                                    type="primary"
                                    onClick={() => router.visit(register().url)}
                                >
                                    注册
                                </Button>
                            </>
                        )}
                    </Space>
                </Flex>
            </Layout.Header>

            <Layout.Content>
                <Flex
                    vertical
                    align="center"
                    gap={20}
                    style={{
                        maxWidth: 740,
                        margin: '0 auto',
                        padding: '64px 20px 52px',
                        textAlign: 'center',
                    }}
                >
                    <Tag color="processing" style={{ margin: 0 }}>
                        {siteConfig.subtitle || 'Laravel · Inertia · React'}
                    </Tag>
                    <Typography.Title
                        style={{
                            margin: 0,
                            fontSize: 'clamp(30px, 5vw, 44px)',
                            lineHeight: 1.2,
                            letterSpacing: '-0.02em',
                        }}
                    >
                        欢迎使用 {siteConfig.title}
                    </Typography.Title>
                    <Typography.Paragraph
                        type="secondary"
                        style={{
                            margin: 0,
                            maxWidth: 560,
                            fontSize: 15,
                            lineHeight: 1.7,
                        }}
                    >
                        {siteDescription}
                    </Typography.Paragraph>
                    <Space size={12} wrap>
                        {isLoggedIn ? (
                            <Button
                                type="primary"
                                size="large"
                                icon={<DashboardOutlined />}
                                onClick={() => router.visit(dashboard().url)}
                            >
                                进入控制台
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="primary"
                                    size="large"
                                    icon={<ArrowRightOutlined />}
                                    iconPlacement="end"
                                    onClick={() => router.visit(register().url)}
                                >
                                    立即开始
                                </Button>
                                <Button
                                    size="large"
                                    icon={<LoginOutlined />}
                                    onClick={() => router.visit(login().url)}
                                >
                                    登录账户
                                </Button>
                            </>
                        )}
                    </Space>
                </Flex>

                <div
                    style={{
                        maxWidth: 1120,
                        margin: '0 auto',
                        padding: '0 20px 64px',
                    }}
                >
                    <Row gutter={[16, 16]}>
                        {features.map((feature) => {
                            const Icon = feature.icon;

                            return (
                                <Col key={feature.title} xs={24} sm={12} lg={6}>
                                    <Card
                                        size="small"
                                        variant="outlined"
                                        hoverable
                                        style={{ height: '100%' }}
                                        styles={{ body: { padding: 20 } }}
                                    >
                                        <Flex vertical gap={12}>
                                            <Flex
                                                align="center"
                                                justify="center"
                                                style={{
                                                    width: 40,
                                                    height: 40,
                                                    borderRadius:
                                                        token.borderRadius,
                                                    background:
                                                        token.colorPrimaryBg,
                                                    color: token.colorPrimary,
                                                }}
                                            >
                                                <Icon
                                                    style={{ fontSize: 19 }}
                                                />
                                            </Flex>
                                            <Typography.Title
                                                level={5}
                                                style={{ margin: 0 }}
                                            >
                                                {feature.title}
                                            </Typography.Title>
                                            <Typography.Paragraph
                                                type="secondary"
                                                style={{
                                                    margin: 0,
                                                    fontSize: 13,
                                                    lineHeight: 1.6,
                                                }}
                                            >
                                                {feature.description}
                                            </Typography.Paragraph>
                                        </Flex>
                                    </Card>
                                </Col>
                            );
                        })}
                    </Row>
                </div>
            </Layout.Content>

            <Layout.Footer
                style={{
                    textAlign: 'center',
                    padding: '16px 20px',
                    background: 'transparent',
                }}
            >
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    © {new Date().getFullYear()} {siteConfig.title}
                    {siteConfig.subtitle ? ` · ${siteConfig.subtitle}` : ''}
                </Typography.Text>
            </Layout.Footer>
        </Layout>
    );
}

export default function Welcome() {
    return (
        <>
            <Head title="欢迎" />
            <WelcomeContent />
        </>
    );
}
