import {
    BgColorsOutlined,
    SafetyCertificateOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Link, router } from '@inertiajs/react';
import type { MenuProps } from 'antd';
import { Card, Flex, Grid, Menu, Segmented, Typography } from 'antd';
import type { PropsWithChildren, ReactNode } from 'react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

type SettingsNavItem = NavItem & {
    description: string;
    icon: ReactNode;
};

const settingsNavItems: SettingsNavItem[] = [
    {
        title: '个人资料',
        description: '姓名、邮箱与账户',
        href: edit(),
        icon: <UserOutlined />,
    },
    {
        title: '安全设置',
        description: '密码、两步验证与通行密钥',
        href: editSecurity(),
        icon: <SafetyCertificateOutlined />,
    },
    {
        title: '外观设置',
        description: '主题与显示偏好',
        href: editAppearance(),
        icon: <BgColorsOutlined />,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const screens = Grid.useBreakpoint();
    const isDesktop = Boolean(screens.lg);

    const activeItem = settingsNavItems.find((item) =>
        isCurrentOrParentUrl(item.href),
    );
    const activeKey = activeItem ? toUrl(activeItem.href) : undefined;

    const menuItems: MenuProps['items'] = settingsNavItems.map((item) => ({
        key: toUrl(item.href),
        icon: item.icon,
        label: <Link href={item.href}>{item.title}</Link>,
    }));

    return (
        <Flex
            vertical
            gap={16}
            style={{ width: '100%', maxWidth: 1120, margin: '0 auto' }}
        >
            <Flex vertical gap={2}>
                <Typography.Title level={4} style={{ margin: 0 }}>
                    账户设置
                </Typography.Title>
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    管理您的个人资料、账户安全与外观偏好
                </Typography.Text>
            </Flex>

            {isDesktop ? (
                <Flex gap={16} align="flex-start" style={{ width: '100%' }}>
                    <Card
                        size="small"
                        variant="outlined"
                        style={{
                            width: 228,
                            flexShrink: 0,
                            position: 'sticky',
                            top: 72,
                        }}
                        styles={{ body: { padding: 8 } }}
                    >
                        <nav aria-label="Settings">
                            <Menu
                                mode="inline"
                                selectedKeys={activeKey ? [activeKey] : []}
                                items={menuItems}
                                style={{
                                    borderInlineEnd: 0,
                                    background: 'transparent',
                                }}
                            />
                        </nav>
                    </Card>

                    <Card
                        variant="outlined"
                        style={{ flex: 1, minWidth: 0 }}
                        styles={{ body: { padding: 24 } }}
                    >
                        <section style={{ maxWidth: 640 }}>{children}</section>
                    </Card>
                </Flex>
            ) : (
                <>
                    <nav aria-label="Settings" style={{ overflowX: 'auto' }}>
                        <Segmented
                            block
                            value={activeKey}
                            onChange={(value) => router.visit(String(value))}
                            options={settingsNavItems.map((item) => ({
                                value: toUrl(item.href),
                                icon: item.icon,
                                label: item.title,
                            }))}
                        />
                    </nav>

                    {activeItem && (
                        <Typography.Text
                            type="secondary"
                            style={{ fontSize: 13 }}
                        >
                            {activeItem.description}
                        </Typography.Text>
                    )}

                    <Card variant="outlined" styles={{ body: { padding: 16 } }}>
                        <section>{children}</section>
                    </Card>
                </>
            )}
        </Flex>
    );
}
