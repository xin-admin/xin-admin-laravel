export type LayoutType = 'side' | 'top' | 'mix' | 'columns';

export type RadiusPreset = 'sharp' | 'default' | 'round';

export interface AdminPreferences {
    /** 4 种导航布局模式 */
    layout: LayoutType;
    /** 精选品牌主色（Hex） */
    primaryColor: string;
    /** 紧凑界面密度 */
    compact: boolean;
    /** 语义化圆角风格 */
    radius: RadiusPreset;
    /** 是否显示底部页脚 */
    showFooter: boolean;
}

export interface XinThemePalette {
    isDark: boolean;
    bodyBg: string;
    surfaceBg: string;
    headerBg: string;
    siderBg: string;
    footerBg: string;
    borderColor: string;
    textPrimary: string;
    textSecondary: string;
    headerHeight: number;
    siderWidth: number;
    columnsRailWidth: number;
    bodyPadding: number;
    borderRadius: number;
}
