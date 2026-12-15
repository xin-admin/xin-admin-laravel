import {
    ArrowRightOutlined,
    DashboardOutlined,
    LoginOutlined,
    MoonOutlined,
    NodeIndexOutlined,
    RocketOutlined,
    SafetyCertificateOutlined,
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
    Typography,
} from 'antd';
import React, { ComponentType, CSSProperties } from 'react';
import SiteLogo from '@/components/site-logo';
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
    const siteConfig = useSiteConfig();
    const { token } = theme.useToken();
    const isLoggedIn = Boolean(auth.user);
    const siteDescription =
        siteConfig.describe && siteConfig.describe !== '没有描述'
            ? siteConfig.describe
            : '现代化后台管理脚手架，内置完整认证体系、深色模式与类型安全路由，让你专注于业务本身。';

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Layout.Header
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: token.padding,
                    padding: `0 ${token.paddingLG}px`,
                    background: 'transparent',
                }}
            >
                <Link
                    href={home()}
                    className="flex items-center justify-center gap-2"
                >
                    <SiteLogo size={36} style={{ borderRadius: 8 }} />
                    <span className="text-[20px] font-semibold">
                        {siteConfig.title}
                    </span>
                </Link>
                <Space>
                    {isLoggedIn ? (
                        <Button
                            icon={
                                <DashboardOutlined style={{ fontSize: 16 }} />
                            }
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
                                onClick={() => router.visit(register().url)}
                            >
                                注册
                            </Button>
                        </>
                    )}
                </Space>
            </Layout.Header>

            <Layout.Content>
                <Flex
                    vertical
                    align="center"
                    gap="large"
                    style={{
                        maxWidth: 760,
                        margin: '0 auto',
                        padding: '72px 24px 64px',
                        textAlign: 'center',
                    }}
                >
                    <Tag color="processing" style={{ margin: 0 }}>
                        {siteConfig.subtitle || 'Laravel · Inertia · React'}
                    </Tag>
                    <Typography.Title
                        style={{
                            margin: 0,
                            fontSize: 'clamp(32px, 6vw, 48px)',
                            lineHeight: 1.2,
                        }}
                    >
                        欢迎使用 {siteConfig.title}
                    </Typography.Title>
                    <Typography.Paragraph
                        type="secondary"
                        style={{ margin: 0, maxWidth: 560, fontSize: 16 }}
                    >
                        {siteDescription}
                    </Typography.Paragraph>
                    <Space size="middle" wrap>
                        {isLoggedIn ? (
                            <Button
                                type="primary"
                                size="large"
                                icon={
                                    <DashboardOutlined
                                        style={{ fontSize: 18 }}
                                    />
                                }
                                onClick={() => router.visit(dashboard().url)}
                            >
                                进入控制台
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="primary"
                                    size="large"
                                    icon={
                                        <ArrowRightOutlined
                                            style={{ fontSize: 18 }}
                                        />
                                    }
                                    iconPosition="end"
                                    onClick={() => router.visit(register().url)}
                                >
                                    立即开始
                                </Button>
                                <Button
                                    size="large"
                                    icon={
                                        <LoginOutlined
                                            style={{ fontSize: 18 }}
                                        />
                                    }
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
                        maxWidth: 1080,
                        margin: '0 auto',
                        padding: '0 24px 72px',
                    }}
                >
                    <Row gutter={[24, 24]}>
                        {features.map((feature) => {
                            const Icon = feature.icon;

                            return (
                                <Col key={feature.title} xs={24} sm={12} lg={6}>
                                    <Card hoverable style={{ height: '100%' }}>
                                        <Flex vertical gap="middle">
                                            <Flex
                                                align="center"
                                                justify="center"
                                                style={{
                                                    width: 44,
                                                    height: 44,
                                                    borderRadius:
                                                        token.borderRadiusLG,
                                                    background:
                                                        token.colorPrimaryBg,
                                                    color: token.colorPrimary,
                                                }}
                                            >
                                                <Icon
                                                    style={{ fontSize: 22 }}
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
                                                style={{ margin: 0 }}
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

            <Layout.Footer style={{ textAlign: 'center' }}>
                <Typography.Text type="secondary">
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
