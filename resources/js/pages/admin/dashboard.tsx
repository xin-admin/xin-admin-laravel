import {
    ApartmentOutlined,
    BookOutlined,
    FolderOpenOutlined,
    IdcardOutlined,
    NotificationOutlined,
    SafetyCertificateOutlined,
    SettingOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Card, Col, Flex, Row, Typography } from 'antd';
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
    const { admin, can } = useAdminAuth();
    const displayName = admin?.nickname || admin?.username || '管理员';

    const quickEntries = [
        {
            title: '前台用户',
            desc: '管理前台注册用户、邮箱验证与安全设置',
            icon: <IdcardOutlined style={{ fontSize: 22 }} />,
            href: members.url(),
            permission: 'member.query',
        },
        {
            title: '管理员管理',
            desc: '管理系统用户账号、角色与状态',
            icon: <TeamOutlined style={{ fontSize: 22 }} />,
            href: users.url(),
            permission: 'system.user.query',
        },
        {
            title: '部门管理',
            desc: '维护组织架构树与部门成员',
            icon: <ApartmentOutlined style={{ fontSize: 22 }} />,
            href: depts.url(),
            permission: 'system.dept.query',
        },
        {
            title: '角色管理',
            desc: '配置管理角色与权限分配',
            icon: <SafetyCertificateOutlined style={{ fontSize: 22 }} />,
            href: roles.url(),
            permission: 'system.role.query',
        },
        {
            title: '字典管理',
            desc: '管理系统数据字典与字典项',
            icon: <BookOutlined style={{ fontSize: 22 }} />,
            href: dicts.url(),
            permission: 'system.dict.list.query',
        },
        {
            title: '文件管理',
            desc: '管理上传文件、分组与回收站',
            icon: <FolderOpenOutlined style={{ fontSize: 22 }} />,
            href: files.url(),
            permission: 'system.file.list.query',
        },
        {
            title: '站点设置',
            desc: '动态配置站点参数与缓存刷新',
            icon: <SettingOutlined style={{ fontSize: 22 }} />,
            href: configs.url(),
            permission: 'system.config.group.query',
        },
        {
            title: '通知公告',
            desc: '发布与管理系统通知及公告信息',
            icon: <NotificationOutlined style={{ fontSize: 22 }} />,
            href: notices.url(),
            permission: 'system.notice.query',
        },
        {
            title: '个人中心',
            desc: '更新个人资料、密码、头像与登录日志',
            icon: <UserOutlined style={{ fontSize: 22 }} />,
            href: profile.url(),
            permission: null,
        },
    ].filter((item) => item.permission === null || can(item.permission));

    return (
        <>
            <Head title="管理后台" />

            <Flex vertical gap={20}>
                <div>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                        欢迎回来，{displayName}
                    </Typography.Title>
                    <Typography.Text type="secondary">
                        选择下方功能模块快速进入系统管理
                    </Typography.Text>
                </div>

                <Row gutter={[16, 16]}>
                    {quickEntries.map((entry) => (
                        <Col key={entry.href} xs={24} sm={12} md={8} lg={6}>
                            <Card
                                hoverable
                                onClick={() => router.visit(entry.href)}
                            >
                                <Flex vertical gap={8}>
                                    <Flex align="center" gap={10}>
                                        {entry.icon}
                                        <Typography.Text strong>
                                            {entry.title}
                                        </Typography.Text>
                                    </Flex>
                                    <Typography.Text type="secondary">
                                        {entry.desc}
                                    </Typography.Text>
                                </Flex>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </Flex>
        </>
    );
}
