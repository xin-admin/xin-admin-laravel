import {
    ApartmentOutlined,
    AppstoreOutlined,
    AuditOutlined,
    BookOutlined,
    DashboardOutlined,
    FileSearchOutlined,
    FolderOpenOutlined,
    HistoryOutlined,
    IdcardOutlined,
    NotificationOutlined,
    SafetyCertificateOutlined,
    SettingOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { ReactNode } from 'react';
import {
    configs,
    dashboard,
    depts,
    dicts,
    files,
    loginLogs,
    members,
    notices,
    operationLogs,
    profile,
    roles,
    users,
} from '@/routes/admin';
import { components as demoComponents } from '@/routes/admin/demo';

type AntdMenuItem = Required<MenuProps>['items'][number];

export type MenuItem =
    NonNullable<AntdMenuItem> extends infer T
        ? T extends { children?: unknown }
            ? Omit<T, 'children'> & {
                  url?: string;
                  can?: string;
                  children?: MenuItem[];
              }
            : T & {
                  url?: string;
                  can?: string;
              }
        : never;

export type BreadcrumbTrailItem = {
    key: string;
    label: ReactNode;
    icon?: ReactNode;
    url?: string;
};

export type SearchableMenuItem = {
    key: string;
    label: string;
    parentLabel?: string;
    icon?: ReactNode;
    url: string;
};

export const adminMenuItems: MenuItem[] = [
    {
        key: 'dashboard',
        icon: <DashboardOutlined />,
        label: '仪表盘',
        url: dashboard.url(),
    },
    {
        key: 'member',
        icon: <IdcardOutlined />,
        label: '前台用户',
        url: members.url(),
        can: 'member.query',
    },
    {
        key: 'system',
        icon: <SettingOutlined />,
        label: '系统管理',
        children: [
            {
                key: 'system.user',
                icon: <TeamOutlined />,
                label: '管理员管理',
                url: users.url(),
                can: 'system.user.query',
            },
            {
                key: 'system.dept',
                icon: <ApartmentOutlined />,
                label: '部门管理',
                url: depts.url(),
                can: 'system.dept.query',
            },
            {
                key: 'system.role',
                icon: <SafetyCertificateOutlined />,
                label: '角色管理',
                url: roles.url(),
                can: 'system.role.query',
            },
            {
                key: 'system.dict',
                icon: <BookOutlined />,
                label: '字典管理',
                url: dicts.url(),
                can: 'system.dict.list.query',
            },
            {
                key: 'system.file',
                icon: <FolderOpenOutlined />,
                label: '文件管理',
                url: files.url(),
                can: 'system.file.list.query',
            },
            {
                key: 'system.config',
                icon: <SettingOutlined />,
                label: '站点设置',
                url: configs.url(),
                can: 'system.config.group.query',
            },
            {
                key: 'system.notice',
                icon: <NotificationOutlined />,
                label: '通知公告',
                url: notices.url(),
                can: 'system.notice.query',
            },
            {
                key: 'system.log',
                icon: <FileSearchOutlined />,
                label: '日志管理',
                children: [
                    {
                        key: 'system.log.operation',
                        icon: <AuditOutlined />,
                        label: '操作日志',
                        url: operationLogs.url(),
                        can: 'system.log.operation.query',
                    },
                    {
                        key: 'system.log.login',
                        icon: <HistoryOutlined />,
                        label: '登录日志',
                        url: loginLogs.url(),
                        can: 'system.log.login.query',
                    },
                ],
            },
        ],
    },
    {
        key: 'demo.components',
        icon: <AppstoreOutlined />,
        label: '组件示例',
        url: demoComponents.url(),
    },
    {
        key: 'profile',
        icon: <UserOutlined />,
        label: '个人中心',
        url: profile.url(),
    },
];

/**
 * 按权限过滤 MenuItem 树（保留 url 字段，便于布局组件复用）
 */
export function filterPermittedMenuItems(
    items: MenuItem[],
    hasPermission: (permission: string) => boolean,
): MenuItem[] {
    const result: MenuItem[] = [];

    for (const item of items) {
        if (item.can && !hasPermission(item.can)) {
            continue;
        }

        if ('children' in item && Array.isArray(item.children)) {
            const filteredChildren = filterPermittedMenuItems(
                item.children,
                hasPermission,
            );

            if (filteredChildren.length === 0) {
                continue;
            }

            result.push({
                ...item,
                children: filteredChildren,
            });
            continue;
        }

        result.push(item);
    }

    return result;
}

/**
 * 剥离 url / can 字段，转换为标准 Ant Design Menu items
 */
export function toAntdMenuItems(
    items: MenuItem[],
): NonNullable<MenuProps['items']> {
    return items.map((item) => {
        if ('children' in item && Array.isArray(item.children)) {
            const { url: _url, can: _can, ...rest } = item;

            return {
                ...rest,
                children: toAntdMenuItems(item.children),
            } as AntdMenuItem;
        }

        const { url: _url, can: _can, ...rest } = item;

        return rest as AntdMenuItem;
    });
}

export function filterAdminMenuItems(
    items: MenuItem[],
    hasPermission: (permission: string) => boolean,
): NonNullable<MenuProps['items']> {
    return toAntdMenuItems(filterPermittedMenuItems(items, hasPermission));
}

export function findMenuItemByKey(
    items: MenuItem[],
    key: string,
): MenuItem | undefined {
    for (const item of items) {
        if ('key' in item && String(item.key) === key) {
            return item;
        }

        if ('children' in item && Array.isArray(item.children)) {
            const found = findMenuItemByKey(item.children, key);

            if (found) {
                return found;
            }
        }
    }

    return undefined;
}

export function findFirstLeafMenuItem(items: MenuItem[]): MenuItem | undefined {
    for (const item of items) {
        if (item.url) {
            return item;
        }

        if ('children' in item && Array.isArray(item.children)) {
            const found = findFirstLeafMenuItem(item.children);

            if (found) {
                return found;
            }
        }
    }

    return undefined;
}

export function findMenuMatchByUrl(
    items: MenuItem[],
    pathname: string,
    parents: string[] = [],
): { selectedKey?: string; openKeys: string[] } {
    for (const item of items) {
        const itemKey =
            'key' in item && item.key !== undefined
                ? String(item.key)
                : undefined;

        if (item.url === pathname && itemKey !== undefined) {
            return {
                selectedKey: itemKey,
                openKeys: parents,
            };
        }

        if ('children' in item && Array.isArray(item.children)) {
            const nextParents =
                itemKey !== undefined ? [...parents, itemKey] : parents;
            const match = findMenuMatchByUrl(
                item.children,
                pathname,
                nextParents,
            );

            if (match.selectedKey !== undefined) {
                return match;
            }
        }
    }

    return { openKeys: [] };
}

export function findBreadcrumbTrailByUrl(
    items: MenuItem[],
    pathname: string,
    trail: BreadcrumbTrailItem[] = [],
): BreadcrumbTrailItem[] {
    for (const item of items) {
        const key =
            'key' in item && item.key !== undefined ? String(item.key) : '';
        const label = 'label' in item ? item.label : '';
        const icon = 'icon' in item ? item.icon : undefined;
        const currentTrail: BreadcrumbTrailItem[] = [
            ...trail,
            { key, label, icon, url: item.url },
        ];

        if (item.url === pathname) {
            return currentTrail;
        }

        if ('children' in item && Array.isArray(item.children)) {
            const found = findBreadcrumbTrailByUrl(
                item.children,
                pathname,
                currentTrail,
            );

            if (found.length > 0) {
                return found;
            }
        }
    }

    return [];
}

export function flattenSearchableMenus(
    items: MenuItem[],
    parentLabel?: string,
): SearchableMenuItem[] {
    const list: SearchableMenuItem[] = [];

    for (const item of items) {
        const key =
            'key' in item && item.key !== undefined ? String(item.key) : '';
        const label =
            'label' in item && typeof item.label === 'string' ? item.label : '';
        const icon = 'icon' in item ? item.icon : undefined;

        if (item.url && label) {
            list.push({
                key,
                label,
                parentLabel,
                icon,
                url: item.url,
            });
        }

        if ('children' in item && Array.isArray(item.children)) {
            const nextParentLabel = parentLabel
                ? `${parentLabel} / ${label}`
                : label;
            list.push(
                ...flattenSearchableMenus(item.children, nextParentLabel),
            );
        }
    }

    return list;
}
