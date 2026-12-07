import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { cn } from '@/lib/cn';
import { ConnectGoogleButton } from './ConnectGoogleButton';

/**
 * The closing block: an ink panel with a faint lime glow and the lime Connect Google button (in dark mode the
 * ink token is a raised dark surface, so it still reads as a panel).
 */
export function FinalCta({
    title = 'See every site you own on one screen.',
    description = <>Connect Google once. <span className="whitespace-nowrap">Read-only</span>, nothing to install, no card, no site limit.</>,
    secondary = { href: '/demo', label: 'See the live demo' },
    primaryLabel,
    className,
}: {
    title?: string;
    description?: ReactNode;
    /** The outline link next to Connect Google (the demo page points elsewhere). */
    secondary?: { href: string; label: string };
    /** Label of the Google button (default: ConnectGoogleButton's own). */
    primaryLabel?: string;
    /** Extra classes on the section (e.g. less top padding after a section that already ends with air). */
    className?: string;
}) {
    return (
        <section aria-labelledby="final-cta-title" className={cn('bg-canvas py-16 md:py-24', className)}>
            <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                <div className="rounded-[30px] bg-[radial-gradient(60%_120%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_16%,transparent)_0%,transparent_60%)] bg-ink px-6 py-12 text-center text-ink-fg md:p-16">
                    <h2 id="final-cta-title" className="mx-auto max-w-[720px] text-balance text-[1.875rem] leading-9 font-semibold tracking-[-0.045em] text-white md:text-display-sm">
                        {title}
                    </h2>
                    <p className="mx-auto mt-4 max-w-[640px] text-balance text-lead text-ink-fg-2">{description}</p>
                    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                        <ConnectGoogleButton
                            size="xl"
                            variant="accent"
                            mark
                            label={primaryLabel}
                            className="w-full sm:w-auto"
                        />
                        <Link
                            href={secondary.href}
                            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-white/8 px-5 text-[15px] font-extrabold text-ink-fg ring-1 ring-white/15 transition-colors duration-120 hover:bg-white/14 sm:w-auto"
                        >
                            {secondary.label}
                            <ArrowRight aria-hidden size={18} strokeWidth={1.75} />
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
