import {
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    MoonOutlined,
    SettingOutlined,
    SunOutlined,
} from '@ant-design/icons';
import { Button, Drawer, Flex } from 'antd';
import React, { useState } from 'react';
import SiteLogo from '@/components/site-logo';
import { useSiteConfig } from '@/hooks/use-site-config';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import MenuRender from '@/layouts/admin/menu-render';

const MobileDrawerMenu: React.FC = () => {
    const siteConfig = useSiteConfig();
    const {
        palette,
        resolvedAppearance,
        updateAppearance,
        settingOpen,
        setSettingOpen,
    } = useAdminLayout();
    const [open, setOpen] = useState(false);

    return (
        <>
            <div className="fixed bottom-8 left-6 z-50">
                <Button
                    type="primary"
                    shape="circle"
                    size="large"
                    icon={open ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />}
                    onClick={() => setOpen(!open)}
                />
            </div>

            <Drawer
                title={
                    <Flex align="center" gap={8}>
                        <SiteLogo size={22} style={{ borderRadius: 4 }} />
                        <span className="truncate text-sm font-semibold">
                            {siteConfig.title}
                        </span>
                    </Flex>
                }
                placement="left"
                width={260}
                open={open}
                onClose={() => setOpen(false)}
                styles={{
                    header: {
                        borderBottom: `1px solid ${palette.borderColor}`,
                        background: palette.siderBg,
                    },
                    body: {
                        padding: 0,
                        background: palette.siderBg,
                    },
                    footer: {
                        background: palette.siderBg,
                        borderTop: `1px solid ${palette.borderColor}`,
                    },
                }}
                footer={
                    <Flex justify="space-between" align="center">
                        <Button
                            type="text"
                            icon={<SettingOutlined />}
                            onClick={() => {
                                setOpen(false);
                                setSettingOpen(!settingOpen);
                            }}
                        >
                            外观与布局
                        </Button>
                        <Button
                            type="text"
                            icon={
                                resolvedAppearance === 'dark' ? (
                                    <SunOutlined />
                                ) : (
                                    <MoonOutlined />
                                )
                            }
                            onClick={() =>
                                updateAppearance(
                                    resolvedAppearance === 'dark'
                                        ? 'light'
                                        : 'dark',
                                )
                            }
                        />
                    </Flex>
                }
            >
                <div
                    className="h-full w-full overflow-y-auto py-2"
                    style={{ background: palette.siderBg }}
                >
                    <MenuRender onNavigate={() => setOpen(false)} />
                </div>
            </Drawer>
        </>
    );
};

export default MobileDrawerMenu;
