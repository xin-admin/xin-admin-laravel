import { theme as antTheme, type ThemeConfig } from 'antd';
import type { ResolvedAppearance } from '@/hooks/use-appearance';
import type {
    AdminPreferences,
    RadiusPreset,
    XinThemePalette,
} from '@/layouts/admin/typing';

export interface BrandColorPreset {
    key: string;
    name: string;
    color: string;
}

/**
 * XinAdmin 品牌色板
 */
export const BRAND_COLOR_PRESETS: BrandColorPreset[] = [
    { key: 'blue', name: '拂晓蓝', color: '#1890ff' },
    { key: 'laravel', name: '朱砂红', color: '#e11d48' },
    { key: 'emerald', name: '翡翠绿', color: '#059669' },
    { key: 'violet', name: '紫罗兰', color: '#7c3aed' },
    { key: 'amber', name: '琥珀橙', color: '#d97706' },
    { key: 'cyan', name: '青碧', color: '#0891b2' },
];

export const RADIUS_VALUES: Record<RadiusPreset, number> = {
    sharp: 4,
    default: 8,
    round: 12,
};

export const DEFAULT_ADMIN_PREFERENCES: AdminPreferences = {
    layout: 'side',
    primaryColor: '#1890ff',
    compact: false,
    radius: 'default',
    showFooter: true,
};

const FONT_FAMILY =
    "'Instrument Sans', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

/**
 * 根据亮/暗模式与极简偏好推导完整表面色板与几何约定
 */
export function resolveXinPalette(
    resolvedAppearance: ResolvedAppearance,
    preferences: AdminPreferences,
): XinThemePalette {
    const isDark = resolvedAppearance === 'dark';
    const borderRadius = RADIUS_VALUES[preferences.radius] ?? 8;

    return {
        isDark,
        bodyBg: isDark ? '#09090b' : '#f8fafc',
        surfaceBg: isDark ? '#111114' : '#ffffff',
        headerBg: isDark
            ? 'rgba(17, 17, 20, 0.82)'
            : 'rgba(255, 255, 255, 0.86)',
        siderBg: isDark ? '#111114' : '#ffffff',
        footerBg: isDark ? '#09090b' : '#f8fafc',
        borderColor: isDark ? '#27272a' : '#e2e8f0',
        textPrimary: isDark ? '#fafafa' : '#0f172a',
        textSecondary: isDark ? '#a1a1aa' : '#64748b',
        headerHeight: preferences.compact ? 50 : 56,
        siderWidth: preferences.compact ? 212 : 228,
        columnsRailWidth: 72,
        bodyPadding: preferences.compact ? 12 : 16,
        borderRadius,
    };
}

/**
 * 生成全站统一的默认 Ant Design 6 ThemeConfig（供前台、认证页、用户中心使用）
 */
export function buildBaseAntdTheme(
    resolvedAppearance: ResolvedAppearance,
): ThemeConfig {
    const palette = resolveXinPalette(
        resolvedAppearance,
        DEFAULT_ADMIN_PREFERENCES,
    );

    return buildXinAntdTheme(
        resolvedAppearance,
        DEFAULT_ADMIN_PREFERENCES,
        palette,
    );
}

/**
 * 生成统一的 Ant Design 6 ThemeConfig
 */
export function buildXinAntdTheme(
    resolvedAppearance: ResolvedAppearance,
    preferences: AdminPreferences,
    palette: XinThemePalette,
): ThemeConfig {
    const isDark = resolvedAppearance === 'dark';

    const algorithms = [
        isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
        ...(preferences.compact ? [antTheme.compactAlgorithm] : []),
    ];

    return {
        algorithm: algorithms,
        token: {
            colorPrimary: preferences.primaryColor,
            colorInfo: preferences.primaryColor,
            colorSuccess: '#10b981',
            colorWarning: '#f59e0b',
            colorError: '#ef4444',
            colorBgBase: isDark ? '#09090b' : '#ffffff',
            colorBgContainer: palette.surfaceBg,
            colorBgElevated: isDark ? '#18181b' : '#ffffff',
            colorBgLayout: palette.bodyBg,
            colorTextBase: palette.textPrimary,
            colorBorder: isDark ? '#27272a' : '#e2e8f0',
            colorBorderSecondary: isDark ? '#1f1f23' : '#f1f5f9',
            borderRadius: palette.borderRadius,
            borderRadiusLG: Math.min(palette.borderRadius + 4, 16),
            fontFamily: FONT_FAMILY,
            boxShadow: isDark
                ? '0 8px 24px rgba(0, 0, 0, 0.45)'
                : '0 4px 16px rgba(15, 23, 42, 0.06)',
            boxShadowSecondary: isDark
                ? '0 4px 12px rgba(0, 0, 0, 0.35)'
                : '0 2px 8px rgba(15, 23, 42, 0.05)',
        },
        components: {
            Layout: {
                headerHeight: palette.headerHeight,
                headerPadding: '0 20px',
                headerBg: 'transparent',
                headerColor: palette.textPrimary,
                bodyBg: palette.bodyBg,
                siderBg: palette.siderBg,
                footerBg: palette.footerBg,
                footerPadding: 0,
            },
            Menu: {
                activeBarBorderWidth: 0,
                activeBarWidth: 0,
                itemBg: 'transparent',
                subMenuItemBg: 'transparent',
                itemBorderRadius: palette.borderRadius,
                itemMarginInline: 8,
                itemMarginBlock: 3,
                itemHeight: preferences.compact ? 34 : 38,
                iconSize: 15,
            },
            Button: {
                primaryShadow: 'none',
                defaultShadow: 'none',
                dangerShadow: 'none',
                fontWeight: 500,
            },
            Card: {
                headerBg: 'transparent',
                headerHeight: 46,
                headerHeightSM: 42,
                headerFontSizeSM: 14,
            },
            Table: {
                headerBg: isDark ? '#18181b' : '#f8fafc',
                headerColor: isDark ? '#d4d4d8' : '#334155',
                headerSplitColor: isDark ? '#27272a' : '#e2e8f0',
                headerBorderRadius: palette.borderRadius,
                borderColor: isDark ? '#232329' : '#edf2f7',
                rowHoverBg: isDark ? '#18181b' : '#f8fafc',
                cellPaddingBlockMD: preferences.compact ? 8 : 11,
                cellPaddingInlineMD: 12,
                cellFontSizeMD: 13,
                cellFontSizeSM: 13,
            },
            Modal: {
                contentBg: isDark ? '#141417' : '#ffffff',
                headerBg: isDark ? '#141417' : '#ffffff',
                titleFontSize: 15,
            },
            Drawer: {
                colorBgElevated: isDark ? '#141417' : '#ffffff',
            },
            Form: {
                itemMarginBottom: preferences.compact ? 14 : 18,
                verticalLabelPadding: '0 0 6px',
            },
        },
    };
}
