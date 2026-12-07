import { usePage } from '@inertiajs/react';
import { useCallback } from 'react';
import type { Admin } from '@/types';

export function useAdminAuth() {
    const { auth } = usePage().props;
    const admin = (auth?.admin ?? null) as Admin | null;
    const adminAccess = (auth?.adminAccess ?? []) as string[];

    const can = useCallback(
        (permission: string): boolean => {
            if (!admin) {
                return false;
            }

            if (admin.id === 1) {
                return true;
            }

            return adminAccess.includes(permission);
        },
        [admin, adminAccess],
    );

    return {
        admin,
        adminAccess,
        isSuperAdmin: admin?.id === 1,
        can,
    };
}
