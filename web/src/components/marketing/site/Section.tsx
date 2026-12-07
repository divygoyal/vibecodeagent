import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

/** Page section with the marketing rhythm: py-24 desktop / py-16 mobile, 1200px content (DESIGN 5.16). */
export function Section({
    id,
    tone = 'canvas',
    className,
    innerClassName,
    children,
    labelledBy,
}: {
    id?: string;
    tone?: 'canvas' | 'surface';
    className?: string;
    innerClassName?: string;
    children: ReactNode;
    labelledBy?: string;
}) {
    return (
        <section
            id={id}
            aria-labelledby={labelledBy}
            className={cn('scroll-mt-20 py-16 md:py-24', tone === 'surface' ? 'border-y border-border-subtle bg-surface' : 'bg-canvas', className)}
        >
            <div className={cn('mx-auto max-w-[1200px] px-4 md:px-6', innerClassName)}>{children}</div>
        </section>
    );
}

/**
 * Eyebrow + section title (display-sm) + lead description. The eyebrow is small
 * spaced capitals in the muted text colour: one eyebrow style on every marketing
 * page, no pill above every heading.
 */
export function SectionHeading({
    id,
    eyebrow,
    title,
    description,
    align = 'left',
    as: H = 'h2',
    className,
}: {
    id?: string;
    eyebrow?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    align?: 'left' | 'center';
    as?: 'h1' | 'h2';
    className?: string;
}) {
    return (
        <div className={cn(align === 'center' ? 'mx-auto max-w-[720px] text-center' : 'max-w-[720px]', className)}>
            {eyebrow ? <p className="mb-3 text-[11px] leading-4 font-bold tracking-[0.15em] text-fg-muted uppercase">{eyebrow}</p> : null}
            <H id={id} className={cn('text-balance text-fg', H === 'h1' ? 'text-display-sm md:text-display' : 'text-[1.875rem] leading-9 font-semibold tracking-[-0.025em] md:text-display-sm')}>
                {title}
            </H>
            {description ? (
                <p className={cn('mt-4 text-pretty text-lead text-fg-secondary', align === 'center' ? 'mx-auto max-w-[640px]' : 'max-w-[640px]')}>{description}</p>
            ) : null}
        </div>
    );
}

/** A thin ink frame around real product UI: no browser chrome, just an even bezel (the address is read out only). */
export function BrowserFrame({ url, children, className, bodyClassName }: { url: string; children: ReactNode; className?: string; bodyClassName?: string }) {
    return (
        <div className={cn('rounded-panel bg-ink p-2 shadow-frame md:p-3', className)}>
            <span className="sr-only">{url}</span>
            <div className={cn('overflow-hidden rounded-[20px] bg-canvas', bodyClassName)}>{children}</div>
        </div>
    );
}
