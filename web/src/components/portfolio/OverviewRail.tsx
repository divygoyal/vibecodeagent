'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Favicon, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { fmtCompact, fmtFull } from '@/lib/format';
import type { MyEntry } from '@/lib/leaderboard/types';
import type { PortfolioLive } from '@/lib/portfolio/live';
import type { PortfolioSite } from '@/lib/portfolio/types';
import './overview.css';

const digits = (s: string | null | undefined): string => (s ?? '').replace(/\D/g, '');

export interface LiveNowCardProps {
    /** The sites the numbers cover (the request's own list, most users first). */
    sites: PortfolioSite[];
    /** Sites with Analytics in the portfolio (to say when the panel covers only the largest). */
    siteCount: number;
    live: PortfolioLive | undefined;
    loading: boolean;
    hrefFor: (site: { slug: string }) => string;
    onOpen?: (site: PortfolioSite) => void;
    className?: string;
}

/**
 * Who is on the owner's sites: Analytics' active users over the last 30 minutes, added up across the sites, with one
 * bar per minute and the busiest sites. Refreshed about once a minute by the page.
 */
export function LiveNowCard({ sites, siteCount, live, loading, hrefFor, onOpen, className }: LiveNowCardProps) {
    const bySite = new Map((live?.sites ?? []).map((s) => [s.property, s.activeUsers]));
    const rows = sites
        .map((site) => ({ site, users: bySite.get(digits(site.ga4?.propertyId || site.ga4?.property)) ?? null }))
        .filter((r): r is { site: PortfolioSite; users: number } => r.users !== null)
        .sort((a, b) => b.users - a.users)
        .slice(0, 5);
    const bars = live?.perMinute ?? [];
    const peak = Math.max(...bars, 1);
    const unavailable = !loading && (!live || live.total === null);
    return (
        <section aria-label="Live visitors" className={cn('rounded-[24px] border border-border-subtle bg-surface p-[18px] shadow-card', className)}>
            <div className="flex items-center justify-between gap-2.5">
                <h2 className="text-title text-fg">Live now</h2>
                <span className="inline-flex h-6 items-center gap-[7px] rounded-full bg-[var(--tc-gray-900)] px-2.5 text-[10.5px] leading-none font-extrabold tracking-[0.14em] text-[var(--tc-lime-300)]">
                    <i aria-hidden className="pf-pulse" />
                    LIVE
                </span>
            </div>
            <div className="mt-3.5" aria-live="polite">
                {loading && !live ? (
                    <Skeleton className="h-11 w-24" delay={0} />
                ) : (
                    <b className="block text-[44px] leading-none font-extrabold tracking-[-0.05em] text-fg tabular-nums">{unavailable ? '–' : fmtFull(live?.total)}</b>
                )}
                <span className="mt-1.5 block text-body-sm text-fg-muted">
                    {unavailable ? 'Live numbers are not available right now.' : 'visitors on your sites in the last 30 minutes'}
                </span>
            </div>
            {bars.length ? (
                <>
                    <div className="pf-bars mt-4" aria-hidden>
                        {bars.map((v, i) => <i key={i} style={{ height: `${Math.max(6, Math.round((v / peak) * 100))}%` }} />)}
                    </div>
                    <div aria-hidden className="mt-1.5 flex justify-between text-[10.5px] leading-none font-semibold tracking-[0.08em] text-fg-muted uppercase">
                        <span>30 min ago</span>
                        <span>now</span>
                    </div>
                </>
            ) : loading && !live ? (
                <Skeleton className="mt-4 h-14 w-full" delay={0} />
            ) : null}
            {rows.length ? (
                <ul className="mt-3.5">
                    {rows.map(({ site, users }) => (
                        <li key={site.key} className="border-t border-border-subtle">
                            <Link href={hrefFor(site)} prefetch={false} onClick={() => onOpen?.(site)} className="flex items-center gap-2.5 py-2 text-body transition-colors duration-120 hover:text-fg">
                                <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-subtle"><Favicon host={site.host || site.label} size={16} /></span>
                                <span className="min-w-0 flex-1 truncate font-bold text-fg">{site.label}</span>
                                <b className="font-mono text-[13.5px] leading-none font-semibold text-fg tabular-nums">{fmtFull(users)}</b>
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : null}
            {siteCount > sites.length && !unavailable ? (
                <p className="mt-2 text-meta text-fg-muted">Your {sites.length} largest sites of {siteCount}.</p>
            ) : null}
        </section>
    );
}

export interface LeaderboardCardProps {
    /** The owner's listings; undefined while they load. */
    entries: readonly MyEntry[] | undefined;
    loading: boolean;
    className?: string;
}

/** The black card: which of the owner's sites are on the public leaderboard, with their rank. */
export function LeaderboardCard({ entries, loading, className }: LeaderboardCardProps) {
    const published = (entries ?? []).filter((e) => !e.is_paused && e.is_active);
    return (
        <section aria-label="Your sites on the public leaderboard" className={cn('flex flex-col rounded-[24px] bg-ink p-[18px] text-ink-fg', className)}>
            <p className="text-[10.5px] leading-tight font-bold tracking-[0.14em] text-ink-fg-3 uppercase">Public</p>
            <h2 className="mt-1.5 text-title text-white">On the leaderboard</h2>
            {loading && !entries ? (
                <Skeleton className="my-3.5 h-12 w-full bg-white/10!" delay={0} />
            ) : published.length ? (
                <ul className="mt-2.5 mb-3.5">
                    {published.map((e) => {
                        const visitors = e.stats?.['28d']?.visitors;
                        return (
                            <li key={e.id} className="flex items-center gap-2.5 border-t border-ink-line py-[9px] first:border-t-0">
                                <span className="shrink-0 rounded-[10px] bg-accent px-[9px] py-1.5 font-mono text-[13px] leading-none font-bold text-accent-fg">
                                    {e.verification.ranked && e.rank.rank ? `#${e.rank.rank}` : '…'}
                                </span>
                                <span className="min-w-0">
                                    <b className="block truncate text-body font-bold text-white">{e.startup_name}</b>
                                    <span className="block truncate text-meta text-ink-fg-2">
                                        {e.verification.ranked
                                            ? `${typeof visitors === 'number' ? `${fmtCompact(visitors)} visitors · ` : ''}dofollow link on`
                                            : 'Waiting for the ownership check'}
                                    </span>
                                </span>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="mt-2.5 mb-3.5 text-body-sm leading-normal text-ink-fg-2">
                    None of your sites is public yet. Flip a switch in Your sites and it gets a rank, a dofollow link and a live badge.
                </p>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-2">
                <Link href="/leaderboard" target="_blank" className="pf-btn pf-btn-accent">
                    See the leaderboard
                    <ArrowRight aria-hidden size={16} strokeWidth={2} />
                </Link>
                {entries?.length ? <Link href="/dashboard/leaderboard" className="pf-btn pf-btn-ghost">Manage</Link> : null}
            </div>
        </section>
    );
}
