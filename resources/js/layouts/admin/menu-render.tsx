import { router } from '@inertiajs/react';
import { Menu } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    findMenuItemByKey,
    type MenuItem,
    toAntdMenuItems,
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
        matchedOpenKeys,
        selectKeys,
        setSelectKeys,
        setParentKey,
    } = useAdminLayout();

    const isHorizontal = layout === 'top' && !isMobile;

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

    const requiredOpenKeys = useMemo(() => {
        if (isHorizontal) {
            return [];
        }

        if (matchedOpenKeys.length > 0) {
            return matchedOpenKeys;
        }

        return parentKey ? [parentKey] : ['system'];
    }, [isHorizontal, matchedOpenKeys, parentKey]);

    const [openKeys, setOpenKeys] = useState<string[]>(requiredOpenKeys);

    useEffect(() => {
        if (isHorizontal) {
            return;
        }

        setOpenKeys((prev) => {
            const merged = new Set(prev);
            let changed = false;

            for (const key of requiredOpenKeys) {
                if (!merged.has(key)) {
                    merged.add(key);
                    changed = true;
                }
            }

            return changed ? Array.from(merged) : prev;
        });
    }, [isHorizontal, requiredOpenKeys]);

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
            mode={isHorizontal ? 'horizontal' : 'inline'}
            items={menuItems}
            selectedKeys={selectKeys}
            {...(!isHorizontal
                ? {
                      openKeys,
                      onOpenChange: (keys: string[]) => setOpenKeys(keys),
                  }
                : {})}
            onClick={({ key, keyPath }) => handleClick(key, keyPath)}
        />
    );
};

export default MenuRender;
