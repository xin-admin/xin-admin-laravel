import {
    BgColorsOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    RightOutlined,
    SafetyCertificateOutlined,
    SettingOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Avatar,
    Button,
    Card,
    Col,
    Flex,
    Row,
    Tag,
    theme,
    Typography,
} from 'antd';
import { useInitials } from '@/hooks/use-initials';
import { dashboard } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Dashboard() {
    const { auth } = usePage<PageProps>().props;
    const { token } = theme.useToken();
    const getInitials = useInitials();
    const user = auth.user;
    const isVerified = Boolean(user?.email_verified_at);

    const quickEntries = [
        {
            title: '个人资料',
            desc: '更新您的姓名、邮箱地址与账户基础信息',
            icon: <UserOutlined />,
            href: editProfile().url,
        },
        {
            title: '安全设置',
            desc: '修改密码、管理两步验证与通行密钥登录',
            icon: <SafetyCertificateOutlined />,
            href: editSecurity().url,
        },
        {
            title: '外观设置',
            desc: '自定义浅色、深色或跟随系统的界面主题',
            icon: <BgColorsOutlined />,
            href: editAppearance().url,
        },
    ];

    return (
        <>
            <Head title="仪表盘" />

            <Flex
                vertical
                gap={16}
                style={{ width: '100%', maxWidth: 1120, margin: '0 auto' }}
            >
                <Card
                    size="small"
                    variant="outlined"
                    styles={{ body: { padding: '16px 20px' } }}
                >
                    <Flex align="center" justify="space-between" wrap gap={16}>
                        <Flex align="center" gap={14}>
                            <Avatar
                                size={44}
                                src={user?.avatar || undefined}
                                style={{
                                    backgroundColor: token.colorPrimaryBg,
                                    color: token.colorPrimary,
                                    fontWeight: 600,
                                    flexShrink: 0,
                                }}
                            >
                                {user?.name ? getInitials(user.name) : 'U'}
                            </Avatar>
                            <Flex vertical gap={2}>
                                <Flex align="center" gap={8} wrap>
                                    <Typography.Title
                                        level={5}
                                        style={{ margin: 0 }}
                                    >
                                        欢迎回来，{user?.name || '用户'}
                                    </Typography.Title>
                                    {isVerified ? (
                                        <Tag
                                            color="success"
                                            icon={<CheckCircleOutlined />}
                                            style={{ marginInlineEnd: 0 }}
                                        >
                                            邮箱已验证
                                        </Tag>
                                    ) : (
                                        <Tag
                                            color="warning"
                                            icon={<ClockCircleOutlined />}
                                            style={{ marginInlineEnd: 0 }}
                                        >
                                            邮箱未验证
                                        </Tag>
                                    )}
                                </Flex>
                                <Typography.Text
                                    type="secondary"
                                    style={{ fontSize: 13 }}
                                >
                                    {user?.email ||
                                        '从下方快捷入口管理您的账户'}
                                </Typography.Text>
                            </Flex>
                        </Flex>

                        <Button
                            icon={<SettingOutlined />}
                            onClick={() => router.visit(editProfile().url)}
                        >
                            账户设置
                        </Button>
                    </Flex>
                </Card>

                <Card
                    size="small"
                    variant="outlined"
                    title="账户快捷入口"
                    styles={{ body: { padding: 16 } }}
                >
                    <Row gutter={[14, 14]}>
                        {quickEntries.map((entry) => (
                            <Col key={entry.href} xs={24} md={8}>
                                <Card
                                    size="small"
                                    hoverable
                                    variant="outlined"
                                    className="group h-full"
                                    styles={{ body: { padding: 16 } }}
                                    onClick={() => router.visit(entry.href)}
                                >
                                    <Flex align="flex-start" gap={12}>
                                        <Flex
                                            align="center"
                                            justify="center"
                                            style={{
                                                width: 38,
                                                height: 38,
                                                flexShrink: 0,
                                                borderRadius:
                                                    token.borderRadius,
                                                backgroundColor:
                                                    token.colorPrimaryBg,
                                                color: token.colorPrimary,
                                                fontSize: 18,
                                            }}
                                        >
                                            {entry.icon}
                                        </Flex>
                                        <Flex
                                            vertical
                                            gap={4}
                                            className="min-w-0 flex-1"
                                        >
                                            <Flex
                                                align="center"
                                                justify="space-between"
                                                gap={8}
                                            >
                                                <Typography.Text
                                                    strong
                                                    ellipsis
                                                >
                                                    {entry.title}
                                                </Typography.Text>
                                                <RightOutlined
                                                    className="shrink-0 opacity-40 transition-opacity group-hover:opacity-100"
                                                    style={{
                                                        fontSize: 11,
                                                        color: token.colorTextSecondary,
                                                    }}
                                                />
                                            </Flex>
                                            <Typography.Text
                                                type="secondary"
                                                style={{
                                                    fontSize: 12,
                                                    lineHeight: 1.5,
                                                }}
                                            >
                                                {entry.desc}
                                            </Typography.Text>
                                        </Flex>
                                    </Flex>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </Card>
            </Flex>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: '仪表盘',
            href: dashboard(),
        },
    ],
};
