import { usePage } from '@inertiajs/react';
import { useMemo } from 'react';
import type { SiteWebConfig } from '@/types';

const DEFAULT_SITE_TITLE = import.meta.env.VITE_APP_NAME || 'XinAdmin';

export function useSiteConfig(): SiteWebConfig {
    const { name, siteConfig } = usePage().props;

    return useMemo(() => {
        const title =
            (typeof siteConfig?.title === 'string' &&
                siteConfig.title.trim()) ||
            (typeof name === 'string' && name.trim()) ||
            DEFAULT_SITE_TITLE;
        const logo =
            typeof siteConfig?.logo === 'string' ? siteConfig.logo.trim() : '';
        const subtitle =
            typeof siteConfig?.subtitle === 'string'
                ? siteConfig.subtitle.trim()
                : '';
        const describe =
            typeof siteConfig?.describe === 'string'
                ? siteConfig.describe.trim()
                : '';

        return {
            ...siteConfig,
            title,
            logo,
            subtitle,
            describe,
        };
    }, [name, siteConfig]);
}
