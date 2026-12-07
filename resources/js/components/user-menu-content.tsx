import { LogoutOutlined, SettingOutlined } from '@ant-design/icons';
import { Link, router } from '@inertiajs/react';
import type { MenuProps } from 'antd';
import { UserInfo } from '@/components/user-info';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';

export function buildUserMenuItems(
    user: User,
    onAction?: () => void,
): MenuProps['items'] {
    const handleLogout = () => {
        onAction?.();
        router.flushAll();
    };

    return [
        {
            key: 'user-info',
            type: 'group',
            label: (
                <div style={{ padding: '4px 0', minWidth: 180 }}>
                    <UserInfo user={user} showEmail />
                </div>
            ),
        },
        {
            type: 'divider',
        },
        {
            key: 'settings',
            icon: <SettingOutlined />,
            label: (
                <Link href={edit()} prefetch onClick={onAction}>
                    账户设置
                </Link>
            ),
        },
        {
            type: 'divider',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            danger: true,
            label: (
                <Link
                    href={logout()}
                    as="button"
                    onClick={handleLogout}
                    data-test="logout-button"
                    style={{
                        width: '100%',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        color: 'inherit',
                    }}
                >
                    退出登录
                </Link>
            ),
        },
    ];
}
