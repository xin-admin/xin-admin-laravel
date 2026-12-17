import { router } from '@inertiajs/react';
import { theme } from 'antd';
import React from 'react';
import { findFirstLeafMenuItem, type MenuItem } from '@/layouts/admin-menu';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import MenuRender from '@/layouts/admin/menu-render';

const { useToken } = theme;

const ColumnsMenu: React.FC = () => {
    const { token } = useToken();
    const {
        menus,
        parentKey,
        collapsed,
        palette,
        setParentKey,
        setSelectKeys,
    } = useAdminLayout();

    const activeParent = menus.find(
        (item) => 'key' in item && String(item.key) === parentKey,
    );
    const hasSubMenus =
        activeParent &&
        'children' in activeParent &&
        Array.isArray(activeParent.children) &&
        activeParent.children.length > 0;

    const handlePrimaryClick = (item: MenuItem) => {
        const key =
            'key' in item && item.key !== undefined ? String(item.key) : '';
        if (!key) {
            return;
        }

        setParentKey(key);

        if (item.url) {
            setSelectKeys([key]);
            router.visit(item.url);
            return;
        }

        if (
            'children' in item &&
            Array.isArray(item.children) &&
            item.children.length > 0
        ) {
            const firstLeaf = findFirstLeafMenuItem(item.children);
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

    return (
        <div className="flex h-full">
            <div
                className="box-border h-full shrink-0 overflow-y-auto px-1.5 py-2.5"
                style={{
                    borderRight:
                        !collapsed && hasSubMenus
                            ? `1px solid ${palette.borderColor}`
                            : 'none',
                    width: palette.columnsRailWidth,
                }}
            >
                {menus.map((item) => {
                    const key =
                        'key' in item && item.key !== undefined
                            ? String(item.key)
                            : '';
                    const label = 'label' in item ? item.label : '';
                    const icon = 'icon' in item ? item.icon : null;
                    const active = parentKey === key;

                    return (
                        <div
                            key={key}
                            onClick={() => handlePrimaryClick(item)}
                            className="mb-1.5 flex cursor-pointer flex-col items-center justify-center px-1 py-2.5 transition-colors"
                            style={{
                                borderRadius: palette.borderRadius,
                                backgroundColor: active
                                    ? token.colorPrimaryBg
                                    : 'transparent',
                                color: active
                                    ? token.colorPrimary
                                    : palette.textSecondary,
                            }}
                        >
                            <span className="text-[17px] leading-none">
                                {icon}
                            </span>
                            <span className="mt-1.5 w-full truncate text-center text-[11px] font-medium">
                                {label}
                            </span>
                        </div>
                    );
                })}
            </div>
            {!collapsed && hasSubMenus && (
                <div className="h-full flex-1 overflow-y-auto py-2">
                    <MenuRender />
                </div>
            )}
        </div>
    );
};

export default ColumnsMenu;
