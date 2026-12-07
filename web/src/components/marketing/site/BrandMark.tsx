import Link from 'next/link';

import { cn } from '@/lib/cn';
import { BRAND_NAME, isDefaultBrand, LOGO_LIGHT_SRC } from '@/lib/brand';

/**
 * The TrafficClaw mark (claw slashes + trend line): an ink tile with a lime trend line, and a
 * one-colour wordmark in the display face. Other brands (env NEXT_PUBLIC_LOGO_*) keep
 * their own light logo file.
 */
export function BrandIcon({ size = 28, className }: { size?: number; className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 36 36" width={size} height={size} fill="none" className={cn('shrink-0', className)}>
            <rect width="36" height="36" rx="10" fill="var(--tc-ink)" />
            <g stroke="rgba(255,255,255,0.18)" strokeWidth="3" strokeLinecap="round">
                <line x1="10" y1="26" x2="16" y2="10" />
                <line x1="16" y1="26" x2="22" y2="10" />
                <line x1="22" y1="26" x2="28" y2="10" />
            </g>
            <path d="M8 28 L14 22 L20 24 L28 12" stroke="var(--tc-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="28" cy="12" r="2" fill="var(--tc-accent)" />
        </svg>
    );
}

export function BrandMark({ className, href = '/' }: { className?: string; href?: string }) {
    return (
        <Link href={href} className={cn('relative inline-flex items-center gap-2 rounded-control pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1', className)} aria-label={`${BRAND_NAME} home`}>
            {isDefaultBrand() ? (
                <BrandIcon />
            ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={LOGO_LIGHT_SRC} alt="" width={28} height={28} className="size-7" />
            )}
            <span className="font-display text-[21px] leading-none font-extrabold tracking-[-0.035em] text-fg">{BRAND_NAME}</span>
        </Link>
    );
}
