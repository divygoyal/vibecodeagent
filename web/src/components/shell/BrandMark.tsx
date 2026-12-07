import { BRAND_NAME } from '@/lib/brand';

/**
 * TrafficClaw mark: an ink tile with the claw slashes and a lime trend line (same shape as before,
 * recoloured for the lime-on-ink brand). The wordmark is the display face, one colour.
 */
export function BrandMark({ size = 24 }: { size?: number }) {
    return (
        <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" fill="none" className="shrink-0">
            <rect width="32" height="32" rx="8" fill="var(--tc-ink)" />
            <g stroke="rgba(255,255,255,0.18)" strokeWidth="2.2" strokeLinecap="round">
                <line x1="8" y1="24" x2="13" y2="9" />
                <line x1="13" y1="24" x2="18" y2="9" />
                <line x1="18" y1="24" x2="23" y2="9" />
            </g>
            <path d="M5 25 L11 19 L17 21 L25 10" stroke="var(--tc-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="25" cy="10" r="1.5" fill="var(--tc-accent)" />
        </svg>
    );
}

export function Wordmark({ className }: { className?: string }) {
    return <span className={className ?? 'font-display text-[17px] leading-none font-extrabold tracking-[-0.03em] text-fg'}>{BRAND_NAME}</span>;
}
