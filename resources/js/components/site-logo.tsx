import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import defaultLogo from '@/assets/logo.svg';
import { useSiteConfig } from '@/hooks/use-site-config';

export type SiteLogoProps = {
    src?: string;
    alt?: string;
    size?: number;
    className?: string;
    style?: CSSProperties;
};

export default function SiteLogo({
    src,
    alt,
    size = 32,
    className,
    style,
}: SiteLogoProps) {
    const siteConfig = useSiteConfig();
    const resolvedSrc = (src ?? siteConfig.logo).trim();
    const resolvedAlt = alt ?? siteConfig.title;
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    useEffect(() => {
        setFailedSrc(null);
    }, [resolvedSrc]);

    const imageSrc =
        resolvedSrc !== '' && failedSrc !== resolvedSrc
            ? resolvedSrc
            : defaultLogo;

    return (
        <img
            src={imageSrc}
            alt={resolvedAlt}
            className={className}
            style={{
                width: size,
                height: size,
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
                ...style,
            }}
            onError={() => {
                if (resolvedSrc !== '' && failedSrc !== resolvedSrc) {
                    setFailedSrc(resolvedSrc);
                }
            }}
        />
    );
}
