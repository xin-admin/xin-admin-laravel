import { App as AntdApp, ConfigProvider, Layout } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import React, { useMemo } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import ColumnsMenu from '@/layouts/admin/columns-menu';
import FooterRender from '@/layouts/admin/footer-render';
import HeaderRender from '@/layouts/admin/header-render';
import {
    AdminLayoutProvider,
    useAdminLayout,
} from '@/layouts/admin/layout-context';
import MenuRender from '@/layouts/admin/menu-render';
import MobileDrawerMenu from '@/layouts/admin/mobile-drawer-menu';
import SettingDrawer from '@/layouts/admin/setting-drawer';
import { buildXinAntdTheme } from '@/layouts/admin/theme';

const { Content, Sider } = Layout;

const AdminLayoutContent: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const isMobile = useIsMobile();
    const {
        menus,
        layout,
        resolvedAppearance,
        preferences,
        palette,
        collapsed,
        parentKey,
    } = useAdminLayout();

    const antdTheme = useMemo(
        () => buildXinAntdTheme(resolvedAppearance, preferences, palette),
        [resolvedAppearance, preferences, palette],
    );

    const { showSider, siderWidth, collapsedWidth } = useMemo(() => {
        if (layout === 'top' || isMobile) {
            return { showSider: false, siderWidth: 0, collapsedWidth: 0 };
        }

        const activeParent = menus.find(
            (item) => 'key' in item && String(item.key) === parentKey,
        );
        const hasChildren = Boolean(
            activeParent &&
            'children' in activeParent &&
            Array.isArray(activeParent.children) &&
            activeParent.children.length > 0,
        );

        if (layout === 'columns') {
            return {
                showSider: true,
                siderWidth: hasChildren
                    ? palette.columnsRailWidth + palette.siderWidth
                    : palette.columnsRailWidth,
                collapsedWidth: palette.columnsRailWidth,
            };
        }

        if (layout === 'mix') {
            return {
                showSider: hasChildren,
                siderWidth: palette.siderWidth,
                collapsedWidth: 68,
            };
        }

        return {
            showSider: true,
            siderWidth: palette.siderWidth,
            collapsedWidth: 68,
        };
    }, [layout, isMobile, palette, menus, parentKey]);

    return (
        <ConfigProvider theme={antdTheme} locale={zhCN}>
            <AntdApp>
                <Layout
                    className="min-h-screen transition-colors duration-200"
                    style={{ background: palette.bodyBg }}
                >
                    <SettingDrawer />
                    <HeaderRender />
                    {isMobile && <MobileDrawerMenu />}

                    <Layout hasSider={showSider} className="relative">
                        {showSider && (
                            <Sider
                                collapsed={collapsed}
                                width={siderWidth}
                                collapsedWidth={collapsedWidth}
                                style={{
                                    borderRight: `1px solid ${palette.borderColor}`,
                                    height: `calc(100vh - ${palette.headerHeight}px)`,
                                    top: palette.headerHeight,
                                    overflowY: 'auto',
                                    overflowX: 'hidden',
                                    position: 'sticky',
                                    background: palette.siderBg,
                                }}
                            >
                                {layout === 'columns' ? (
                                    <ColumnsMenu />
                                ) : (
                                    <div className="py-2">
                                        <MenuRender />
                                    </div>
                                )}
                            </Sider>
                        )}

                        <Layout
                            style={{
                                background: palette.bodyBg,
                                minHeight: `calc(100vh - ${palette.headerHeight}px)`,
                            }}
                        >
                            <Content
                                style={{
                                    padding: palette.bodyPadding,
                                }}
                            >
                                <div
                                    className="transition-colors duration-200"
                                    style={{
                                        padding: preferences.compact ? 16 : 24,
                                        minHeight: '100%',
                                        background: palette.surfaceBg,
                                        borderRadius: palette.borderRadius + 2,
                                        border: `1px solid ${palette.borderColor}`,
                                    }}
                                >
                                    {children}
                                </div>
                            </Content>
                            {preferences.showFooter && <FooterRender />}
                        </Layout>
                    </Layout>
                </Layout>
            </AntdApp>
        </ConfigProvider>
    );
};

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <AdminLayoutProvider>
            <AdminLayoutContent>{children}</AdminLayoutContent>
        </AdminLayoutProvider>
    );
}
