import {
    CheckOutlined,
    DesktopOutlined,
    MoonOutlined,
    ReloadOutlined,
    SunOutlined,
} from '@ant-design/icons';
import {
    Button,
    Col,
    Drawer,
    Flex,
    type GlobalToken,
    Row,
    Segmented,
    Switch,
    Typography,
    theme,
} from 'antd';
import React from 'react';
import type { Appearance } from '@/hooks/use-appearance';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import { BRAND_COLOR_PRESETS } from '@/layouts/admin/theme';
import type {
    LayoutType,
    RadiusPreset,
    XinThemePalette,
} from '@/layouts/admin/typing';

const { useToken } = theme;

interface LayoutOption {
    key: LayoutType;
    title: string;
    description: string;
    render: (token: GlobalToken, palette: XinThemePalette) => React.ReactNode;
}

const MiniHeader: React.FC<{
    token: GlobalToken;
    palette: XinThemePalette;
    navMode?: 'breadcrumb' | 'pills';
    highlightNav?: boolean;
}> = ({ token, palette, navMode = 'breadcrumb', highlightNav = false }) => (
    <div
        className="flex h-3.5 shrink-0 items-center justify-between px-1.5"
        style={{
            background: palette.surfaceBg,
            borderBottom: `1px solid ${palette.borderColor}`,
        }}
    >
        <div className="flex items-center gap-1">
            <span
                className="h-2 w-2 shrink-0 rounded-[2px]"
                style={{ background: token.colorPrimary }}
            />
            {navMode === 'pills' ? (
                <div className="ml-0.5 flex items-center gap-1">
                    <span
                        className="h-1.5 w-4 rounded-full"
                        style={{
                            background: highlightNav
                                ? token.colorPrimary
                                : token.colorFillSecondary,
                        }}
                    />
                    <span
                        className="h-1 w-3 rounded-full"
                        style={{ background: token.colorFillSecondary }}
                    />
                    <span
                        className="h-1 w-2.5 rounded-full"
                        style={{ background: token.colorFillTertiary }}
                    />
                </div>
            ) : (
                <span
                    className="h-1 w-4 rounded-full"
                    style={{ background: token.colorFillSecondary }}
                />
            )}
        </div>
        <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: token.colorFillSecondary }}
        />
    </div>
);

const MiniContentCanvas: React.FC<{
    token: GlobalToken;
    palette: XinThemePalette;
    columns?: 2 | 3;
}> = ({ token, palette, columns = 2 }) => (
    <div className="flex-1 p-1.5">
        <div
            className="flex h-full w-full flex-col gap-1 rounded-[3px] p-1"
            style={{
                background: palette.surfaceBg,
                border: `1px solid ${palette.borderColor}`,
            }}
        >
            <div className="flex gap-1">
                {Array.from({ length: columns }).map((_, index) => (
                    <div
                        key={index}
                        className="h-2.5 flex-1 rounded-[2px]"
                        style={{
                            background:
                                index === 0
                                    ? token.colorFillTertiary
                                    : token.colorFillQuaternary,
                        }}
                    />
                ))}
            </div>
            <div
                className="flex-1 rounded-[2px]"
                style={{ background: token.colorFillQuaternary }}
            />
        </div>
    </div>
);

const MiniSiderMenu: React.FC<{
    token: GlobalToken;
    palette: XinThemePalette;
    widthClass: string;
    itemsCount?: number;
}> = ({ token, palette, widthClass, itemsCount = 4 }) => (
    <div
        className={`flex shrink-0 flex-col gap-1 p-1 ${widthClass}`}
        style={{
            background: palette.surfaceBg,
            borderRight: `1px solid ${palette.borderColor}`,
        }}
    >
        <div
            className="flex items-center gap-0.5 rounded-[2px] px-0.5 py-[2px]"
            style={{ background: token.colorPrimaryBg }}
        >
            <span
                className="h-1.5 w-1 shrink-0 rounded-[1px]"
                style={{ background: token.colorPrimary }}
            />
            <span
                className="h-1 flex-1 rounded-full"
                style={{ background: token.colorPrimary, opacity: 0.78 }}
            />
        </div>
        {Array.from({ length: itemsCount - 1 }).map((_, index) => (
            <span
                key={index}
                className="h-1 rounded-full"
                style={{
                    width: index === 0 ? '88%' : index === 1 ? '70%' : '56%',
                    background: token.colorFillSecondary,
                }}
            />
        ))}
    </div>
);

const LAYOUT_OPTIONS: LayoutOption[] = [
    {
        key: 'side',
        title: '侧边菜单',
        description: '经典左侧导航',
        render: (token, palette) => (
            <div className="flex h-full flex-col">
                <MiniHeader token={token} palette={palette} />
                <div className="flex min-h-0 flex-1">
                    <MiniSiderMenu
                        token={token}
                        palette={palette}
                        widthClass="w-7"
                    />
                    <MiniContentCanvas token={token} palette={palette} />
                </div>
            </div>
        ),
    },
    {
        key: 'top',
        title: '顶部菜单',
        description: '宽屏水平导航',
        render: (token, palette) => (
            <div className="flex h-full flex-col">
                <MiniHeader
                    token={token}
                    palette={palette}
                    navMode="pills"
                    highlightNav
                />
                <div className="flex min-h-0 flex-1">
                    <MiniContentCanvas
                        token={token}
                        palette={palette}
                        columns={3}
                    />
                </div>
            </div>
        ),
    },
    {
        key: 'mix',
        title: '混合菜单',
        description: '顶侧联动导航',
        render: (token, palette) => (
            <div className="flex h-full flex-col">
                <MiniHeader
                    token={token}
                    palette={palette}
                    navMode="pills"
                    highlightNav
                />
                <div className="flex min-h-0 flex-1">
                    <MiniSiderMenu
                        token={token}
                        palette={palette}
                        widthClass="w-7"
                        itemsCount={3}
                    />
                    <MiniContentCanvas token={token} palette={palette} />
                </div>
            </div>
        ),
    },
    {
        key: 'columns',
        title: '双栏菜单',
        description: '图标栏 + 子菜单',
        render: (token, palette) => (
            <div className="flex h-full flex-col">
                <MiniHeader token={token} palette={palette} />
                <div className="flex min-h-0 flex-1">
                    <div
                        className="flex w-3.5 shrink-0 flex-col items-center gap-1 py-1"
                        style={{
                            background: palette.surfaceBg,
                            borderRight: `1px solid ${palette.borderColor}`,
                        }}
                    >
                        <span
                            className="h-2 w-2 rounded-[2px]"
                            style={{ background: token.colorPrimary }}
                        />
                        <span
                            className="h-2 w-2 rounded-[2px]"
                            style={{ background: token.colorFillSecondary }}
                        />
                        <span
                            className="h-2 w-2 rounded-[2px]"
                            style={{ background: token.colorFillTertiary }}
                        />
                    </div>
                    <MiniSiderMenu
                        token={token}
                        palette={palette}
                        widthClass="w-5"
                        itemsCount={3}
                    />
                    <MiniContentCanvas token={token} palette={palette} />
                </div>
            </div>
        ),
    },
];

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => (
    <Typography.Text
        type="secondary"
        className="mb-2.5 block text-xs font-medium tracking-wider uppercase"
    >
        {children}
    </Typography.Text>
);

const SettingDrawer: React.FC = () => {
    const { token } = useToken();
    const {
        appearance,
        updateAppearance,
        preferences,
        updatePreferences,
        resetPreferences,
        palette,
        settingOpen,
        setSettingOpen,
    } = useAdminLayout();

    const primaryCheckColor =
        palette.isDark && token.colorPrimary.toLowerCase() === '#e4e4e7'
            ? '#09090b'
            : '#ffffff';

    return (
        <Drawer
            title={
                <Flex align="center" gap={8}>
                    <span>外观与布局</span>
                    <Typography.Text
                        type="secondary"
                        className="text-xs font-normal"
                    >
                        XinAdmin V3
                    </Typography.Text>
                </Flex>
            }
            placement="right"
            width={340}
            open={settingOpen}
            onClose={() => setSettingOpen(false)}
            footer={
                <Button
                    block
                    icon={<ReloadOutlined />}
                    onClick={resetPreferences}
                >
                    恢复默认约定
                </Button>
            }
        >
            <Flex vertical gap={24}>
                {/* 1. 外观模式（与全站 useAppearance 同步） */}
                <div>
                    <SectionTitle>外观模式</SectionTitle>
                    <Segmented<Appearance>
                        block
                        value={appearance}
                        onChange={(val) => updateAppearance(val)}
                        options={[
                            {
                                value: 'light',
                                label: '浅色',
                                icon: <SunOutlined />,
                            },
                            {
                                value: 'dark',
                                label: '暗黑',
                                icon: <MoonOutlined />,
                            },
                            {
                                value: 'system',
                                label: '系统',
                                icon: <DesktopOutlined />,
                            },
                        ]}
                    />
                </div>

                {/* 2. 四种布局模式 */}
                <div>
                    <SectionTitle>导航布局</SectionTitle>
                    <div
                        className="grid grid-cols-2 gap-3"
                        role="radiogroup"
                        aria-label="导航布局"
                    >
                        {LAYOUT_OPTIONS.map(
                            ({ key, title, description, render }) => {
                                const active = preferences.layout === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        onClick={() =>
                                            updatePreferences({ layout: key })
                                        }
                                        className="group flex w-full cursor-pointer flex-col gap-2 p-2 text-left transition-all duration-200 outline-none hover:-translate-y-0.5 focus-visible:ring-2"
                                        style={{
                                            borderRadius: token.borderRadiusLG,
                                            background: active
                                                ? token.colorPrimaryBg
                                                : palette.bodyBg,
                                            border: active
                                                ? `1.5px solid ${token.colorPrimary}`
                                                : `1.5px solid ${palette.borderColor}`,
                                            boxShadow: active
                                                ? `0 0 0 2px ${token.colorPrimaryBg}`
                                                : 'none',
                                        }}
                                    >
                                        <div
                                            className="h-[74px] w-full overflow-hidden transition-colors duration-200"
                                            style={{
                                                borderRadius: Math.max(
                                                    token.borderRadius - 2,
                                                    4,
                                                ),
                                                background: palette.bodyBg,
                                                border: `1px solid ${
                                                    active
                                                        ? token.colorPrimaryBorder
                                                        : palette.borderColor
                                                }`,
                                            }}
                                        >
                                            {render(token, palette)}
                                        </div>

                                        <div className="flex items-center justify-between gap-1.5 px-0.5">
                                            <div className="min-w-0">
                                                <div
                                                    className="truncate text-xs leading-tight font-semibold transition-colors"
                                                    style={{
                                                        color: active
                                                            ? token.colorPrimary
                                                            : palette.textPrimary,
                                                    }}
                                                >
                                                    {title}
                                                </div>
                                                <div
                                                    className="mt-0.5 truncate text-[11px] leading-tight"
                                                    style={{
                                                        color: palette.textSecondary,
                                                    }}
                                                >
                                                    {description}
                                                </div>
                                            </div>
                                            <span
                                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-all duration-200"
                                                style={
                                                    active
                                                        ? {
                                                              backgroundColor:
                                                                  token.colorPrimary,
                                                              color: primaryCheckColor,
                                                          }
                                                        : {
                                                              border: `1.5px solid ${palette.borderColor}`,
                                                              backgroundColor:
                                                                  'transparent',
                                                          }
                                                }
                                            >
                                                {active && (
                                                    <CheckOutlined className="text-[9px]" />
                                                )}
                                            </span>
                                        </div>
                                    </button>
                                );
                            },
                        )}
                    </div>
                </div>

                {/* 3. 精选品牌色板 */}
                <div>
                    <SectionTitle>品牌主色</SectionTitle>
                    <Row gutter={[8, 8]}>
                        {BRAND_COLOR_PRESETS.map((preset) => {
                            const active =
                                preferences.primaryColor.toLowerCase() ===
                                preset.color.toLowerCase();
                            return (
                                <Col span={12} key={preset.key}>
                                    <div
                                        onClick={() =>
                                            updatePreferences({
                                                primaryColor: preset.color,
                                            })
                                        }
                                        className="flex cursor-pointer items-center justify-between px-2.5 py-2 transition-all"
                                        style={{
                                            borderRadius: token.borderRadius,
                                            background: active
                                                ? token.colorPrimaryBg
                                                : 'transparent',
                                            border: active
                                                ? `1px solid ${token.colorPrimary}`
                                                : `1px solid ${palette.borderColor}`,
                                        }}
                                    >
                                        <Flex align="center" gap={8}>
                                            <span
                                                className="inline-block h-3.5 w-3.5 shrink-0 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        preset.color,
                                                }}
                                            />
                                            <span className="text-xs">
                                                {preset.name}
                                            </span>
                                        </Flex>
                                        {active && (
                                            <CheckOutlined
                                                className="text-[11px]"
                                                style={{
                                                    color: token.colorPrimary,
                                                }}
                                            />
                                        )}
                                    </div>
                                </Col>
                            );
                        })}
                    </Row>
                </div>

                {/* 4. 语义化圆角 */}
                <div>
                    <SectionTitle>圆角风格</SectionTitle>
                    <Segmented<RadiusPreset>
                        block
                        value={preferences.radius}
                        onChange={(val) => updatePreferences({ radius: val })}
                        options={[
                            { value: 'sharp', label: '方正' },
                            { value: 'default', label: '柔和' },
                            { value: 'round', label: '圆润' },
                        ]}
                    />
                </div>

                {/* 5. 界面显示开关 */}
                <div>
                    <SectionTitle>界面偏好</SectionTitle>
                    <div
                        className="flex flex-col gap-3 px-3.5 py-3"
                        style={{
                            borderRadius: token.borderRadiusLG,
                            border: `1px solid ${palette.borderColor}`,
                            background: palette.bodyBg,
                        }}
                    >
                        <Flex justify="space-between" align="center">
                            <div>
                                <div className="text-sm font-medium">
                                    紧凑模式
                                </div>
                                <Typography.Text
                                    type="secondary"
                                    className="text-xs"
                                >
                                    缩小间距与控件高度，适合高密度数据
                                </Typography.Text>
                            </div>
                            <Switch
                                checked={preferences.compact}
                                onChange={(checked) =>
                                    updatePreferences({ compact: checked })
                                }
                            />
                        </Flex>

                        <Flex justify="space-between" align="center">
                            <div>
                                <div className="text-sm font-medium">
                                    显示页脚
                                </div>
                                <Typography.Text
                                    type="secondary"
                                    className="text-xs"
                                >
                                    在内容区域底部展示版权信息
                                </Typography.Text>
                            </div>
                            <Switch
                                checked={preferences.showFooter}
                                onChange={(checked) =>
                                    updatePreferences({ showFooter: checked })
                                }
                            />
                        </Flex>
                    </div>
                </div>
            </Flex>
        </Drawer>
    );
};

export default SettingDrawer;
