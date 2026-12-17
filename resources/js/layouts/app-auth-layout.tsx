import React from 'react';
import AuthShell from '@/components/auth-shell';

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
    return (
        <AuthShell title={title} description={description}>
            {children}
        </AuthShell>
    );
};

export default AppAuthLayout;
