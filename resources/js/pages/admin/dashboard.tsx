import {
    ApartmentOutlined,
    BookOutlined,
    FolderOpenOutlined,
    IdcardOutlined,
    NotificationOutlined,
    RightOutlined,
    SafetyCertificateOutlined,
    SettingOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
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
import { useAdminAuth } from '@/hooks/use-admin-auth';
import {
    configs,
    depts,
    dicts,
    files,
    members,
    notices,
    profile,
    roles,
    users,
} from '@/routes/admin';

export default function Dashboard() {
    const { admin, can, isSuperAdmin } = useAdminAuth();
    const { token } = theme.useToken();
    const displayName = admin?.nickname || admin?.username || '管理员';

    const quickEntries = [
        {
            title: '前台用户',
            desc: '管理前台注册用户、邮箱验证与安全设置',
            icon: <IdcardOutlined />,
            href: members.url(),
            permission: 'member.query',
        },
        {
            title: '管理员管理',
            desc: '管理系统用户账号、部门与角色分配',
            icon: <TeamOutlined />,
            href: users.url(),
            permission: 'system.user.query',
        },
        {
            title: '部门管理',
            desc: '维护组织架构树与部门成员关系',
            icon: <ApartmentOutlined />,
            href: depts.url(),
            permission: 'system.dept.query',
        },
        {
            title: '角色管理',
            desc: '配置管理角色与细粒度权限分配',
            icon: <SafetyCertificateOutlined />,
            href: roles.url(),
            permission: 'system.role.query',
        },
        {
            title: '字典管理',
            desc: '管理系统通用数据字典与字典项枚举',
            icon: <BookOutlined />,
            href: dicts.url(),
            permission: 'system.dict.list.query',
        },
        {
            title: '文件管理',
            desc: '管理上传文件、目录分组与回收站',
            icon: <FolderOpenOutlined />,
            href: files.url(),
            permission: 'system.file.list.query',
        },
        {
            title: '站点设置',
            desc: '动态配置站点参数与缓存即时刷新',
            icon: <SettingOutlined />,
            href: configs.url(),
            permission: 'system.config.group.query',
        },
        {
            title: '通知公告',
            desc: '发布与管理系统通知及运维公告',
            icon: <NotificationOutlined />,
            href: notices.url(),
            permission: 'system.notice.query',
        },
        {
            title: '个人中心',
            desc: '更新个人资料、密码、头像与登录日志',
            icon: <UserOutlined />,
            href: profile.url(),
            permission: null,
        },
    ].filter((item) => item.permission === null || can(item.permission));

    return (
        <>
            <Head title="管理后台" />

            <Flex vertical gap={16}>
                <Card
                    size="small"
                    variant="outlined"
                    styles={{ body: { padding: '16px 20px' } }}
                >
                    <Flex align="center" justify="space-between" wrap gap={16}>
                        <Flex align="center" gap={14}>
                            <Avatar
                                size={44}
                                src={admin?.avatar_url || undefined}
                                icon={<UserOutlined />}
                                style={{
                                    backgroundColor: token.colorPrimaryBg,
                                    color: token.colorPrimary,
                                    flexShrink: 0,
                                }}
                            />
                            <Flex vertical gap={2}>
                                <Flex align="center" gap={8} wrap>
                                    <Typography.Title
                                        level={5}
                                        style={{ margin: 0 }}
                                    >
                                        欢迎回来，{displayName}
                                    </Typography.Title>
                                    {isSuperAdmin && (
                                        <Tag
                                            color="blue"
                                            style={{ marginInlineEnd: 0 }}
                                        >
                                            超级管理员
                                        </Tag>
                                    )}
                                </Flex>
                                <Typography.Text
                                    type="secondary"
                                    style={{ fontSize: 13 }}
                                >
                                    {[admin?.username, admin?.email]
                                        .filter(Boolean)
                                        .join(' · ') ||
                                        '选择下方功能模块快速进入系统管理'}
                                </Typography.Text>
                            </Flex>
                        </Flex>

                        <Button
                            icon={<UserOutlined />}
                            onClick={() => router.visit(profile.url())}
                        >
                            个人中心
                        </Button>
                    </Flex>
                </Card>

                <Card
                    size="small"
                    variant="outlined"
                    title="快捷导航"
                    extra={
                        <Typography.Text
                            type="secondary"
                            style={{ fontSize: 12 }}
                        >
                            按 Ctrl + K 可随时搜索菜单
                        </Typography.Text>
                    }
                    styles={{ body: { padding: 16 } }}
                >
                    <Row gutter={[14, 14]}>
                        {quickEntries.map((entry) => (
                            <Col key={entry.href} xs={24} sm={12} md={8} xl={6}>
                                <Card
                                    size="small"
                                    hoverable
                                    variant="outlined"
                                    className="group h-full"
                                    styles={{ body: { padding: 16 } }}
                                    onClick={() => router.visit(entry.href)}
                                >
                                    <Flex
                                        align="flex-start"
                                        gap={12}
                                        style={{ height: '100%' }}
                                    >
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
