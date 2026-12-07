import { router } from '@inertiajs/react';
import { Menu } from 'antd';
import React, { useMemo } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    findMenuItemByKey,
    toAntdMenuItems,
    type MenuItem,
} from '@/layouts/admin-menu';
import { useAdminLayout } from '@/layouts/admin/layout-context';

interface MenuRenderProps {
    onNavigate?: () => void;
}

const MenuRender: React.FC<MenuRenderProps> = ({ onNavigate }) => {
    const isMobile = useIsMobile();
    const {
        menus,
        layout,
        parentKey,
        selectKeys,
        setSelectKeys,
        setParentKey,
    } = useAdminLayout();

    const activeSourceMenus = useMemo<MenuItem[]>(() => {
        if (isMobile) {
            return menus;
        }

        if ((layout === 'columns' || layout === 'mix') && parentKey) {
            const parent = menus.find(
                (item) => 'key' in item && String(item.key) === parentKey,
            );
            if (
                parent &&
                'children' in parent &&
                Array.isArray(parent.children)
            ) {
                return parent.children;
            }
            return [];
        }

        return menus;
    }, [menus, layout, parentKey, isMobile]);

    const menuItems = useMemo(
        () => toAntdMenuItems(activeSourceMenus),
        [activeSourceMenus],
    );

    const defaultOpenKeys = useMemo(() => {
        if (layout === 'top' && !isMobile) {
            return [];
        }
        return parentKey ? [parentKey] : ['system'];
    }, [layout, isMobile, parentKey]);

    if (menuItems.length === 0) {
        return null;
    }

    const handleClick = (key: string, keyPath: string[]) => {
        setSelectKeys([key]);

        if (layout === 'top' || layout === 'side') {
            setParentKey(keyPath[keyPath.length - 1]);
        }

        const target = findMenuItemByKey(menus, key);
        if (target?.url) {
            router.visit(target.url);
            onNavigate?.();
        }
    };

    return (
        <Menu
            className="flex-1 border-b-0"
            style={{ borderInlineEnd: 'none' }}
            mode={layout === 'top' && !isMobile ? 'horizontal' : 'inline'}
            items={menuItems}
            selectedKeys={selectKeys}
            defaultOpenKeys={defaultOpenKeys}
            onClick={({ key, keyPath }) => handleClick(key, keyPath)}
        />
    );
};

export default MenuRender;
