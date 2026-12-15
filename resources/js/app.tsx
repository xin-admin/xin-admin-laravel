import { createInertiaApp, router } from '@inertiajs/react';
import { configureEcho } from '@laravel/echo-react';
import { App as AntdApp, ConfigProvider, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { type ReactNode, useEffect } from 'react';
import { initializeTheme, useAppearance } from '@/hooks/use-appearance';
import { useFlashToast } from '@/hooks/use-flash-toast';
import AdminAuthLayout from '@/layouts/admin-auth-layout';
import AdminLayout from '@/layouts/admin-layout';
import AppAuthLayout from '@/layouts/app-auth-layout';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import type { SiteWebConfig } from '@/types';

if (import.meta.env.VITE_REVERB_APP_KEY) {
    configureEcho({
        broadcaster: 'reverb',
    });
} else {
    configureEcho({
        broadcaster: 'null',
    });
}

const fallbackAppName = import.meta.env.VITE_APP_NAME || 'XinAdmin';
let currentSiteTitle = fallbackAppName;
let currentPageTitle = '';

function resolveSiteTitle(
    siteConfig?: Partial<SiteWebConfig>,
    fallbackName?: unknown,
): string {
    if (typeof siteConfig?.title === 'string' && siteConfig.title.trim()) {
        return siteConfig.title.trim();
    }

    if (typeof fallbackName === 'string' && fallbackName.trim()) {
        return fallbackName.trim();
    }

    return fallbackAppName;
}

function syncDocumentHead(
    siteConfig?: Partial<SiteWebConfig>,
    fallbackName?: unknown,
): void {
    const nextTitle = resolveSiteTitle(siteConfig, fallbackName);
    const titleChanged = nextTitle !== currentSiteTitle;
    currentSiteTitle = nextTitle;

    if (typeof document === 'undefined') {
        return;
    }

    if (titleChanged) {
        document.title = currentPageTitle
            ? `${currentPageTitle} - ${currentSiteTitle}`
            : currentSiteTitle;
    }

    const logo =
        typeof siteConfig?.logo === 'string' ? siteConfig.logo.trim() : '';
    const faviconHref = logo || '/favicon.ico';
    let iconLink = document.querySelector<HTMLLinkElement>(
        'link[rel="icon"]:not([type="image/svg+xml"])',
    );
    if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
    }
    if (iconLink.getAttribute('href') !== faviconHref) {
        iconLink.setAttribute('href', faviconHref);
    }

    const svgIconLink = document.querySelector<HTMLLinkElement>(
        'link[rel="icon"][type="image/svg+xml"]',
    );
    if (logo && svgIconLink) {
        svgIconLink.remove();
    }

    const appleIconLink = document.querySelector<HTMLLinkElement>(
        'link[rel="apple-touch-icon"]',
    );
    const appleHref = logo || '/apple-touch-icon.png';
    if (appleIconLink && appleIconLink.getAttribute('href') !== appleHref) {
        appleIconLink.setAttribute('href', appleHref);
    }

    const describe =
        typeof siteConfig?.describe === 'string'
            ? siteConfig.describe.trim()
            : '';
    let metaDescription = document.querySelector<HTMLMetaElement>(
        'meta[name="description"]',
    );
    if (describe) {
        if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.name = 'description';
            document.head.appendChild(metaDescription);
        }
        if (metaDescription.content !== describe) {
            metaDescription.content = describe;
        }
    } else if (metaDescription) {
        metaDescription.remove();
    }
}

function FlashToastListener() {
    useFlashToast();

    return null;
}

function SiteHeadSync({
    initialSiteConfig,
    initialName,
}: {
    initialSiteConfig?: Partial<SiteWebConfig>;
    initialName?: unknown;
}) {
    useEffect(() => {
        syncDocumentHead(initialSiteConfig, initialName);

        const handlePageEvent = (event: Event) => {
            const pageProps = (
                event as CustomEvent<{
                    page?: {
                        props?: {
                            siteConfig?: Partial<SiteWebConfig>;
                            name?: unknown;
                        };
                    };
                }>
            ).detail?.page?.props;

            if (pageProps) {
                syncDocumentHead(pageProps.siteConfig, pageProps.name);
            }
        };

        const removeNavigate = router.on('navigate', handlePageEvent);
        const removeSuccess = router.on('success', handlePageEvent);

        return () => {
            removeNavigate();
            removeSuccess();
        };
    }, [initialSiteConfig, initialName]);

    return null;
}

function AntdProvider({
    children,
    initialSiteConfig,
    initialName,
}: {
    children: ReactNode;
    initialSiteConfig?: Partial<SiteWebConfig>;
    initialName?: unknown;
}) {
    const { resolvedAppearance } = useAppearance();

    return (
        <ConfigProvider
            locale={zhCN}
            theme={{
                algorithm:
                    resolvedAppearance === 'dark'
                        ? theme.darkAlgorithm
                        : theme.defaultAlgorithm,
            }}
        >
            <AntdApp>
                <FlashToastListener />
                <SiteHeadSync
                    initialSiteConfig={initialSiteConfig}
                    initialName={initialName}
                />
                {children}
            </AntdApp>
        </ConfigProvider>
    );
}

void createInertiaApp({
    title: (title) => {
        currentPageTitle = title;

        return title ? `${title} - ${currentSiteTitle}` : currentSiteTitle;
    },
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
                return null;
            case name.startsWith('app/auth/'):
                return AppAuthLayout;
            case name.startsWith('admin/auth/'):
                return AdminAuthLayout;
            case name.startsWith('app/settings/'):
                return [AppLayout, SettingsLayout];
            case name.startsWith('admin/'):
                return AdminLayout;
            case name.startsWith('app/'):
                return AppLayout;
            default:
                return null;
        }
    },
    strictMode: true,
    withApp(app, { page }) {
        const siteConfig = page.props.siteConfig as
            | Partial<SiteWebConfig>
            | undefined;
        currentSiteTitle = resolveSiteTitle(siteConfig, page.props.name);

        return (
            <AntdProvider
                initialSiteConfig={siteConfig}
                initialName={page.props.name}
            >
                {app}
            </AntdProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
