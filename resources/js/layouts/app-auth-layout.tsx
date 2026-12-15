import { Link } from '@inertiajs/react';
import { Card, Typography } from 'antd';
import React from 'react';
import SiteLogo from '@/components/site-logo';
import { useSiteConfig } from '@/hooks/use-site-config';
import { home } from '@/routes';

interface AuthLayoutProps {
    title?: string;
    description?: string;
    children: React.ReactNode;
}

const AppAuthLayout: React.FC<AuthLayoutProps> = ({
    title = '',
    description = '',
    children,
}) => {
    const siteConfig = useSiteConfig();

    return (
        <main className="flex min-h-dvh items-center justify-center">
            <Card className="w-full max-w-96">
                <Link
                    href={home()}
                    className="mb-3 flex items-center justify-center gap-2"
                >
                    <SiteLogo size={36} style={{ borderRadius: 8 }} />
                    <span className="text-[20px] font-semibold">
                        {siteConfig.title}
                    </span>
                </Link>
                <div className="mb-4 text-center">
                    <Typography.Title
                        level={4}
                        style={{ marginTop: 0, marginBottom: 8 }}
                    >
                        {title}
                    </Typography.Title>
                    {description && (
                        <Typography.Text type="secondary">
                            {description}
                        </Typography.Text>
                    )}
                </div>
                {children}
            </Card>
        </main>
    );
};

export default AppAuthLayout;
