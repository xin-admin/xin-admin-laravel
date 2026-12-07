import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { Button, Layout, Menu, type MenuProps, theme } from 'antd';
import React, { useMemo } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { findMenuItemByKey } from '@/layouts/admin-menu';
import BreadcrumbRender from '@/layouts/admin/breadcrumb-render';
import HeaderRightRender from '@/layouts/admin/header-right-render';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import MenuRender from '@/layouts/admin/menu-render';
import { dashboard } from '@/routes/admin';

const { Header } = Layout;
const { useToken } = theme;

const HeaderRender: React.FC = () => {
    const { token } = useToken();
    const isMobile = useIsMobile();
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
            const firstChild = menu.children[0];
            if (firstChild?.url) {
                const firstKey =
                    'key' in firstChild && firstChild.key !== undefined
                        ? String(firstChild.key)
                        : key;
                setSelectKeys([firstKey]);
                router.visit(firstChild.url);
            }
        }
    };

    const brandNode = (
        <div
            className="flex shrink-0 cursor-pointer items-center gap-2.5 select-none"
            onClick={() => router.visit(dashboard.url())}
        >
            <div
                className="flex h-7 w-7 items-center justify-center rounded-lg text-sm font-bold shadow-xs"
                style={{
                    backgroundColor: token.colorPrimary,
                    color:
                        palette.isDark && token.colorPrimary === '#e4e4e7'
                            ? '#09090b'
                            : '#ffffff',
                }}
            >
                X
            </div>
            <span
                className="text-[15px] font-semibold tracking-tight whitespace-nowrap"
                style={{ color: palette.textPrimary }}
            >
                XinAdmin
            </span>
            <span
                className="rounded-full px-1.5 py-0.5 text-[10px] leading-none font-medium"
                style={{
                    background: token.colorPrimaryBg,
                    color: token.colorPrimary,
                }}
            >
                v3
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
