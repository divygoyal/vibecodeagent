'use client';

import Link from 'next/link';
import { memo, type MouseEvent, type ReactNode } from 'react';
import { ArrowRight, Star } from 'lucide-react';

import { Favicon, MetricDelta, Skeleton, Tooltip } from '@/components/ui';
import { Sparkline } from '@/components/charts';
import { cn } from '@/lib/cn';
import type { MyEntry } from '@/lib/leaderboard/types';
import { fmtMetric, METRICS, type MetricKey } from '@/lib/metrics';
import { isListed, listingOf, type SiteListing } from '@/lib/portfolio/live';
import type { PortfolioSite } from '@/lib/portfolio/types';
import { alertChipText, VariantChip, type CardView } from './SiteCard';
import { SiteMenu, type SiteMenuActions } from './SiteMenu';
import { SiteStatusPill } from './SiteStatusPill';
import './overview.css';

interface CellData {
    metric: MetricKey;
    value: number | null | undefined;
    previous: number | null | undefined;
    loading?: boolean;
    approx?: boolean;
}

/** The two numbers a row leads with: the view's own source first, the paired source second. */
function rowCells(site: PortfolioSite, view: CardView, usersPending?: boolean): [CellData | null, CellData | null] {
    const s = site.search;
    const t = site.traffic;
    const clicks: CellData | null = s ? { metric: 'clicks', value: s.cur.clicks, previous: s.prev?.clicks } : null;
    const impressions: CellData | null = s ? { metric: 'impressions', value: s.cur.impressions, previous: s.prev?.impressions } : null;
    const users: CellData | null = t ? { metric: 'users', value: t.cur.users, previous: t.prev?.users, loading: usersPending && !t.cur.usersExact, approx: !usersPending && !t.cur.usersExact } : null;
    const sessions: CellData | null = t ? { metric: 'sessions', value: t.cur.sessions, previous: t.prev?.sessions } : null;
    if (view === 'traffic') return [users ?? clicks, users ? sessions : impressions];
    return [clicks ?? users, clicks ? users ?? impressions : sessions];
}

function Cell({ cell }: { cell: CellData | null }) {
    if (!cell) return null;
    return (
        <span className="block min-w-0">
            {cell.loading ? (
                <Skeleton className="h-4 w-12" delay={0} />
            ) : (
                <b className="block text-[15.5px] leading-tight font-extrabold tracking-[-0.03em] text-fg tabular-nums" title={cell.approx ? 'An estimate: daily users added up, higher than the exact count' : undefined}>
                    {cell.approx ? <span aria-hidden className="text-fg-muted">≈</span> : null}
                    {fmtMetric(cell.metric, cell.value, { compact: true })}
                </b>
            )}
            <span className="flex items-center gap-1.5 text-[11.5px] leading-tight text-fg-muted">
                {METRICS[cell.metric].short}
                {cell.loading ? null : <MetricDelta metric={cell.metric} current={cell.value} previous={cell.previous} />}
            </span>
        </span>
    );
}

const PUBLIC_TIP: Partial<Record<SiteListing['state'], string>> = {
    unavailable: 'Needs a Google Analytics property: visitor numbers come from Analytics.',
    pending: 'Published. It goes live as soon as ownership is verified in Search Console.',
    draft: 'A listing exists but is not published.',
};

function PublicCell({ site, listing, busy, onChange }: { site: PortfolioSite; listing: SiteListing; busy: boolean; onChange: (next: boolean) => void }) {
    const on = isListed(listing.state);
    const rank = listing.entry?.rank.rank;
    const label = busy ? 'Working…' : listing.state === 'public' ? (rank ? `Public · #${rank}` : 'Public') : listing.state === 'pending' ? 'Pending' : 'Private';
    const tip = PUBLIC_TIP[listing.state];
    const control = (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={`List ${site.label} on the public leaderboard`}
            aria-busy={busy || undefined}
            data-busy={busy || undefined}
            disabled={listing.state === 'unavailable'}
            onClick={() => { if (!busy) onChange(!on); }}
            className="pf-switch"
        >
            <span />
        </button>
    );
    return (
        <span className="relative z-[1] flex items-center justify-end gap-2">
            <span className={cn('text-[12px] leading-none font-bold whitespace-nowrap max-[400px]:hidden', on ? 'text-accent-text' : 'text-fg-muted')}>{label}</span>
            {tip ? <Tooltip content={tip}><span className="inline-flex" tabIndex={listing.state === 'unavailable' ? 0 : undefined}>{control}</span></Tooltip> : control}
        </span>
    );
}

interface RowProps {
    site: PortfolioSite;
    dates: { search: string[]; traffic: string[] };
    view: CardView;
    syncing: boolean;
    usersPending?: boolean;
    href: string;
    onOpen?: (site: PortfolioSite) => void;
    onToggleStar?: (site: PortfolioSite) => void;
    menu?: SiteMenuActions;
    readOnly?: boolean;
    /** Null while the listings load; undefined when this view has no public switch. */
    listing: SiteListing | null | undefined;
    busy: boolean;
    onPublicChange?: (site: PortfolioSite, listing: SiteListing, next: boolean) => void;
}

const SiteRow = memo(function SiteRow({ site, dates, view, syncing, usersPending, href, onOpen, onToggleStar, menu, readOnly, listing, busy, onPublicChange }: RowProps) {
    const [first, second] = rowCells(site, view, usersPending);
    const spark = first?.metric === 'users' || first?.metric === 'sessions'
        ? { values: site.series[first.metric] ?? [], dates: dates.traffic }
        : first
            ? { values: site.series[first.metric as 'clicks' | 'impressions'] ?? [], dates: dates.search }
            : null;
    const alert = alertChipText(site);
    const greyed = site.status === 'error' || site.status === 'no_access';
    const sources = [site.gsc ? 'Search Console' : null, site.ga4 ? 'Analytics' : null].filter(Boolean).join(' + ');
    const sub = site.name && site.name !== site.label ? site.name : sources;
    const open = (e: MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        onOpen?.(site);
    };

    return (
        <li className="pf-row group/row" data-site={site.slug}>
            {readOnly ? null : (
                <Link href={href} prefetch={false} onClick={open} aria-label={`Open ${site.label}`} className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2" />
            )}
            <span className="grid size-9 place-items-center rounded-xl bg-subtle">
                <Favicon host={site.host || site.label} size={20} />
            </span>
            <span className="min-w-0">
                <span className="flex min-w-0 items-center gap-1.5">
                    <b className="truncate text-body font-bold text-fg" title={site.gsc?.siteUrl ?? site.ga4?.displayName ?? site.label}>{site.label}</b>
                    {site.variant ? <VariantChip text={site.variant} /> : null}
                </span>
                {alert ? (
                    <span className={cn('block truncate text-meta font-semibold', site.alerts[0]?.severity === 'critical' ? 'text-down' : 'text-warn')} title={site.alerts.map((a) => a.message).join(' · ')}>{alert}</span>
                ) : site.status !== 'synced' ? (
                    <span className="relative z-[1] mt-0.5 inline-flex"><SiteStatusPill site={site} syncing={syncing} /></span>
                ) : (
                    <>
                        <span className="pf-row-sub truncate text-meta text-fg-muted">{sub}</span>
                        {/* Narrow rows have no number columns: the lead number sits under the name instead. */}
                        <span className="pf-row-inline items-center gap-1.5 truncate text-meta text-fg-muted">
                            {first && !first.loading ? (
                                <>
                                    <b className="font-bold text-fg tabular-nums">{fmtMetric(first.metric, first.value, { compact: true })}</b>
                                    {METRICS[first.metric].short}
                                    <MetricDelta metric={first.metric} current={first.value} previous={first.previous} />
                                </>
                            ) : sub}
                        </span>
                    </>
                )}
            </span>
            <span className={cn('pf-row-m1', greyed && 'opacity-50')}><Cell cell={first} /></span>
            <span className={cn('pf-row-m2', greyed && 'opacity-50')}><Cell cell={second} /></span>
            <span className={cn('pf-row-spark', greyed && 'opacity-50')}>
                {spark && first && spark.values.length > 1 ? <Sparkline series={[{ metric: first.metric as 'clicks' | 'impressions' | 'users' | 'sessions', values: spark.values }]} dates={spark.dates} height={28} area="none" interactive={false} /> : null}
            </span>
            {listing === undefined ? (
                <span className="relative z-[1] flex justify-end"><SiteStatusPill site={site} syncing={syncing} /></span>
            ) : listing === null ? (
                <span className="flex justify-end"><Skeleton className="h-7 w-[46px]" rounded="full" delay={0} /></span>
            ) : (
                <PublicCell site={site} listing={listing} busy={busy} onChange={(next) => onPublicChange?.(site, listing, next)} />
            )}
            <span className="relative z-[1] flex items-center">
                {readOnly ? (
                    site.starred ? <Star aria-label="Starred" size={16} strokeWidth={1.75} className="shrink-0 fill-star text-star" /> : null
                ) : (
                    <>
                        <button
                            type="button"
                            aria-pressed={site.starred}
                            aria-label={`Star ${site.label}${site.variant ? ` (${site.variant})` : ''}`}
                            onClick={() => onToggleStar?.(site)}
                            className={cn(
                                'flex size-7 shrink-0 items-center justify-center rounded-md transition-colors duration-120 hover:bg-subtle pointer-coarse:size-11',
                                site.starred ? 'text-star' : 'text-fg-muted hover:text-fg pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:group-focus-within/row:opacity-100',
                            )}
                        >
                            <Star aria-hidden size={16} strokeWidth={1.75} className={site.starred ? 'fill-star' : undefined} />
                        </button>
                        {menu ? <SiteMenu site={site} actions={menu} className="size-7!" /> : null}
                    </>
                )}
            </span>
        </li>
    );
});

export interface SiteRowsProps {
    sites: PortfolioSite[];
    /** Sites that match the filter before "Show more" cut the list. */
    matching: number;
    /** Every visible site. */
    total: number;
    dates: { search: string[]; traffic: string[] };
    view: CardView;
    syncing: boolean;
    usersPending?: boolean;
    hrefFor: (site: { slug: string }) => string;
    onOpen?: (site: PortfolioSite) => void;
    onToggleStar?: (site: PortfolioSite) => void;
    menu?: SiteMenuActions;
    readOnly?: boolean;
    /** The owner's leaderboard listings. `null`: still loading. `undefined`: no public switch on this view. */
    listings?: readonly MyEntry[] | null;
    onPublicChange?: (site: PortfolioSite, listing: SiteListing, next: boolean) => void;
    /** Key of the site whose switch is working. */
    busyKey?: string | null;
    dimmed?: boolean;
    footer?: ReactNode;
}

/**
 * "Your sites" as one card of rows: the site, its two lead numbers with their change, the trend line, and the switch
 * that lists it on the public leaderboard. Rows link to the site's own pages; star and menu sit above the link.
 */
export function SiteRows({ sites, matching, total, dates, view, syncing, usersPending, hrefFor, onOpen, onToggleStar, menu, readOnly, listings, onPublicChange, busyKey, dimmed, footer }: SiteRowsProps) {
    const withListing = sites.map((site) => ({ site, listing: listings === undefined ? undefined : listings === null ? null : listingOf(site, listings) }));
    const anyPublic = Boolean(listings?.some((e) => !e.is_paused && e.is_active));
    const canList = withListing.some((x) => x.listing && x.listing.state !== 'unavailable');
    return (
        <div className={cn('pf-rows rounded-[24px] border border-border-subtle bg-surface shadow-card transition-opacity duration-180', dimmed && 'opacity-60')}>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 px-[18px] pt-[15px] pb-2.5">
                <h2 className="text-title text-fg">Your sites</h2>
                <span className="text-body-sm text-fg-muted tabular-nums">{sites.length === total ? `${total}` : `${Math.min(sites.length, matching)} of ${total}`}</span>
                {listings && canList && !anyPublic ? (
                    <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] leading-tight font-bold text-accent-text">
                        Private until you flip a switch
                        <ArrowRight aria-hidden size={14} strokeWidth={2} />
                    </span>
                ) : null}
            </div>
            <ul>
                {withListing.map(({ site, listing }) => (
                    <SiteRow
                        key={site.key}
                        site={site}
                        dates={dates}
                        view={view}
                        syncing={syncing}
                        usersPending={usersPending}
                        href={hrefFor(site)}
                        onOpen={onOpen}
                        onToggleStar={onToggleStar}
                        menu={menu}
                        readOnly={readOnly}
                        listing={listing}
                        busy={busyKey === site.key}
                        onPublicChange={onPublicChange}
                    />
                ))}
            </ul>
            {footer ? <div className="flex justify-center border-t border-border-subtle px-4 py-3">{footer}</div> : null}
        </div>
    );
}
