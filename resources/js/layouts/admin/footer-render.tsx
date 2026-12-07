import { Layout } from 'antd';
import React from 'react';
import { useAdminLayout } from '@/layouts/admin/layout-context';

const { Footer } = Layout;

const FooterRender: React.FC = () => {
    const currentYear = new Date().getFullYear();
    const { palette } = useAdminLayout();

    return (
        <Footer
            className="w-full py-3"
            style={{
                background: palette.footerBg,
                color: palette.textSecondary,
            }}
        >
            <div className="flex w-full items-center justify-center text-xs">
                XinAdmin V4 · © {currentYear}
            </div>
        </Footer>
    );
};

export default FooterRender;
