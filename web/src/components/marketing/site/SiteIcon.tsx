import { Favicon, type FaviconSize } from '@/components/ui';
import { DemoLogo, isDemoHost } from '@/components/ui/DemoLogo';
import { cn } from '@/lib/cn';

/**
 * Favicon for real hosts; for the demo's reserved `.example` hosts the site's
 * drawn logo straight away (ui/DemoLogo), so demo pages make no favicon
 * requests at all.
 */
export function SiteIcon({ host, size = 20, className }: { host: string; size?: FaviconSize; className?: string }) {
    if (isDemoHost(host)) return <DemoLogo host={host} size={size} className={cn('shrink-0', className)} />;
    return <Favicon host={host} size={size} className={className} />;
}
