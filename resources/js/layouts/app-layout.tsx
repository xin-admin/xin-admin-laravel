import {
    AppstoreOutlined,
    BookOutlined,
    GithubOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    MoonOutlined,
    SunOutlined,
    UpOutlined,
} from '@ant-design/icons';
import { Link, usePage } from '@inertiajs/react';
import type { MenuProps } from 'antd';
import {
    Avatar,
    Button,
    Drawer,
    Dropdown,
    Flex,
    Layout,
    Menu,
    theme,
    Tooltip,
} from 'antd';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
import AppLogo from '@/components/app-logo';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { UserInfo } from '@/components/user-info';
import { buildUserMenuItems } from '@/components/user-menu-content';
import { useAppearance } from '@/hooks/use-appearance';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { useIsMobile } from '@/hooks/use-mobile';
import { toUrl } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { BreadcrumbItem, NavItem } from '@/types';

const SIDEBAR_COOKIE_NAME = 'sidebar_state';
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDER_WIDTH = 228;
const SIDER_COLLAPSED_WIDTH = 68;
const HEADER_HEIGHT = 56;

const mainNavItems: NavItem[] = [
    {
        title: '仪表盘',
        href: dashboard(),
        icon: <AppstoreOutlined />,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: '代码仓库',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: <GithubOutlined />,
    },
    {
        title: '使用文档',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: <BookOutlined />,
    },
];

export default function AppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    const { auth, sidebarOpen } = usePage().props;
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const getInitials = useInitials();
    const isMobile = useIsMobile();
    const { token } = theme.useToken();

    const [collapsed, setCollapsedState] = useState<boolean>(!sidebarOpen);
    const [mobileOpen, setMobileOpen] = useState<boolean>(false);

    const setCollapsed = useCallback((nextCollapsed: boolean) => {
        setCollapsedState(nextCollapsed);
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${!nextCollapsed}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    }, []);

    const toggleSidebar = useCallback(() => {
        if (isMobile) {
            setMobileOpen((open) => !open);

            return;
        }

        setCollapsed(!collapsed);
    }, [collapsed, isMobile, setCollapsed]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'b' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                toggleSidebar();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [toggleSidebar]);

    const closeMobileSidebar = () => setMobileOpen(false);
    const isSidebarCollapsed = collapsed && !isMobile;
    const isExpanded = isMobile ? mobileOpen : !collapsed;
    const isDark = resolvedAppearance === 'dark';

    const selectedKeys = mainNavItems
        .filter((item) => isCurrentOrParentUrl(item.href))
        .map((item) => toUrl(item.href));

    const mainLinks: MenuProps['items'] = mainNavItems.map((item) => ({
        key: toUrl(item.href),
        icon: item.icon,
        label: (
            <Link href={item.href} prefetch onClick={closeMobileSidebar}>
                {item.title}
            </Link>
        ),
    }));

    const mainMenuItems: MenuProps['items'] = isSidebarCollapsed
        ? mainLinks
        : [
              {
                  key: 'platform',
                  type: 'group',
                  label: '平台',
                  children: mainLinks,
              },
          ];

    const footerMenuItems: MenuProps['items'] = footerNavItems.map((item) => {
        const href = toUrl(item.href);

        return {
            key: href,
            icon: item.icon,
            label: (
                <a href={href} target="_blank" rel="noopener noreferrer">
                    {item.title}
                </a>
            ),
        };
    });

    const userMenuItems = auth.user
        ? buildUserMenuItems(auth.user, closeMobileSidebar)
        : [];

    const menuStyle = {
        borderInlineEnd: 0,
        background: 'transparent',
    };

    const sidebarContent = (
        <Flex vertical style={{ height: '100%' }}>
            <Flex
                align="center"
                justify={isSidebarCollapsed ? 'center' : 'flex-start'}
                style={{
                    height: HEADER_HEIGHT,
                    padding: isSidebarCollapsed ? 0 : '0 20px',
                    flexShrink: 0,
                }}
            >
                <Link
                    href={dashboard()}
                    prefetch
                    onClick={closeMobileSidebar}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        minWidth: 0,
                        color: 'inherit',
                    }}
                >
                    <AppLogo collapsed={isSidebarCollapsed} />
                </Link>
            </Flex>

            <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
                <Menu
                    mode="inline"
                    inlineCollapsed={isSidebarCollapsed}
                    selectedKeys={selectedKeys}
                    items={mainMenuItems}
                    style={menuStyle}
                />
            </div>

            <div style={{ flexShrink: 0, paddingBottom: 12 }}>
                <Menu
                    mode="inline"
                    inlineCollapsed={isSidebarCollapsed}
                    selectable={false}
                    items={footerMenuItems}
                    style={menuStyle}
                />

                {auth.user && (
                    <div style={{ padding: '8px 12px 0' }}>
                        <Dropdown
                            menu={{ items: userMenuItems }}
                            trigger={['click']}
                            placement={isSidebarCollapsed ? 'topLeft' : 'top'}
                        >
                            <Button
                                type="text"
                                block
                                data-test="sidebar-menu-button"
                                style={{
                                    height: 'auto',
                                    padding: isSidebarCollapsed
                                        ? 6
                                        : '8px 10px',
                                    borderRadius: token.borderRadiusLG,
                                    border: isSidebarCollapsed
                                        ? 'none'
                                        : `1px solid ${token.colorBorderSecondary}`,
                                    backgroundColor: isSidebarCollapsed
                                        ? 'transparent'
                                        : token.colorFillQuaternary,
                                }}
                            >
                                <Flex
                                    align="center"
                                    justify={
                                        isSidebarCollapsed
                                            ? 'center'
                                            : 'space-between'
                                    }
                                    gap={8}
                                    style={{ width: '100%', minWidth: 0 }}
                                >
                                    <UserInfo
                                        user={auth.user}
                                        showEmail={!isSidebarCollapsed}
                                        compact={isSidebarCollapsed}
                                    />
                                    {!isSidebarCollapsed && (
                                        <UpOutlined
                                            style={{
                                                fontSize: 10,
                                                color: token.colorTextTertiary,
                                                flexShrink: 0,
                                            }}
                                        />
                                    )}
                                </Flex>
                            </Button>
                        </Dropdown>
                    </div>
                )}
            </div>
        </Flex>
    );

    return (
        <Layout hasSider={!isMobile} style={{ minHeight: '100vh' }}>
            {isMobile ? (
                <Drawer
                    placement="left"
                    open={mobileOpen}
                    onClose={closeMobileSidebar}
                    size={SIDER_WIDTH + 20}
                    closable={false}
                    styles={{
                        body: {
                            padding: 0,
                            backgroundColor: token.colorBgContainer,
                        },
                    }}
                >
                    {sidebarContent}
                </Drawer>
            ) : (
                <Layout.Sider
                    collapsible
                    collapsed={collapsed}
                    trigger={null}
                    width={SIDER_WIDTH}
                    collapsedWidth={SIDER_COLLAPSED_WIDTH}
                    theme="light"
                    style={{
                        backgroundColor: token.colorBgContainer,
                        borderInlineEnd: `1px solid ${token.colorBorder}`,
                        height: '100vh',
                        position: 'sticky',
                        top: 0,
                        left: 0,
                        overflow: 'hidden',
                    }}
                >
                    {sidebarContent}
                </Layout.Sider>
            )}

            <Layout
                style={{
                    minWidth: 0,
                    flex: 1,
                    backgroundColor: token.colorBgLayout,
                }}
            >
                <Layout.Header
                    style={{
                        height: HEADER_HEIGHT,
                        lineHeight: 'normal',
                        padding: isMobile ? '0 12px' : '0 20px',
                        backgroundColor: isDark
                            ? 'rgba(17, 17, 20, 0.82)'
                            : 'rgba(255, 255, 255, 0.86)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                        borderBottom: `1px solid ${token.colorBorder}`,
                        position: 'sticky',
                        top: 0,
                        zIndex: 10,
                    }}
                >
                    <Flex
                        align="center"
                        justify="space-between"
                        gap={12}
                        style={{ height: '100%' }}
                    >
                        <Flex align="center" gap={12} style={{ minWidth: 0 }}>
                            <Tooltip
                                title={
                                    isExpanded
                                        ? '收起侧边栏 (Ctrl+B)'
                                        : '展开侧边栏 (Ctrl+B)'
                                }
                                placement="bottomLeft"
                            >
                                <Button
                                    type="text"
                                    icon={
                                        isExpanded ? (
                                            <MenuFoldOutlined />
                                        ) : (
                                            <MenuUnfoldOutlined />
                                        )
                                    }
                                    onClick={toggleSidebar}
                                    aria-label="Toggle Sidebar"
                                />
                            </Tooltip>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                                <Breadcrumbs breadcrumbs={breadcrumbs} />
                            </div>
                        </Flex>

                        <Flex align="center" gap={4} style={{ flexShrink: 0 }}>
                            <Tooltip
                                title={
                                    isDark ? '切换到浅色模式' : '切换到深色模式'
                                }
                            >
                                <Button
                                    type="text"
                                    icon={
                                        isDark ? (
                                            <SunOutlined />
                                        ) : (
                                            <MoonOutlined />
                                        )
                                    }
                                    onClick={() =>
                                        updateAppearance(
                                            isDark ? 'light' : 'dark',
                                        )
                                    }
                                    aria-label="Toggle Appearance"
                                />
                            </Tooltip>

                            {auth.user && (
                                <Dropdown
                                    menu={{ items: userMenuItems }}
                                    trigger={['click']}
                                    placement="bottomRight"
                                >
                                    <Button
                                        type="text"
                                        shape="circle"
                                        aria-label="User Menu"
                                        style={{ padding: 0 }}
                                    >
                                        <Avatar
                                            size={28}
                                            src={auth.user.avatar || undefined}
                                            style={{
                                                backgroundColor:
                                                    token.colorPrimary,
                                                fontSize: 12,
                                            }}
                                        >
                                            {getInitials(auth.user.name)}
                                        </Avatar>
                                    </Button>
                                </Dropdown>
                            )}
                        </Flex>
                    </Flex>
                </Layout.Header>

                <Layout.Content
                    style={{
                        minWidth: 0,
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        padding: isMobile ? 12 : 16,
                        overflowX: 'clip',
                    }}
                >
                    {children}
                </Layout.Content>
            </Layout>
        </Layout>
    );
}
