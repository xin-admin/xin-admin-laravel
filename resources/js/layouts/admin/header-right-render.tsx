import {
    ArrowDownOutlined,
    ArrowUpOutlined,
    EnterOutlined,
    FullscreenExitOutlined,
    FullscreenOutlined,
    LogoutOutlined,
    MoonOutlined,
    SearchOutlined,
    SettingOutlined,
    SunOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { router } from '@inertiajs/react';
import {
    Avatar,
    Button,
    Dropdown,
    Empty,
    Input,
    type MenuProps,
    Modal,
    Space,
    Tooltip,
    Typography,
    theme,
} from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useIsMobile } from '@/hooks/use-mobile';
import { flattenSearchableMenus } from '@/layouts/admin-menu';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import NoticeBell from '@/layouts/admin/notice-bell';
import { logout, profile } from '@/routes/admin';

const { useToken } = theme;

const HeaderRightRender: React.FC = () => {
    const { token } = useToken();
    const isMobile = useIsMobile();
    const { admin } = useAdminAuth();
    const {
        menus,
        resolvedAppearance,
        updateAppearance,
        palette,
        settingOpen,
        setSettingOpen,
    } = useAdminLayout();

    const [fullscreen, setFullscreen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [keyword, setKeyword] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    const searchableMenus = useMemo(
        () => flattenSearchableMenus(menus),
        [menus],
    );

    const filteredMenus = useMemo(() => {
        const kw = keyword.trim().toLowerCase();
        if (!kw) {
            return searchableMenus;
        }
        return searchableMenus.filter(
            (item) =>
                item.label.toLowerCase().includes(kw) ||
                item.parentLabel?.toLowerCase().includes(kw) ||
                item.url.toLowerCase().includes(kw),
        );
    }, [searchableMenus, keyword]);

    useEffect(() => {
        setActiveIndex(0);
    }, [keyword, searchOpen]);

    // Ctrl+K / Cmd+K 快捷唤起菜单搜索
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setFullscreen(Boolean(document.fullscreenElement));
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener(
                'fullscreenchange',
                handleFullscreenChange,
            );
        };
    }, []);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            void document.exitFullscreen();
        } else {
            void document.documentElement.requestFullscreen();
        }
    };

    const toggleLightDark = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    const handleSearchSelect = (url: string) => {
        setSearchOpen(false);
        setKeyword('');
        router.visit(url);
    };

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (filteredMenus.length === 0) {
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % filteredMenus.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex(
                (prev) =>
                    (prev - 1 + filteredMenus.length) % filteredMenus.length,
            );
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const item = filteredMenus[activeIndex];
            if (item) {
                handleSearchSelect(item.url);
            }
        }
    };

    const userMenuItems: MenuProps['items'] = [
        {
            key: 'profile',
            label: '个人中心',
            icon: <UserOutlined />,
            onClick: () => router.visit(profile.url()),
        },
        {
            type: 'divider',
        },
        {
            key: 'logout',
            label: '退出登录',
            icon: <LogoutOutlined />,
            danger: true,
            onClick: () => router.post(logout.url()),
        },
    ];

    const displayName =
        admin?.nickname || admin?.username || admin?.email || '管理员';

    return (
        <>
            <Modal
                closable={false}
                open={searchOpen}
                footer={null}
                width={540}
                style={{ top: 72 }}
                styles={{ body: { padding: 0 } }}
                onCancel={() => {
                    setSearchOpen(false);
                    setKeyword('');
                }}
            >
                <div className="p-4">
                    <Input
                        autoFocus
                        allowClear
                        size="large"
                        placeholder="搜索后台菜单页面..."
                        prefix={<SearchOutlined />}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        onKeyDown={handleSearchKeyDown}
                    />
                    <div className="mt-3 max-h-72 overflow-y-auto">
                        {filteredMenus.length === 0 ? (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="未找到匹配的菜单"
                            />
                        ) : (
                            filteredMenus.map((item, idx) => (
                                <div
                                    key={item.key}
                                    onClick={() => handleSearchSelect(item.url)}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    className="mb-1 flex cursor-pointer items-center justify-between rounded-md px-3 py-2.5 transition-colors"
                                    style={{
                                        backgroundColor:
                                            idx === activeIndex
                                                ? token.colorPrimaryBg
                                                : 'transparent',
                                        color:
                                            idx === activeIndex
                                                ? token.colorPrimary
                                                : token.colorText,
                                    }}
                                >
                                    <Space>
                                        {item.icon}
                                        <span>{item.label}</span>
                                        {item.parentLabel && (
                                            <Typography.Text
                                                type="secondary"
                                                className="text-xs"
                                            >
                                                / {item.parentLabel}
                                            </Typography.Text>
                                        )}
                                    </Space>
                                    <EnterOutlined className="text-xs opacity-60" />
                                </div>
                            ))
                        )}
                    </div>
                </div>
                <div
                    className="flex items-center gap-4 px-4 py-2.5 text-xs"
                    style={{
                        borderTop: `1px solid ${palette.borderColor}`,
                        color: palette.textSecondary,
                    }}
                >
                    <span>
                        <EnterOutlined /> 确认
                    </span>
                    <span>
                        <ArrowUpOutlined /> <ArrowDownOutlined /> 切换
                    </span>
                    <span>Esc 关闭</span>
                </div>
            </Modal>

            <Space size={4}>
                {!isMobile && (
                    <>
                        <Button
                            type="text"
                            onClick={() => setSearchOpen(true)}
                            className="flex items-center gap-2 px-2.5"
                            style={{
                                border: `1px solid ${palette.borderColor}`,
                                background: palette.bodyBg,
                                color: palette.textSecondary,
                                height: 32,
                            }}
                        >
                            <SearchOutlined />
                            <span className="text-xs">搜索菜单</span>
                            <kbd
                                className="rounded px-1.5 py-0.5 text-[10px] leading-none"
                                style={{
                                    border: `1px solid ${palette.borderColor}`,
                                    background: palette.surfaceBg,
                                }}
                            >
                                Ctrl K
                            </kbd>
                        </Button>
                        <NoticeBell />
                        <Tooltip
                            title={
                                resolvedAppearance === 'dark'
                                    ? '切换到浅色模式'
                                    : '切换到暗黑模式'
                            }
                        >
                            <Button
                                type="text"
                                icon={
                                    resolvedAppearance === 'dark' ? (
                                        <SunOutlined />
                                    ) : (
                                        <MoonOutlined />
                                    )
                                }
                                onClick={toggleLightDark}
                            />
                        </Tooltip>
                        <Tooltip title={fullscreen ? '退出全屏' : '全屏显示'}>
                            <Button
                                type="text"
                                icon={
                                    fullscreen ? (
                                        <FullscreenExitOutlined />
                                    ) : (
                                        <FullscreenOutlined />
                                    )
                                }
                                onClick={toggleFullscreen}
                            />
                        </Tooltip>
                        <Tooltip title="外观与布局设置">
                            <Button
                                type="text"
                                icon={<SettingOutlined />}
                                onClick={() => setSettingOpen(!settingOpen)}
                            />
                        </Tooltip>
                    </>
                )}

                <Dropdown
                    menu={{ items: userMenuItems }}
                    placement="bottomRight"
                >
                    <Button type="text" className="px-2">
                        <Space size={8}>
                            <Avatar
                                size="small"
                                src={admin?.avatar_url || undefined}
                                icon={<UserOutlined />}
                            />
                            {!isMobile && (
                                <span className="text-sm font-medium">
                                    {displayName}
                                </span>
                            )}
                        </Space>
                    </Button>
                </Dropdown>
            </Space>
        </>
    );
};

export default HeaderRightRender;
