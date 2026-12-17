import { usePage } from '@inertiajs/react';
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import {
    type Appearance,
    type ResolvedAppearance,
    useAppearance,
} from '@/hooks/use-appearance';
import {
    adminMenuItems,
    filterPermittedMenuItems,
    findMenuMatchByUrl,
    type MenuItem,
} from '@/layouts/admin-menu';
import {
    BRAND_COLOR_PRESETS,
    DEFAULT_ADMIN_PREFERENCES,
    resolveXinPalette,
} from '@/layouts/admin/theme';
import type {
    AdminPreferences,
    LayoutType,
    RadiusPreset,
    XinThemePalette,
} from '@/layouts/admin/typing';

const STORAGE_KEY = 'xin-admin-v3-preferences';

const VALID_LAYOUTS: LayoutType[] = ['side', 'top', 'mix', 'columns'];
const VALID_RADIUS: RadiusPreset[] = ['sharp', 'default', 'round'];

function loadPreferences(): AdminPreferences {
    if (typeof window === 'undefined') {
        return DEFAULT_ADMIN_PREFERENCES;
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return DEFAULT_ADMIN_PREFERENCES;
        }
        const parsed = JSON.parse(raw) as Partial<AdminPreferences>;
        const validColors = BRAND_COLOR_PRESETS.map((p) => p.color);

        return {
            layout:
                parsed.layout && VALID_LAYOUTS.includes(parsed.layout)
                    ? parsed.layout
                    : DEFAULT_ADMIN_PREFERENCES.layout,
            primaryColor:
                parsed.primaryColor && validColors.includes(parsed.primaryColor)
                    ? parsed.primaryColor
                    : DEFAULT_ADMIN_PREFERENCES.primaryColor,
            compact:
                typeof parsed.compact === 'boolean'
                    ? parsed.compact
                    : DEFAULT_ADMIN_PREFERENCES.compact,
            radius:
                parsed.radius && VALID_RADIUS.includes(parsed.radius)
                    ? parsed.radius
                    : DEFAULT_ADMIN_PREFERENCES.radius,
            showFooter:
                typeof parsed.showFooter === 'boolean'
                    ? parsed.showFooter
                    : DEFAULT_ADMIN_PREFERENCES.showFooter,
        };
    } catch {
        return DEFAULT_ADMIN_PREFERENCES;
    }
}

interface AdminLayoutContextType {
    menus: MenuItem[];
    currentPath: string;
    appearance: Appearance;
    resolvedAppearance: ResolvedAppearance;
    updateAppearance: (mode: Appearance) => void;
    preferences: AdminPreferences;
    updatePreferences: (patch: Partial<AdminPreferences>) => void;
    resetPreferences: () => void;
    palette: XinThemePalette;
    layout: LayoutType;
    setLayout: (layout: LayoutType) => void;
    settingOpen: boolean;
    setSettingOpen: (open: boolean) => void;
    collapsed: boolean;
    setCollapsed: (collapsed: boolean) => void;
    parentKey: string | undefined;
    setParentKey: (key: string | undefined) => void;
    matchedOpenKeys: string[];
    selectKeys: string[];
    setSelectKeys: (keys: string[]) => void;
}

const AdminLayoutContext = createContext<AdminLayoutContextType | null>(null);

export const AdminLayoutProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const { url } = usePage();
    const { can } = useAdminAuth();
    const { appearance, resolvedAppearance, updateAppearance } =
        useAppearance();
    const currentPath = url.split('?')[0];

    const [preferences, setPreferences] =
        useState<AdminPreferences>(loadPreferences);
    const [settingOpen, setSettingOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [parentKey, setParentKey] = useState<string | undefined>();
    const [matchedOpenKeys, setMatchedOpenKeys] = useState<string[]>([]);
    const [selectKeys, setSelectKeys] = useState<string[]>([]);

    const menus = useMemo(
        () => filterPermittedMenuItems(adminMenuItems, can),
        [can],
    );

    const palette = useMemo(
        () => resolveXinPalette(resolvedAppearance, preferences),
        [resolvedAppearance, preferences],
    );

    useEffect(() => {
        const { selectedKey, openKeys } = findMenuMatchByUrl(
            menus,
            currentPath,
        );

        if (selectedKey) {
            setSelectKeys([selectedKey]);
            setParentKey(openKeys[0] ?? selectedKey);
            setMatchedOpenKeys(openKeys);
        } else if (!parentKey && menus.length > 0) {
            const firstKey =
                'key' in menus[0] && menus[0].key !== undefined
                    ? String(menus[0].key)
                    : undefined;
            setParentKey(firstKey);
        }
    }, [menus, currentPath]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        try {
            window.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(preferences),
            );
        } catch {
            // ignore storage quota errors
        }
    }, [preferences]);

    const updatePreferences = useCallback(
        (patch: Partial<AdminPreferences>) => {
            setPreferences((prev) => ({ ...prev, ...patch }));
        },
        [],
    );

    const setLayout = useCallback((layout: LayoutType) => {
        setPreferences((prev) => ({ ...prev, layout }));
    }, []);

    const resetPreferences = useCallback(() => {
        setPreferences(DEFAULT_ADMIN_PREFERENCES);
        updateAppearance('system');
    }, [updateAppearance]);

    const value = useMemo<AdminLayoutContextType>(
        () => ({
            menus,
            currentPath,
            appearance,
            resolvedAppearance,
            updateAppearance,
            preferences,
            updatePreferences,
            resetPreferences,
            palette,
            layout: preferences.layout,
            setLayout,
            settingOpen,
            setSettingOpen,
            collapsed,
            setCollapsed,
            parentKey,
            setParentKey,
            matchedOpenKeys,
            selectKeys,
            setSelectKeys,
        }),
        [
            menus,
            currentPath,
            appearance,
            resolvedAppearance,
            updateAppearance,
            preferences,
            updatePreferences,
            resetPreferences,
            palette,
            setLayout,
            settingOpen,
            collapsed,
            parentKey,
            matchedOpenKeys,
            selectKeys,
        ],
    );

    return (
        <AdminLayoutContext.Provider value={value}>
            {children}
        </AdminLayoutContext.Provider>
    );
};

export function useAdminLayout(): AdminLayoutContextType {
    const ctx = useContext(AdminLayoutContext);
    if (!ctx) {
        throw new Error(
            'useAdminLayout must be used within AdminLayoutProvider',
        );
    }
    return ctx;
}
