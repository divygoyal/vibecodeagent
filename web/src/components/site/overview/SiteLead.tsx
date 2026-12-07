'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';

import { cn } from '@/lib/cn';
import { endsToday, partialTailFrom } from '@/lib/dateRange';
import { fmtDateRange, fmtFull } from '@/lib/format';
import { fmtMetric, METRICS, type MetricKey } from '@/lib/metrics';
import { ChartCard } from '@/components/charts/ChartCard';
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart';
import { MetricDelta } from '@/components/ui/MetricDelta';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stage } from '@/components/ui/Stage';
import { Table } from '@/components/ui/Table';
import { siteHref } from '@/components/shell/nav';
import { useOptionalShell } from '@/components/shell/ShellContext';
import { ChartMarkers, IntervalSwitch, toAnnotations, useChartMarkers, useInterval } from '../chart/ChartExtras';
import { useSearchFinding, useTrafficFinding } from '../chart/useFindings';
import { findingParts, type FindingParts } from '../lib/findings';
import { bucketGscSeries } from '../lib/intervals';
import type { Ga4Summary, GscSummary, RealtimeResponse } from '../lib/types';
import { MetricTile } from '../MetricTile';
import { CONNECT_AI_HREF, FEATURES } from '@/lib/features';
import { askHref, LoadError, SourceMissing } from '../SiteStates';
import { revenuePerSession } from '../SummaryPanels';
import { useSiteActions } from '../useSiteActions';
import { downloadCsv, useGa4, useGsc, useSite, useSiteRange } from '../useSiteData';

const TRAFFIC_TILES: MetricKey[] = ['users', 'sessions', 'pageviews', 'conversions'];
/** With GA4 revenue above 0 (a shop): Revenue joins the tiles, plus revenue per session. */
const TRAFFIC_TILES_REVENUE: MetricKey[] = [...TRAFFIC_TILES, 'revenue'];
const SEARCH_TILES: MetricKey[] = ['clicks', 'impressions', 'ctr', 'position'];

type Numbers = Record<string, number>;

function pick(metric: MetricKey, t: unknown): number | null {
    if (!t) return null;
    return (t as Numbers)[metric] ?? null;
}

/** "Led by Organic Search (+2,741 users)." from a finding's caption, when it names what moved the number. */
function driverSentence(rest: string): string | null {
    const m = /, ((?:led by|mostly from) .+)\.$/.exec(rest);
    return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)}.` : null;
}

/** "Clicks up " -> "Clicks": whose number a headline is about. */
function subjectOf(before: string): string | null {
    return /^(.+?)\s+(?:up|down|steady)\b/.exec(before)?.[1] ?? null;
}

/**
 * The paragraph under a two-line headline (this metric, then the other source's): what led each change, then what
 * both are measured against. "Led by Organic Search (+2,752 users). Clicks led by the homepage (+1,767 clicks).
 * Compared with the previous 28 days."
 */
function twoSourceText(parts: FindingParts | null, other: FindingParts | null): string {
    if (!parts) return '';
    const driver = driverSentence(parts.rest);
    const otherDriver = other ? driverSentence(other.rest) : null;
    const otherSubject = other ? subjectOf(other.before) : null;
    const against = parts.rest.replace(/, (?:led by|mostly from) .+\.$/, '.');
    return [
        driver,
        otherDriver ? (otherSubject ? `${otherSubject} ${otherDriver[0].toLowerCase()}${otherDriver.slice(1)}` : otherDriver) : null,
        against && against !== '.' ? against : null,
    ].filter(Boolean).join(' ');
}

function GroupHead({ title, source, href, linkLabel }: { title: string; source: string; href?: string; linkLabel: string }) {
    return (
        <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
                <h2 className="text-title text-fg">{title}</h2>
                <p className="truncate text-meta text-fg-muted" title={source}>{source}</p>
            </div>
            {href ? (
                <Link href={href} className="tap-area inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 text-body-sm font-semibold text-fg shadow-xs transition-colors duration-120 hover:border-border-strong">
                    {linkLabel} <ArrowRight aria-hidden size={14} strokeWidth={2} />
                </Link>
            ) : null}
        </div>
    );
}

/**
 * The lead of a site's overview, in the home page's language: the ink stage says what changed (the rule-based
 * finding of the chosen metric as a headline, what drove it, how many fixes wait) beside that metric's chart, and
 * under it the traffic and search tiles pick the metric. One chart for both sources: search and traffic metrics
 * never share an axis (DESIGN 2.3), the tiles switch between them.
 */
export function SiteLead() {
    const site = useSite();
    const { hasGa4, hasGsc, host } = site;
    const { compareOn, compareText, dr, days, searchDays } = useSiteRange();
    const trafficInterval = useInterval(days).interval;
    const searchInterval = useInterval(searchDays).interval;
    const ga = useGa4<Ga4Summary>(hasGa4 ? 'summary' : null, { extra: trafficInterval === 'day' ? undefined : { interval: trafficInterval } });
    const gsc = useGsc<GscSummary>(hasGsc ? 'summary' : null);
    const g = ga.data;
    const s = gsc.data;
    // Revenue shows only for properties that report some (GA4 ecommerce, subscriptions or ads).
    const hasRevenue = (g?.totals.revenue ?? 0) > 0 || (g?.previous?.revenue ?? 0) > 0;
    const trafficTiles = hasRevenue ? TRAFFIC_TILES_REVENUE : TRAFFIC_TILES;
    const currency = g?.currency;

    const [picked, setPicked] = useState<MetricKey | null>(null);
    const fallback: MetricKey = hasGa4 ? 'users' : 'clicks';
    const usable = picked !== null && (METRICS[picked].group === 'search' ? hasGsc : hasGa4 && (picked !== 'revenue' || hasRevenue));
    const metric: MetricKey = usable && picked ? picked : fallback;
    const isSearch = METRICS[metric].group === 'search';
    const interval = isSearch ? searchInterval : trafficInterval;

    // One finding per source (its lead metric unless a tile of that source is picked): the picked one is the headline,
    // the other source's is the second sentence of the text.
    const trafficFinding = useTrafficFinding(isSearch ? 'users' : metric, g, { daily: trafficInterval === 'day' });
    const searchFinding = useSearchFinding(isSearch ? metric : 'clicks', s, { daily: searchInterval === 'day' });
    const finding = isSearch ? searchFinding : trafficFinding;
    const other = isSearch ? (hasGa4 ? trafficFinding : null) : (hasGsc ? searchFinding : null);

    const gaSeries = useMemo(() => g?.series ?? [], [g]);
    const gscDaily = useMemo(() => s?.series ?? [], [s]);
    const gscSeries = useMemo(() => bucketGscSeries(gscDaily, searchInterval), [gscDaily, searchInterval]);
    const chartRows = (isSearch ? gscSeries : gaSeries) as unknown as Record<string, number | string | null>[];
    const chartDates = useMemo(() => (isSearch ? gscSeries.map((p) => p.date) : gaSeries.map((p) => p.date)), [isSearch, gscSeries, gaSeries]);
    const start = isSearch ? dr.resolvedSearch.start : dr.resolved.start;
    const end = isSearch ? s?.lastDate ?? dr.resolvedSearch.end : dr.resolved.end;
    const marks = useChartMarkers(chartDates, start, end);
    const q = isSearch ? gsc : ga;
    const empty = q.state === 'ready' && (isSearch ? Boolean(s && s.totals.impressions === 0) : Boolean(g && g.totals.sessions === 0 && g.totals.users === 0));

    const value = pick(metric, isSearch ? s?.totals : g?.totals);
    const prevValue = compareOn ? pick(metric, isSearch ? s?.previous : g?.previous) : undefined;

    // The same list (and count) as the Actions page and the fix list at the bottom of this page. Not read at all
    // while Actions is switched off (lib/features.ts).
    const { open, settled } = useSiteActions({ includeAudit: true, enabled: FEATURES.actions });
    const fixes = FEATURES.actions && settled ? open.length : null;

    // One Ask AI per screen (critique #7): the stage has it, so the topbar's is hidden while this page is up.
    const setPageAsk = useOptionalShell()?.setPageAsk;
    useEffect(() => {
        if (!setPageAsk || !FEATURES.ask) return;
        setPageAsk(true);
        return () => setPageAsk(false);
    }, [setPageAsk]);

    const name = site.siteHost ?? site.label;
    const parts = finding ? findingParts(finding.text) : null;
    const driver = parts ? driverSentence(parts.rest) : null;
    // The headline's second line: how many fixes wait (with Actions on), else the other source's own headline
    // ("Users up 13.9%." then "Clicks up 18.9%."), so the stage opens on both numbers that matter.
    const otherParts = other ? findingParts(other.text) : null;
    const otherHead = otherParts ? `${otherParts.before}${otherParts.figure}${otherParts.after}` : null;
    // With the other source's headline on the second line, the paragraph says what led each change, not the claim again.
    const text = FEATURES.actions
        ? ([driver, other?.text].filter(Boolean).join(' ') || parts?.rest || '')
        : (twoSourceText(parts, otherParts) || parts?.rest || '');
    const follow = FEATURES.actions
        ? (fixes === null ? null : fixes === 0 ? 'Nothing is waiting to be fixed.' : fixes === 1 ? 'One fix is waiting.' : `${fmtFull(fixes)} fixes are waiting.`)
        : otherHead;
    const moved = finding?.tone === 'good' || finding?.tone === 'bad';
    const question = finding
        ? `About ${name}: ${finding.text} ${moved ? 'Why did that happen, and what should I do next?' : 'What should I do next?'}`
        : `Give me a quick health check of ${name}: what changed in traffic and search, and what should I fix first?`;
    const briefLoading = q.state === 'loading';

    const trafficGroup = (
        <section key="traffic" aria-label="Traffic" className="@container flex min-w-0 flex-col gap-3">
            <GroupHead title="Traffic" source={`Google Analytics 4${site.ga4 ? ` · ${site.ga4.replace('properties/', 'property ')}` : ''}`} href={hasGa4 ? siteHref(host, 'traffic') : undefined} linkLabel="Open Traffic" />
            {!hasGa4 ? <SourceMissing source="ga4" /> : (
                <>
                    {ga.state === 'error' ? <LoadError error={ga.error} onRetry={ga.mutate} /> : null}
                    <div className={cn('grid grid-cols-2 gap-2.5', hasRevenue ? '@[34rem]:grid-cols-3' : '@[34rem]:grid-cols-4')}>
                        {trafficTiles.map((k) => (
                            <MetricTile
                                key={k}
                                metric={k}
                                value={pick(k, g?.totals)}
                                previous={compareOn ? pick(k, g?.previous) : undefined}
                                spark={gaSeries.map((p) => (p as unknown as Numbers)[k] ?? 0)}
                                loading={ga.state === 'loading'}
                                selected={metric === k}
                                onSelect={() => setPicked(k)}
                                comparisonLabel={compareText}
                                currency={k === 'revenue' ? currency : undefined}
                            />
                        ))}
                        {hasRevenue ? (
                            <MetricTile
                                metric="revenue"
                                label="Revenue per session"
                                value={revenuePerSession(g?.totals)}
                                previous={compareOn ? revenuePerSession(g?.previous) : undefined}
                                spark={gaSeries.map((p) => (p.sessions > 0 ? p.revenue / p.sessions : null))}
                                loading={ga.state === 'loading'}
                                comparisonLabel={compareText}
                                currency={currency}
                                cents
                            />
                        ) : null}
                    </div>
                </>
            )}
        </section>
    );

    const searchGroup = (
        <section key="search" aria-label="Search" className="@container flex min-w-0 flex-col gap-3">
            <GroupHead
                title="Search"
                source={hasGsc ? `Google Search Console · ${site.gsc?.startsWith('sc-domain:') ? 'Domain property' : 'URL-prefix property'}${s?.lastDate ? ` · data through ${fmtDateRange(s.lastDate, s.lastDate)}` : ''}` : 'Google Search Console · not connected'}
                href={hasGsc ? siteHref(host, 'search') : undefined}
                linkLabel="Open Search"
            />
            {!hasGsc ? <SourceMissing source="gsc" /> : (
                <>
                    {gsc.state === 'error' ? <LoadError error={gsc.error} onRetry={gsc.mutate} /> : null}
                    <div className="grid grid-cols-2 gap-2.5 @[34rem]:grid-cols-4">
                        {SEARCH_TILES.map((k) => (
                            <MetricTile
                                key={k}
                                metric={k}
                                value={pick(k, s?.totals)}
                                previous={compareOn ? pick(k, s?.previous) : undefined}
                                spark={gscDaily.map((p) => {
                                    const v = (p as unknown as Numbers)[k] ?? 0;
                                    return k === 'position' && !p.impressions ? null : v;
                                })}
                                loading={gsc.state === 'loading'}
                                selected={metric === k}
                                onSelect={() => setPicked(k)}
                                comparisonLabel={compareText}
                            />
                        ))}
                    </div>
                </>
            )}
        </section>
    );

    return (
        <div className="flex min-w-0 flex-col gap-6">
            {hasGa4 || hasGsc ? (
                <div className="@container">
                    <Stage mono aria-label={`What changed on ${name}`} className="grid grid-cols-1 gap-x-8 gap-y-6 p-5 md:p-7 @4xl:grid-cols-[minmax(0,0.78fr)_minmax(0,1.7fr)]">
                        <div className="flex min-w-0 flex-col gap-6">
                            <div>
                                <p className="tc-stage-eyebrow eyebrow"><i aria-hidden className="tc-pulse" />What changed</p>
                                {briefLoading ? (
                                    <div className="mt-4 space-y-2.5" aria-busy>
                                        <Skeleton className="h-8 w-4/5" delay={0} />
                                        <Skeleton className="h-8 w-3/5" delay={0} />
                                        <Skeleton className="mt-4 h-4 w-full" delay={0} />
                                    </div>
                                ) : (
                                    <>
                                        <h2 className="tc-stage-h mt-4">
                                            {parts ? (
                                                <>
                                                    {parts.before}
                                                    {parts.figure ? <b data-tone={finding?.tone === 'bad' ? 'bad' : undefined}>{parts.figure}</b> : null}
                                                    {parts.after}
                                                </>
                                            ) : value !== null ? `${fmtMetric(metric, value, { compact: true, tile: true, currency })} ${METRICS[metric].short} in this period.` : `No ${METRICS[metric].label.toLowerCase()} yet.`}
                                            {/* The space is for screen readers and copied text: the second line is its own block on screen. */}
                                            {follow ? <>{' '}<span className="tc-stage-h2">{follow}</span></> : null}
                                        </h2>
                                        {text ? <p className="tc-stage-p mt-4">{text}</p> : null}
                                    </>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {fixes ? (
                                    <Link href={siteHref(host, 'actions')} className="tc-stage-btn tc-stage-btn-accent">
                                        See what to fix
                                        <ArrowRight aria-hidden size={16} strokeWidth={2} />
                                    </Link>
                                ) : null}
                                {FEATURES.ask ? (
                                    <Link
                                        href={askHref(question, { ga4: site.ga4, gsc: site.gsc }, 'site:overview')}
                                        prefetch={false}
                                        title="Opens Ask with this question (uses 1 message)"
                                        className={cn('tc-stage-btn', fixes ? 'tc-stage-btn-glass' : 'tc-stage-btn-accent')}
                                    >
                                        {moved ? 'Ask AI why' : 'Ask AI about this site'}
                                    </Link>
                                ) : (
                                    // Ask is off: the two ways on from here are the site's own reports, and the AI is the connector.
                                    <>
                                        <Link href={siteHref(host, hasGa4 ? 'traffic' : 'search')} className="tc-stage-btn tc-stage-btn-accent">
                                            {hasGa4 ? 'Open Traffic' : 'Open Search'}
                                            <ArrowRight aria-hidden size={16} strokeWidth={2} />
                                        </Link>
                                        <Link href={CONNECT_AI_HREF} className="tc-stage-btn tc-stage-btn-glass" title="Connect ChatGPT, Claude or another AI app to these numbers">
                                            Ask in ChatGPT or Claude
                                        </Link>
                                    </>
                                )}
                            </div>
                            {hasGa4 ? <StageFacts ai={g?.totals.ai} aiPrevious={compareOn ? g?.previous?.ai ?? null : undefined} /> : null}
                        </div>

                        <ChartCard
                            bare
                            className="min-w-0"
                            title={`${METRICS[metric].label} per ${interval}`}
                            subtitle={metric === 'position' ? 'Lower is better' : compareOn ? `Dashed: ${dr.compareLabel.replace(/^vs /, '')}` : undefined}
                            actions={<IntervalSwitch days={isSearch ? searchDays : days} />}
                            state={q.state === 'error' ? 'error' : empty ? 'empty' : q.state}
                            error={{ message: q.error?.message, onRetry: q.mutate }}
                            empty={isSearch
                                ? { title: 'No search impressions in this period', description: 'New sites can take a few weeks to appear in Google.' }
                                : { title: 'No visits in this period', description: 'Try a longer date range, or check the GA4 tag is installed.' }}
                            height={236}
                            onDownloadCsv={isSearch
                                ? (s ? () => downloadCsv(`search-${gscDaily[0]?.date ?? ''}.csv`, ['date', 'clicks', 'impressions', 'ctr', 'position'], gscDaily.map((p) => [p.date, p.clicks, p.impressions, p.ctr.toFixed(4), p.position.toFixed(2)])) : undefined)
                                : (g ? () => downloadCsv(`traffic-${gaSeries[0]?.date ?? ''}.csv`, ['date', 'users', 'sessions', 'pageviews', 'key_events', ...(hasRevenue ? [`revenue_${currency ?? 'USD'}`] : []), 'ai_sessions'], gaSeries.map((p) => [p.date, p.users, p.sessions, p.pageviews, p.conversions, ...(hasRevenue ? [p.revenue] : []), p.ai])) : undefined)}
                            tableView={!isSearch && g ? (
                                <Table
                                    rows={gaSeries}
                                    rowKey={(r) => r.date}
                                    card={false}
                                    pagination={{ pageSize: 50 }}
                                    columns={[
                                        { key: 'date', header: 'Date', cell: (r) => r.date },
                                        ...trafficTiles.map((k) => ({ key: k, header: METRICS[k].label, align: 'right' as const, cell: (r: (typeof gaSeries)[number]) => fmtMetric(k, (r as unknown as Numbers)[k], { currency }) })),
                                    ]}
                                />
                            ) : undefined}
                            footer={isSearch ? 'Search Console data is about 2 days behind.' : endsToday(dr.resolved.end) ? 'Today is partial: its last point is dotted.' : undefined}
                        >
                            <p className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <span className="tc-stage-num">{fmtMetric(metric, value, { compact: true, tile: true, currency })}</span>
                                {prevValue !== undefined ? <MetricDelta metric={metric} current={value} previous={prevValue} size="md" comparisonLabel={`versus ${compareText}`} className="gap-1 font-bold" /> : null}
                            </p>
                            <TimeSeriesChart
                                data={chartRows}
                                series={[{ metric, key: metric, compareKey: compareOn ? `prev_${metric}` : undefined, currency }]}
                                compareDateKey="prevDate"
                                partialFrom={isSearch ? undefined : partialTailFrom(gaSeries.length, dr.resolved.end)}
                                annotations={toAnnotations(marks.markers)}
                                height={236}
                                ariaLabel={`${METRICS[metric].label} per ${interval}, ${fmtDateRange(start, end)}`}
                            />
                            <ChartMarkers markers={marks.markers} start={start} end={end} notesKey={marks.notesKey} scope={marks.scope} onChanged={marks.mutateNotes} notesFailed={marks.notesFailed} />
                        </ChartCard>
                    </Stage>
                </div>
            ) : null}
            <div className="grid grid-cols-1 gap-x-6 gap-y-6 xl:grid-cols-2">
                {hasGsc && !hasGa4 ? [searchGroup, trafficGroup] : [trafficGroup, searchGroup]}
            </div>
        </div>
    );
}

/**
 * The two side facts at the foot of the stage's text column: visitors on the site right now (GA4 realtime, polled
 * every minute, with the last 30 minutes as bars) and the period's sessions from AI assistants.
 */
function StageFacts({ ai, aiPrevious }: { ai: number | undefined; aiPrevious?: number | null }) {
    const { host } = useSite();
    const live = useGa4<RealtimeResponse>('realtime', { noRange: true, swr: { refreshInterval: 60_000, dedupingInterval: 15_000, keepPreviousData: true } });
    const perMinute = live.data?.perMinute ?? [];
    const max = Math.max(1, ...perMinute);
    return (
        <dl className="mt-auto grid grid-cols-2 gap-x-6 border-t border-white/10 pt-5">
            <div className="min-w-0">
                <dt className="eyebrow text-fg-muted">Live now</dt>
                <dd className="mt-1.5">
                    <Link href={`${siteHref(host, 'traffic')}?tab=realtime`} className="group block rounded-md" title="Open the realtime report">
                        <span className="flex items-baseline gap-1.5">
                            {live.data ? (
                                <>
                                    <span className="text-[22px] leading-none font-extrabold tracking-[-0.04em] text-white tabular-nums">{fmtFull(live.data.activeUsers)}</span>
                                    <span className="text-meta text-fg-secondary group-hover:text-fg">{live.data.activeUsers === 1 ? 'visitor' : 'visitors'}</span>
                                </>
                            ) : live.state === 'error' ? <span className="text-meta text-fg-muted">Not available</span> : <Skeleton className="h-[22px] w-12" delay={0} />}
                        </span>
                        {perMinute.length ? (
                            <span aria-hidden className="tc-stage-bars mt-2.5">
                                {perMinute.map((v, i) => <i key={i} style={{ height: `${Math.max(7, (v / max) * 100)}%` }} />)}
                            </span>
                        ) : null}
                    </Link>
                </dd>
            </div>
            <div className="min-w-0">
                <dt className="eyebrow text-fg-muted">AI traffic</dt>
                <dd className="mt-1.5">
                    {ai === undefined ? <Skeleton className="h-[22px] w-16" delay={0} /> : (
                        <>
                            <span className="flex flex-wrap items-baseline gap-x-2">
                                <span className="text-[22px] leading-none font-extrabold tracking-[-0.04em] text-white tabular-nums">{fmtFull(ai)}</span>
                                {aiPrevious !== undefined ? <MetricDelta metric="ai" current={ai} previous={aiPrevious} className="gap-1 font-bold" /> : null}
                            </span>
                            <span className="mt-2.5 block text-meta text-pretty text-fg-secondary">sessions from ChatGPT, Perplexity and other AI assistants</span>
                        </>
                    )}
                </dd>
            </div>
        </dl>
    );
}
