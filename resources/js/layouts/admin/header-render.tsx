import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { Button, Layout, Menu, type MenuProps } from 'antd';
import React, { useMemo } from 'react';
import SiteLogo from '@/components/site-logo';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSiteConfig } from '@/hooks/use-site-config';
import { findFirstLeafMenuItem, findMenuItemByKey } from '@/layouts/admin-menu';
import BreadcrumbRender from '@/layouts/admin/breadcrumb-render';
import HeaderRightRender from '@/layouts/admin/header-right-render';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import MenuRender from '@/layouts/admin/menu-render';
import { dashboard } from '@/routes/admin';

const { Header } = Layout;

const HeaderRender: React.FC = () => {
    const isMobile = useIsMobile();
    const siteConfig = useSiteConfig();
    const {
        menus,
        layout,
        palette,
        parentKey,
        collapsed,
        setCollapsed,
        setParentKey,
        setSelectKeys,
    } = useAdminLayout();

    const mixMenuItems = useMemo<MenuProps['items']>(
        () =>
            menus.map((item) => ({
                key:
                    'key' in item && item.key !== undefined
                        ? String(item.key)
                        : '',
                icon: 'icon' in item ? item.icon : undefined,
                label: 'label' in item ? item.label : '',
            })),
        [menus],
    );

    const handleMixSelect = (key: string) => {
        const menu = findMenuItemByKey(menus, key);
        if (!menu) {
            return;
        }

        setParentKey(key);

        if (menu.url) {
            setSelectKeys([key]);
            router.visit(menu.url);
            return;
        }

        if (
            'children' in menu &&
            Array.isArray(menu.children) &&
            menu.children.length > 0
        ) {
            const firstLeaf = findFirstLeafMenuItem(menu.children);
            if (firstLeaf?.url) {
                const firstKey =
                    'key' in firstLeaf && firstLeaf.key !== undefined
                        ? String(firstLeaf.key)
                        : key;
                setSelectKeys([firstKey]);
                router.visit(firstLeaf.url);
            }
        }
    };

    const brandNode = (
        <div
            className="flex shrink-0 cursor-pointer items-center gap-2.5 select-none"
            onClick={() => router.visit(dashboard.url())}
        >
            <SiteLogo size={28} style={{ borderRadius: 6 }} />
            <span
                className="max-w-44 truncate text-[15px] font-semibold tracking-tight whitespace-nowrap"
                style={{ color: palette.textPrimary }}
            >
                {siteConfig.title}
            </span>
        </div>
    );

    return (
        <Header
            className="sticky top-0 z-20 flex items-center justify-between transition-colors duration-200"
            style={{
                background: palette.headerBg,
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                borderBottom: `1px solid ${palette.borderColor}`,
                height: palette.headerHeight,
                lineHeight: `${palette.headerHeight}px`,
            }}
        >
            {isMobile ? (
                <>
                    {brandNode}
                    <HeaderRightRender />
                </>
            ) : (
                <>
                    <div className="flex items-center">
                        {brandNode}
                        {layout !== 'top' && (
                            <Button
                                type="text"
                                className="mr-2 ml-4"
                                onClick={() => setCollapsed(!collapsed)}
                                icon={
                                    collapsed ? (
                                        <MenuUnfoldOutlined />
                                    ) : (
                                        <MenuFoldOutlined />
                                    )
                                }
                            />
                        )}
                        {(layout === 'columns' || layout === 'side') && (
                            <BreadcrumbRender />
                        )}
                    </div>

                    <div className="mx-4 flex-1 overflow-hidden">
                        {layout === 'top' && <MenuRender />}
                        {layout === 'mix' && (
                            <Menu
                                className="w-full border-b-0"
                                mode="horizontal"
                                items={mixMenuItems}
                                selectedKeys={parentKey ? [parentKey] : []}
                                onSelect={({ key }) => handleMixSelect(key)}
                            />
                        )}
                    </div>

                    <HeaderRightRender />
                </>
            )}
        </Header>
    );
};

export default HeaderRender;
