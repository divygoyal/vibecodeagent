import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui';
import { ConnectGoogleButton } from '../site/ConnectGoogleButton';

/** The one sign-up label, everywhere (also ConnectGoogleButton's default and the demo bar's wording). */
export const PRIMARY_CTA = 'Connect Google — it\'s free';
export const SECONDARY_CTA = 'Explore the live demo';
/** The second way in: list a site you own on the public leaderboard (it signs in with Google first). */
export const LIST_CTA = 'Add your site to the leaderboard';

/** Pill-shaped "works with" chip: a product mark and its plain name. */
export function LogoChip({ mark, label, className }: { mark: ReactNode; label: string; className?: string }) {
    return (
        <li className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 text-body-sm font-medium whitespace-nowrap text-fg-secondary shadow-xs ${className ?? ''}`}>
            {mark}
            {label}
        </li>
    );
}

/**
 * Hero copy block, left-aligned: a "live" pill that opens the leaderboard, the H1 with a rising marker under the
 * last two words (the logo's trend line again), one paragraph, and the two ways in: Connect Google (the lime
 * button) and "Add your site". The working window follows it (HeroDemo, page.tsx).
 */
export function HeroCopy() {
    return (
        <div className="relative mx-auto max-w-[1200px] px-4 pt-10 md:px-6 md:pt-[52px]">
            <Link
                href="/leaderboard"
                className="group inline-flex h-[34px] max-w-full items-center gap-2.5 rounded-full border border-border-subtle bg-surface py-1 pr-3.5 pl-[5px] text-body-sm font-semibold text-fg-secondary transition-colors duration-120 hover:border-border hover:text-fg"
            >
                <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[var(--tc-gray-900)] px-2.5 text-[10.5px] leading-none font-extrabold tracking-[0.14em] text-[var(--tc-lime-300)]">
                    <span aria-hidden className="size-[7px] rounded-full bg-[var(--tc-lime-300)]" />
                    LIVE
                </span>
                <span className="truncate">A public leaderboard of verified traffic</span>
                <ArrowRight aria-hidden size={14} strokeWidth={2} className="shrink-0 transition-transform duration-120 group-hover:translate-x-0.5" />
            </Link>
            <h1 className="mt-[18px] font-display text-[clamp(2.375rem,5.8vw,5rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-fg">
                <span className="block">All your sites. One screen.</span>
                <span className="block">
                    One switch to{' '}
                    <span className="relative isolate inline-block font-extrabold">
                        go public.
                        <svg aria-hidden viewBox="0 0 300 24" preserveAspectRatio="none" className="absolute bottom-[0.04em] -left-[1%] -z-10 h-[0.46em] w-full overflow-visible dark:opacity-35">
                            <path d="M3 19 C 45 17, 70 21, 110 14 S 170 15, 205 9 S 265 9, 297 4" fill="none" stroke="var(--tc-accent)" strokeWidth="17" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="max-sm:[stroke-width:11]" />
                        </svg>
                    </span>
                </span>
            </h1>
            <div className="mt-6 grid grid-cols-1 items-end gap-x-11 gap-y-6 xl:grid-cols-[minmax(0,1fr)_auto]">
                <p className="max-w-[62ch] text-pretty text-[17.5px] leading-[1.55] text-fg-secondary">
                    Connect Google once and every site you own shows up on one screen, and inside Claude or ChatGPT.{' '}
                    <strong className="font-bold text-fg">Flip one switch to list a site on the public leaderboard, with a dofollow link and a badge.</strong>
                </p>
                <div>
                    <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
                        <ConnectGoogleButton size="xl" variant="accent" mark label={PRIMARY_CTA} />
                        <Button asChild variant="secondary" size="xl" trailingIcon={<ArrowRight aria-hidden size={18} strokeWidth={2} />}>
                            <Link href="/leaderboard/join">{LIST_CTA}</Link>
                        </Button>
                    </div>
                    <p className="mt-2.5 text-body-sm text-fg-muted">
                        Works with Google Analytics and Search Console.{' '}
                        <Link href="/security" className="tap-area underline decoration-border-strong decoration-dotted underline-offset-4 hover:text-fg hover:decoration-solid">Read-only</Link>, nothing to install.
                    </p>
                </div>
            </div>
        </div>
    );
}
