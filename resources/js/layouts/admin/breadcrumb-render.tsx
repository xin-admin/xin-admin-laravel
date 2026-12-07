import { HomeOutlined } from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { Breadcrumb, type BreadcrumbProps } from 'antd';
import React, { useMemo } from 'react';
import { findBreadcrumbTrailByUrl } from '@/layouts/admin-menu';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import { dashboard } from '@/routes/admin';

const BreadcrumbRender: React.FC = () => {
    const { menus, currentPath } = useAdminLayout();

    const items = useMemo<BreadcrumbProps['items']>(() => {
        const trail = findBreadcrumbTrailByUrl(menus, currentPath);

        return [
            {
                title: (
                    <span
                        className="cursor-pointer"
                        onClick={() => router.visit(dashboard.url())}
                    >
                        <HomeOutlined />
                    </span>
                ),
            },
            ...trail.map((item) => ({
                title: (
                    <span className="inline-flex items-center gap-1.5">
                        {item.icon}
                        <span>{item.label}</span>
                    </span>
                ),
            })),
        ];
    }, [menus, currentPath]);

    return <Breadcrumb items={items} />;
};

export default BreadcrumbRender;
