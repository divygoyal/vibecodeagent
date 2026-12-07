'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, LayoutGrid, Loader2, RefreshCw, Rows3, Table2 } from 'lucide-react';

import {
    Banner, Button, ConfirmModal, EmptyState, SearchInput, SegmentedControl, Select, Tooltip, useDebouncedValue,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { FEATURES } from '@/lib/features';
import { fmtFull } from '@/lib/format';
import type { MyEntry } from '@/lib/leaderboard/types';
import type { PortfolioLive, SiteListing } from '@/lib/portfolio/live';
import { RANGE_LABEL } from '@/lib/portfolio/ranges';
import type { PortfolioRange, PortfolioResponse, PortfolioSite, SitePatch } from '@/lib/portfolio/types';
import { filterSites, SORT_OPTIONS, sortSites, USERS_WAIT_MS, windowsNote, type FilterKey, type SortKey } from '@/lib/portfolio/view';
import { useIsMobile } from '@/lib/useIsMobile';
import { PageHeader } from '@/components/shell/PageHeader';
import { AlertsPanel } from './AlertsPanel';
import { BriefCard } from './BriefCard';
import { MetricTiles, TrendPanel } from './MetricTiles';
import { LeaderboardCard, LiveNowCard } from './OverviewRail';
import { PairingDialog } from './PairingDialog';
import { ConnectGoogle, NoSitesFound } from './PortfolioOnboarding';
import { SiteCard, SiteCardSkeleton, type CardView } from './SiteCard';
import type { SiteMenuActions } from './SiteMenu';
import { SiteRows } from './SiteRows';
import { SitesTable } from './SitesTable';
import { timeAgo } from './timeAgo';
import { totalsMetrics, type TotalsMetric } from './TotalsStrip';

/** list: one card of rows with the public switch (the default). grid: a card per site. table: every number, sortable. */
export type PortfolioLayout = 'list' | 'grid' | 'table';

export interface PortfolioViewProps {
    data: PortfolioResponse | undefined;
    /** First load: no data yet. */
    loading: boolean;
    /** A new range is loading; the old frame stays at 60% opacity. */
    refetching?: boolean;
    error?: string | null;
    range: PortfolioRange;
    onRangeChange: (range: PortfolioRange) => void;
    filter: FilterKey;
    onFilterChange: (filter: FilterKey) => void;
    sort: SortKey;
    onSortChange: (sort: SortKey) => void;
    /** Public demo: no star, menu, sync or links. */
    readOnly?: boolean;
    /** Italic note in the header ("Illustrative portfolio"). */
    note?: string;
    hrefFor?: (site: { slug: string }) => string;
    onOpenSite?: (site: PortfolioSite) => void;
    onToggleStar?: (site: PortfolioSite) => void;
    onToggleHidden?: (site: PortfolioSite) => void;
    onSavePairing?: (site: PortfolioSite, patch: SitePatch) => Promise<void>;
    onSyncNow?: () => void;
    syncBusy?: boolean;
    onConnectGoogle?: () => void;
    onRetry?: () => void;
    exportHref?: string;
    /**
     * The owner's leaderboard listings: `null` while they load, `undefined` on views without them (read-only). They
     * drive each row's Private / Public switch and the black "On the leaderboard" card.
     */
    listings?: readonly MyEntry[] | null;
    /** List a site publicly, or make it private again. Resolves when done; the page reports the outcome. */
    onSetPublic?: (site: PortfolioSite, listing: SiteListing, makePublic: boolean) => Promise<void>;
    /** Who is on the sites now (GET /api/portfolio/live); undefined while loading. */
    live?: PortfolioLive;
    liveLoading?: boolean;
    /** The sites the live numbers cover. Empty or absent: no "Live now" panel. */
    liveFor?: PortfolioSite[];
    /** Root classes. Inside AppShell none are needed; standalone pages add tc-root and padding. */
    className?: string;
}

const RANGE_OPTIONS = (['7d', '28d', '3m', '12m'] as const).map((r) => ({ value: r, label: r }));
const PAGE = 24;
const LAYOUT_KEY = 'tc-portfolio-layout';

const defaultHref = (s: { slug: string }) => `/dashboard/s/${encodeURIComponent(s.slug)}`;

function readLayout(): PortfolioLayout | null {
    try {
        const v = window.localStorage.getItem(LAYOUT_KEY);
        return v === 'list' || v === 'grid' || v === 'table' ? v : null;
    } catch {
        return null;
    }
}

function saveLayout(v: PortfolioLayout) {
    try {
        window.localStorage.setItem(LAYOUT_KEY, v);
    } catch {
        /* private mode */
    }
}

const TREND_KEY = 'tc-portfolio-trend';
const TREND_ID = 'portfolio-trend';

/** "Full chart" choice on this device; collapsed unless the person opened it. */
function readTrend(): boolean {
    try {
        return window.localStorage.getItem(TREND_KEY) === '1';
    } catch {
        return false;
    }
}

function saveTrend(open: boolean) {
    try {
        window.localStorage.setItem(TREND_KEY, open ? '1' : '0');
    } catch {
        /* private mode */
    }
}

/** Alerts live at the bottom of the page; the header link scrolls there. */
const ALERTS_ID = 'portfolio-alerts-panel';

function scrollToAlerts(e: React.MouseEvent<HTMLAnchorElement>) {
    const el = document.getElementById(ALERTS_ID);
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
}

function Subtitle({ data, range, alerts = 0 }: { data: PortfolioResponse | undefined; range: PortfolioRange; alerts?: number }) {
    // [content, shown on phones]
    const parts: [React.ReactNode, boolean][] = [];
    if (data && data.sites.length) {
        const { total, synced } = data.totals.sites;
        if (data.syncing && synced < total) {
            parts.push([
                <span key="sync" className="inline-flex items-center gap-1.5">
                    <Loader2 aria-hidden size={12} className="animate-spin" />
                    Syncing · {fmtFull(synced)} of {fmtFull(total)} sites ready
                </span>,
                true,
            ]);
        } else {
            parts.push([`${fmtFull(synced)} of ${fmtFull(total)} sites synced`, true]);
        }
        if (data.lastSyncedAt && !data.demo) parts.push([`updated ${timeAgo(data.lastSyncedAt)}`, false]);
    } else if (data?.syncing) {
        parts.push([<span key="find" className="inline-flex items-center gap-1.5"><Loader2 aria-hidden size={12} className="animate-spin" />Finding your sites</span>, true]);
    }
    parts.push([`${RANGE_LABEL[range]} vs previous`, true]);
    // The two sources' windows end on different days (lib/dateRange: GA4 yesterday, Search Console 2 days ago).
    const windows = windowsNote(data);
    if (windows) parts.push([windows, false]);
    if (alerts > 0) {
        parts.push([
            <a key="alerts" href={`#${ALERTS_ID}`} onClick={scrollToAlerts} className="tap-area font-medium text-down underline-offset-2 hover:underline">
                {fmtFull(alerts)} {alerts === 1 ? 'alert' : 'alerts'} ↓
            </a>,
            true,
        ]);
    }
    // Wrap between facts, never inside one; the dot ends the line before (lib/subtitleSegments).
    const shown = parts.map(([p, phone]) => ({ p, phone }));
    return (
        <span>
            {shown.map(({ p, phone }, i) => (
                <span key={i} className={cn(!phone && 'max-md:hidden')}>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap max-sm:whitespace-normal">{p}</span>
                    {i < shown.length - 1 ? <span aria-hidden className={cn('text-fg-muted', !shown.slice(i + 1).some((x) => x.phone) && 'max-md:hidden')}> ·</span> : null}{' '}
                </span>
            ))}
        </span>
    );
}

/**
 * The Portfolio screen: header with search, sort and range; the dark "what changed" card with the trend of the chosen
 * metric; the totals as tiles (the chart with axes behind "Full chart"); "Your sites" as rows with the switch that lists
 * a site on the public leaderboard (or as cards, or as the table); then the alerts. Beside it, who is on the sites now
 * and what is public. Pure view: data and actions come from props, so the signed-in page and the public demo share it.
 */
export function PortfolioView(props: PortfolioViewProps) {
    const {
        data, loading, refetching, error, range, onRangeChange, filter, onFilterChange, sort, onSortChange,
        readOnly, note, hrefFor = defaultHref, onOpenSite, onToggleStar, onToggleHidden, onSavePairing,
        onSyncNow, syncBusy, onConnectGoogle, onRetry, exportHref, listings, onSetPublic, live, liveLoading, liveFor, className,
    } = props;
    const isMobile = useIsMobile();
    // Exact users load after the sync: skeletons for at most USERS_WAIT_MS, then labelled estimates (lib/portfolio/view).
    const usersPending = Boolean(data?.usersPending);
    const [waitedOut, setWaitedOut] = useState(false);
    useEffect(() => {
        if (!usersPending) return;
        const id = window.setTimeout(() => setWaitedOut(true), USERS_WAIT_MS);
        return () => { window.clearTimeout(id); setWaitedOut(false); };
    }, [usersPending]);
    const usersLoading = usersPending && !waitedOut;
    const [query, setQuery] = useState('');
    const q = useDebouncedValue(query, 120);
    const [showHidden, setShowHidden] = useState(false);
    // Saved layout choice; null = default (table for 25+ sites, DESIGN 5.1).
    const [layout, setLayout] = useState<PortfolioLayout | null>(() => (typeof window === 'undefined' ? null : readLayout()));
    // The public switch: the row that is working, and the site waiting for a yes before its first listing.
    const [publicBusy, setPublicBusy] = useState<string | null>(null);
    const [confirmSite, setConfirmSite] = useState<{ site: PortfolioSite; listing: SiteListing } | null>(null);
    // "Show more" count and the chosen chart metric reset when their context changes.
    const limitKey = `${q}|${filter}|${sort}|${range}`;
    const [limitState, setLimitState] = useState({ key: limitKey, n: PAGE });
    const limit = limitState.key === limitKey ? limitState.n : PAGE;
    const [pairingSite, setPairingSite] = useState<PortfolioSite | null>(null);
    const [trendOpen, setTrendOpen] = useState<boolean>(() => (typeof window === 'undefined' ? false : readTrend()));
    const onTrendOpenChange = (open: boolean) => { setTrendOpen(open); saveTrend(open); };

    const sites = useMemo(() => data?.sites ?? [], [data]);
    const visibleCount = sites.filter((s) => !s.hidden).length;
    const hiddenCount = sites.length - visibleCount;

    const activeLayout: PortfolioLayout = layout ?? (!isMobile && visibleCount >= 25 ? 'table' : 'list');

    const runPublic = async (site: PortfolioSite, listing: SiteListing, makePublic: boolean) => {
        if (!onSetPublic) return;
        setPublicBusy(site.key);
        try {
            await onSetPublic(site, listing, makePublic);
        } finally {
            setPublicBusy(null);
        }
    };
    // A first listing puts a site's numbers on a public page: ask once. Everything else applies right away.
    const onPublicChange = (site: PortfolioSite, listing: SiteListing, makePublic: boolean) => {
        if (makePublic && !listing.entry) setConfirmSite({ site, listing });
        else void runPublic(site, listing, makePublic);
    };

    const view: CardView = filter === 'ga4' ? 'traffic' : 'search';
    const [metricState, setMetricState] = useState<{ view: CardView; metric: TotalsMetric } | null>(null);
    const metric = metricState?.view === view ? metricState.metric : null;
    const setMetric = (m: TotalsMetric) => setMetricState({ view, metric: m });
    const shown = useMemo(() => sortSites(filterSites(sites, { filter, query: q, showHidden }), sort), [sites, filter, q, showHidden, sort]);
    const counts = useMemo(() => ({
        all: visibleCount,
        gsc: sites.filter((s) => !s.hidden && s.gsc).length,
        ga4: sites.filter((s) => !s.hidden && s.ga4).length,
        starred: sites.filter((s) => !s.hidden && s.starred).length,
    }), [sites, visibleCount]);

    const available = data ? totalsMetrics(data) : [];
    // The lead card talks about visitors when the account has Analytics, so that is the line it starts with; the
    // Search Console filter starts on clicks.
    const defaultMetric: TotalsMetric = available.includes('users') && (filter !== 'gsc' || !available.includes('clicks')) ? 'users' : available[0] ?? 'clicks';
    const activeMetric = metric && available.includes(metric) ? metric : defaultMetric;

    const menu: SiteMenuActions | undefined = readOnly ? undefined : {
        onToggleHidden: (s) => onToggleHidden?.(s),
        onEditPairing: (s) => setPairingSite(s),
    };

    const state = data?.state;
    const firstLoad = loading && !data;
    // Nothing stored yet and the last sync failed at Google (quota, no access, outage): say so instead of loading forever.
    const firstSyncFailed = state === 'first_sync' && !data?.syncing && Boolean(data?.googleError);
    const comparisonLabel = `previous ${RANGE_LABEL[range].replace('last ', '')}`;
    const showControls = !firstLoad && state !== 'no_google' && state !== 'no_sites';
    // The side panels: who is online (needs sites with Analytics) and what is public (needs the owner's listings).
    const showLive = !readOnly && Boolean(liveFor?.length);
    const showBoard = !readOnly && listings !== undefined;
    const hasRail = showLive || showBoard;

    // ── banner (one at a time: danger > info > neutral) ──
    let banner: React.ReactNode = null;
    if (error && data) {
        banner = <Banner variant="danger" title="Couldn't refresh your portfolio" actions={onRetry ? <Button size="sm" onClick={onRetry}>Try again</Button> : null}>{error}</Banner>;
    } else if (data?.googleError && data.sites.length > 0 && !readOnly) {
        banner = (
            <Banner
                variant="danger"
                title="Google access expired"
                actions={onConnectGoogle ? <Button size="sm" variant="secondary" onClick={onConnectGoogle}>Reconnect Google</Button> : null}
            >
                Numbers below are from the last sync. Reconnect Google to keep them up to date.
            </Banner>
        );
    } else if (data?.syncing && data.sites.some((s) => !s.search && !s.traffic)) {
        const waiting = data.sites.filter((s) => !s.search && !s.traffic && !s.hidden).length;
        banner = (
            <Banner variant="info" title={`Syncing ${fmtFull(waiting)} ${waiting === 1 ? 'site' : 'sites'}`}>
                We fetch 16 months of history once. Numbers fill in as data arrives; you can leave this page.
            </Banner>
        );
    } else if (data?.state === 'first_sync' && !firstSyncFailed) {
        banner = (
            <Banner variant="info" title="Finding your sites">
                We&apos;re listing your Search Console and Analytics properties. Cards appear in a few seconds and fill in as data arrives.
            </Banner>
        );
    } else if (data?.demo && !readOnly) {
        banner = <Banner variant="neutral">You&apos;re looking at demo data.</Banner>;
    }

    return (
        <div className={className}>
            <PageHeader
                title="Portfolio"
                eyebrow={firstLoad ? <span className="inline-block h-3 w-64 skeleton align-middle" aria-hidden /> : <Subtitle data={data} range={range} alerts={readOnly || !data || data.state !== 'ready' ? 0 : data.alerts.length} />}
                note={note}
                actions={showControls ? (
                    <>
                        <SearchInput
                            value={query}
                            onValueChange={setQuery}
                            placeholder="Search sites"
                            aria-label="Search sites"
                            className="hidden shrink-0 md:block md:w-36 lg:w-44"
                        />
                        <Select
                            value={sort}
                            onValueChange={(v) => onSortChange(v as SortKey)}
                            options={SORT_OPTIONS}
                            ariaLabel="Sort sites"
                            align="end"
                            className="w-[148px] min-w-0 shrink-0 md:w-[164px]"
                        />
                        <SegmentedControl options={RANGE_OPTIONS} value={range} onChange={onRangeChange} ariaLabel="Date range" />
                    </>
                ) : undefined}
            />

            {banner ? <div className="mb-6">{banner}</div> : null}

            {error && !data ? (
                <EmptyState
                    variant="page"
                    icon={AlertTriangle}
                    title="Couldn't load your portfolio"
                    description={error}
                    actions={onRetry ? <Button variant="primary" onClick={onRetry}>Try again</Button> : null}
                />
            ) : firstLoad ? (
                <LoadingSkeleton compact={isMobile} />
            ) : state === 'no_google' ? (
                <ConnectGoogle onConnect={() => onConnectGoogle?.()} reconnect={Boolean(data?.googleError && data.googleError.status === 401 && data.googleError.message !== 'Google is not connected')} />
            ) : state === 'no_sites' ? (
                <NoSitesFound onCheckAgain={() => onSyncNow?.()} checking={syncBusy || data?.syncing} />
            ) : firstSyncFailed ? (
                <EmptyState
                    variant="page"
                    icon={AlertTriangle}
                    title="Couldn't reach Google"
                    description={`Google didn't answer when we listed your sites (${data?.googleError?.message ?? 'unknown error'}). Your data is safe; try again in a minute.`}
                    actions={onSyncNow ? <Button variant="primary" icon={RefreshCw} loading={syncBusy} onClick={() => onSyncNow()}>Try again</Button> : null}
                />
            ) : state === 'first_sync' || !data ? (
                <LoadingSkeleton compact={isMobile} withStrip={false} count={6} />
            ) : (
                // Wide screens: the page in two columns, the panels beside it and sticky. Narrower: one column, the
                // panels after the sites.
                <div className={cn('grid grid-cols-1 gap-4', hasRail && 'min-[80rem]:grid-cols-[minmax(0,1fr)_280px] min-[80rem]:items-start min-[90rem]:grid-cols-[minmax(0,1fr)_316px]')}>
                    <div className={cn('@container flex min-w-0 flex-col gap-3', hasRail && 'min-[80rem]:col-start-1 min-[80rem]:row-start-1')}>
                        <BriefCard
                            data={data}
                            metric={activeMetric}
                            usersLoading={usersLoading}
                            // The alert's button opens the site (its fixes, while Actions is on).
                            fixHref={readOnly ? undefined : (a) => `${hrefFor({ slug: a.slug })}${FEATURES.actions ? '/actions' : ''}`}
                            onOpenAlert={(a) => {
                                const s = data.sites.find((x) => x.key === a.siteKey);
                                if (s) onOpenSite?.(s);
                            }}
                            ask={!readOnly}
                            trendOpen={trendOpen}
                            onTrendOpenChange={onTrendOpenChange}
                            trendId={TREND_ID}
                            dimmed={refetching}
                        />
                        <MetricTiles
                            data={data}
                            metric={activeMetric}
                            onMetricChange={setMetric}
                            comparisonLabel={comparisonLabel}
                            usersLoading={usersLoading}
                            dimmed={refetching}
                        />
                        {trendOpen ? <TrendPanel id={TREND_ID} data={data} metric={activeMetric} compact={isMobile} /> : null}
                    </div>

                    {hasRail ? (
                        <aside
                            aria-label="Live visitors and public status"
                            className="order-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 min-[80rem]:sticky min-[80rem]:top-[72px] min-[80rem]:col-start-2 min-[80rem]:row-span-2 min-[80rem]:row-start-1 min-[80rem]:grid-cols-1"
                        >
                            {showLive ? (
                                <LiveNowCard
                                    sites={liveFor ?? []}
                                    siteCount={sites.filter((s) => !s.hidden && s.ga4).length}
                                    live={live}
                                    loading={Boolean(liveLoading)}
                                    hrefFor={hrefFor}
                                    onOpen={onOpenSite}
                                />
                            ) : null}
                            {showBoard ? <LeaderboardCard entries={listings ?? undefined} loading={listings === null} /> : null}
                        </aside>
                    ) : null}

                    <div className={cn('order-2 flex min-w-0 flex-col gap-6', hasRail && 'min-[80rem]:col-start-1 min-[80rem]:row-start-2')}>
                    <section aria-label="Sites" className="flex flex-col gap-4">
                        {/* Phones: the header row has no room for search, so it sits above the list. */}
                        <SearchInput
                            value={query}
                            onValueChange={setQuery}
                            placeholder="Search sites"
                            aria-label="Search sites"
                            slashShortcut={false}
                            className="md:hidden"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="-mx-4 flex min-w-0 max-w-[calc(100%+2rem)] overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:max-w-full md:px-0">
                                <SegmentedControl<FilterKey>
                                    variant="neutral"
                                    size="sm"
                                    ariaLabel="Show"
                                    value={filter}
                                    onChange={onFilterChange}
                                    options={[
                                        { value: 'all', label: <>All <Count n={counts.all} /></> },
                                        // Phones: the short names, so all four chips fit at 360px with their counts.
                                        { value: 'gsc', label: <><span className="sm:hidden">GSC</span><span className="max-sm:hidden">Search Console</span> <Count n={counts.gsc} /></>, ariaLabel: `Search Console ${counts.gsc}` },
                                        { value: 'ga4', label: <><span className="sm:hidden">GA4</span><span className="max-sm:hidden">Analytics</span> <Count n={counts.ga4} /></>, ariaLabel: `Analytics ${counts.ga4}` },
                                        { value: 'starred', label: <>Starred <Count n={counts.starred} /></> },
                                    ]}
                                />
                            </div>
                            <span className="flex-1" />
                            {readOnly || !onSyncNow ? null : (
                                <Tooltip content={data.syncing ? 'Syncing…' : 'Sync now'}>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        iconOnly
                                        icon={RefreshCw}
                                        aria-label="Sync now"
                                        loading={syncBusy || data.syncing}
                                        onClick={onSyncNow}
                                    />
                                </Tooltip>
                            )}
                            {(
                                <SegmentedControl<PortfolioLayout>
                                    variant="neutral"
                                    size="sm"
                                    ariaLabel="Layout"
                                    value={activeLayout}
                                    onChange={(v) => { setLayout(v); saveLayout(v); }}
                                    options={[
                                        { value: 'list', label: '', icon: Rows3, ariaLabel: 'List' },
                                        { value: 'grid', label: '', icon: LayoutGrid, ariaLabel: 'Cards' },
                                        { value: 'table', label: '', icon: Table2, ariaLabel: 'Table' },
                                    ]}
                                />
                            )}
                        </div>

                        {activeLayout === 'table' ? (
                            <SitesTable
                                sites={shown}
                                dates={data.dates}
                                view={view}
                                syncing={data.syncing}
                                usersPending={usersLoading}
                                onOpen={readOnly ? undefined : (s) => { onOpenSite?.(s); }}
                                exportHref={exportHref}
                                dimmed={refetching}
                                empty={<NoMatch query={q} onClear={() => setQuery('')} filter={filter} onAll={() => onFilterChange('all')} />}
                            />
                        ) : shown.length === 0 ? (
                            <NoMatch query={q} onClear={() => setQuery('')} filter={filter} onAll={() => onFilterChange('all')} />
                        ) : activeLayout === 'list' ? (
                            <SiteRows
                                sites={shown.slice(0, limit)}
                                matching={shown.length}
                                total={visibleCount}
                                dates={data.dates}
                                view={view}
                                syncing={data.syncing}
                                usersPending={usersLoading}
                                hrefFor={hrefFor}
                                onOpen={onOpenSite}
                                onToggleStar={onToggleStar}
                                menu={menu}
                                readOnly={readOnly}
                                listings={readOnly || !onSetPublic ? undefined : listings}
                                onPublicChange={onPublicChange}
                                busyKey={publicBusy}
                                dimmed={refetching}
                                footer={shown.length > limit ? (
                                    <Button variant="secondary" onClick={() => setLimitState({ key: limitKey, n: limit + PAGE })}>
                                        Show {Math.min(PAGE, shown.length - limit)} more
                                        <span className="text-fg-muted tabular-nums">· {fmtFull(shown.length - limit)} left</span>
                                    </Button>
                                ) : undefined}
                            />
                        ) : (
                            <>
                                <div className={cn('grid grid-cols-1 gap-4 transition-opacity duration-180 md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4', refetching && 'opacity-60')}>
                                    {shown.slice(0, limit).map((s) => (
                                        <SiteCard
                                            key={s.key}
                                            site={s}
                                            windows={data.windows}
                                            dates={data.dates}
                                            view={view}
                                            syncing={data.syncing}
                                            usersPending={usersLoading}
                                            href={hrefFor(s)}
                                            onOpen={onOpenSite}
                                            onToggleStar={onToggleStar}
                                            menu={menu}
                                            compact={isMobile}
                                            readOnly={readOnly}
                                        />
                                    ))}
                                </div>
                                {shown.length > limit ? (
                                    <div className="flex justify-center">
                                        <Button variant="secondary" onClick={() => setLimitState({ key: limitKey, n: limit + PAGE })}>
                                            Show {Math.min(PAGE, shown.length - limit)} more
                                            <span className="text-fg-muted tabular-nums">· {fmtFull(shown.length - limit)} left</span>
                                        </Button>
                                    </div>
                                ) : null}
                            </>
                        )}

                        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-meta text-fg-muted">
                            {hiddenCount > 0 && !readOnly ? (
                                <Button variant="link" size="sm" onClick={() => setShowHidden((v) => !v)}>
                                    {showHidden ? 'Hide hidden sites' : `Show ${hiddenCount} hidden ${hiddenCount === 1 ? 'site' : 'sites'}`}
                                </Button>
                            ) : null}
                            {exportHref && activeLayout !== 'table' ? (
                                <Button asChild variant="secondary" size="sm" icon={Download}><a href={exportHref} download>Export CSV</a></Button>
                            ) : null}
                        </div>
                    </section>

                    {/* At the bottom so the site cards are visible right after sign-in; the header's
                        "N alerts ↓" scrolls here and each card keeps its own alert chip. */}
                    {readOnly ? null : (
                        <AlertsPanel
                            id={ALERTS_ID}
                            className="scroll-mt-20 focus:outline-none"
                            alerts={data.alerts}
                            hrefFor={(slug) => hrefFor({ slug })}
                            onOpen={(a) => {
                                const s = data.sites.find((x) => x.key === a.siteKey);
                                if (s) onOpenSite?.(s);
                            }}
                        />
                    )}
                    </div>
                </div>
            )}

            <ConfirmModal
                open={confirmSite !== null}
                onOpenChange={(o) => { if (!o && publicBusy === null) setConfirmSite(null); }}
                title={confirmSite ? `List ${confirmSite.site.label} on the public leaderboard?` : 'List this site?'}
                description="We check in Search Console that you own it. It then shows on the public board with its visitor numbers from Google Analytics and a dofollow link to your site. You choose what is shown, and you can make it private again at any time."
                confirmLabel="List it publicly"
                danger={false}
                loading={publicBusy !== null}
                onConfirm={async () => {
                    const c = confirmSite;
                    if (!c) return;
                    await runPublic(c.site, c.listing, true);
                    setConfirmSite(null);
                }}
            />

            {onSavePairing ? (
                <PairingDialog
                    site={pairingSite}
                    sites={sites}
                    open={pairingSite !== null}
                    onOpenChange={(o) => { if (!o) setPairingSite(null); }}
                    onSave={onSavePairing}
                />
            ) : null}
        </div>
    );
}

function Count({ n }: { n: number }) {
    return <span className="ml-1 text-fg-muted tabular-nums">{fmtFull(n)}</span>;
}

function NoMatch({ query, onClear, filter, onAll }: { query: string; onClear: () => void; filter: FilterKey; onAll: () => void }) {
    if (query) {
        return <EmptyState variant="inline" title={`No sites match “${query}”`} actions={<Button size="sm" onClick={onClear}>Clear search</Button>} />;
    }
    if (filter === 'starred') {
        return <EmptyState variant="inline" title="No starred sites yet" description="Star a site to keep it at the top of every sort." actions={<Button size="sm" onClick={onAll}>Show all sites</Button>} />;
    }
    return <EmptyState variant="inline" title="No sites here" actions={<Button size="sm" onClick={onAll}>Show all sites</Button>} />;
}

/** The page's shape while it loads: the lead card, the tiles, then site cards. */
function LoadingSkeleton({ compact, withStrip = true, count = 6 }: { compact?: boolean; withStrip?: boolean; count?: number }) {
    return (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading portfolio">
            {withStrip ? (
                <>
                    <div className="h-[236px] rounded-[24px] bg-ink p-6"><span className="block h-4 w-28 rounded-full bg-white/10" /><span className="mt-4 block h-8 w-2/5 rounded-lg bg-white/10" /><span className="mt-2 block h-8 w-1/3 rounded-lg bg-white/10" /></div>
                    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
                        {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-[118px] rounded-[22px] border border-border-subtle bg-surface p-4"><span className="block h-3 w-16 skeleton" /><span className="mt-3 block h-7 w-20 skeleton" /></div>)}
                    </div>
                </>
            ) : null}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
                {Array.from({ length: count }, (_, i) => <SiteCardSkeleton key={i} compact={compact} delay={0} />)}
            </div>
        </div>
    );
}
