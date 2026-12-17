import { SafetyCertificateOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import AuthShell from '@/components/auth-shell';
import { useSiteConfig } from '@/hooks/use-site-config';

type AdminAuthLayoutProps = {
    title?: string;
    description?: string;
    children: ReactNode;
};

export default function AdminAuthLayout({
    title = '管理员登录',
    description = '',
    children,
}: AdminAuthLayoutProps) {
    const siteConfig = useSiteConfig();

    return (
        <AuthShell
            title={title}
            description={description}
            badge="管理后台"
            badgeIcon={<SafetyCertificateOutlined />}
            footerSubtitle={siteConfig.subtitle || '后台管理系统'}
        >
            {children}
        </AuthShell>
    );
}
