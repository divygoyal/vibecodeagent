'use client';

import { useMemo } from 'react';
import { Info } from 'lucide-react';

import { DeltaArrow, deltaFor, Skeleton, Tooltip } from '@/components/ui';
import { TimeSeriesChart } from '@/components/charts';
import { cn } from '@/lib/cn';
import { fmtDateRange } from '@/lib/format';
import { fmtMetric, METRICS } from '@/lib/metrics';
import { addDays } from '@/lib/portfolio/ranges';
import type { PortfolioResponse } from '@/lib/portfolio/types';
import { usersTotalTile } from '@/lib/portfolio/view';
import { linePoints, seriesExtent, smoothPath } from '@/lib/smoothPath';
import { totalsMetrics, type TotalsMetric } from './TotalsStrip';
import './overview.css';

export interface MetricTotal {
    metric: TotalsMetric;
    value: number | null | undefined;
    previous: number | null;
    /** Users only: still loading, or an estimate (see lib/portfolio/view usersTotalTile). */
    loading?: boolean;
    approx?: boolean;
    hint?: string;
}

/** Grand totals of the visible sites, one per metric the account has data for. */
export function metricTotals(data: PortfolioResponse, opts: { usersLoading?: boolean } = {}): MetricTotal[] {
    const s = data.totals.search;
    const t = data.totals.traffic;
    return totalsMetrics(data).map((metric): MetricTotal => {
        if (metric === 'clicks') return { metric, value: s?.cur.clicks, previous: s?.prev?.clicks ?? null };
        if (metric === 'impressions') return { metric, value: s?.cur.impressions, previous: s?.prev?.impressions ?? null };
        if (metric === 'position') return { metric, value: s?.cur.position, previous: s?.prev?.position ?? null };
        if (metric === 'users') {
            // Each site's users are exact; across sites they add up (a visitor of two sites counts twice).
            const tile = usersTotalTile(t, { usersPending: data.usersPending, siteCount: data.totals.sites.total, waitedOut: opts.usersLoading === false });
            return { metric, value: t?.cur.users, previous: t?.prev?.users ?? null, loading: tile.loading, approx: tile.approx, hint: tile.hint };
        }
        return { metric, value: t?.cur.sessions, previous: t?.prev?.sessions ?? null };
    });
}

type Tone = 'accent' | 'ink' | 'plain';

/** Clicks is the lime tile and users the black one; an account with one source still gets one of each. */
function toneOf(metric: TotalsMetric, all: TotalsMetric[]): Tone {
    const accent: TotalsMetric = all.includes('clicks') ? 'clicks' : 'users';
    const ink: TotalsMetric = all.includes('clicks') && all.includes('users') ? 'users' : all.includes('clicks') ? 'impressions' : 'sessions';
    return metric === accent ? 'accent' : metric === ink ? 'ink' : 'plain';
}

const TILE: Record<Tone, string> = {
    accent: 'pf-tile-accent border-transparent bg-accent text-accent-fg',
    ink: 'pf-tile-ink border-transparent bg-ink text-white',
    plain: 'border-border-subtle bg-surface text-fg shadow-card',
};

function deltaClass(tone: Tone, kind: 'good' | 'bad' | 'neutral'): string {
    if (tone === 'accent') return 'text-accent-fg/80';
    if (tone === 'ink') return kind === 'good' ? 'text-[var(--tc-lime-300)]' : kind === 'bad' ? 'text-[#ff8a7f]' : 'text-ink-fg-3';
    return kind === 'good' ? 'text-up' : kind === 'bad' ? 'text-down' : 'text-fg-muted';
}

const SPARK = { w: 100, h: 30, top: 4, bottom: 3 };

function TileSpark({ values, invert }: { values: ReadonlyArray<number | null>; invert: boolean }) {
    const d = useMemo(() => {
        const ext = seriesExtent(values);
        if (!ext) return '';
        return smoothPath(linePoints(values, SPARK, { min: ext.min, max: ext.max, invert }));
    }, [values, invert]);
    if (!d) return null;
    return (
        <svg aria-hidden className="pf-spark" viewBox={`0 0 ${SPARK.w} ${SPARK.h}`} preserveAspectRatio="none">
            <path d={d} />
        </svg>
    );
}

export interface MetricTilesProps {
    data: PortfolioResponse;
    /** The metric the card above charts; its tile is marked. */
    metric: TotalsMetric;
    onMetricChange: (m: TotalsMetric) => void;
    comparisonLabel: string;
    usersLoading?: boolean;
    /** Refetching: keep the frame at 60% opacity. */
    dimmed?: boolean;
    className?: string;
}

/**
 * Grand totals across every visible site as tiles: the number, its change against the previous period and the trend
 * line. Clicks is lime, users is black, the rest are white. Picking a tile puts that metric in the card above.
 */
export function MetricTiles({ data, metric, onMetricChange, comparisonLabel, usersLoading, dimmed, className }: MetricTilesProps) {
    const totals = metricTotals(data, { usersLoading });
    const all = totals.map((t) => t.metric);
    if (totals.length === 0) return null;
    return (
        <div
            role="group"
            aria-label="Totals across all sites"
            className={cn(
                'grid grid-cols-2 gap-2.5 transition-opacity duration-180',
                totals.length >= 5 ? '@md:grid-cols-3 @2xl:grid-cols-5' : totals.length === 3 ? '@md:grid-cols-3' : '',
                dimmed && 'opacity-60',
                className,
            )}
        >
            {totals.map((t) => {
                const m = METRICS[t.metric];
                const tone = toneOf(t.metric, all);
                const d = t.loading ? null : deltaFor({ metric: t.metric, current: t.value, previous: t.previous });
                const showDelta = d && (d.state === 'change' || (d.state === 'flat' && d.text !== '–'));
                const selected = metric === t.metric;
                // Short enough for a narrow tile; the card above and the full chart say "average".
                const label = t.metric === 'position' ? 'Position' : m.label;
                return (
                    <button
                        key={t.metric}
                        type="button"
                        aria-pressed={selected}
                        title={t.hint ?? (t.metric === 'position' ? 'Average position in Google Search, weighted by impressions (lower is better)' : undefined)}
                        onClick={() => onMetricChange(t.metric)}
                        className={cn(
                            'relative flex min-h-[118px] flex-col overflow-hidden rounded-[22px] border px-[15px] pt-[15px] pb-[38px] text-left transition-transform duration-120 hover:-translate-y-px motion-reduce:hover:translate-y-0',
                            'outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-[var(--tc-brand)]',
                            // Two columns (phones): an odd last tile takes the whole row instead of leaving a hole.
                            'last:odd:col-span-2 @md:last:odd:col-span-1',
                            TILE[tone],
                        )}
                    >
                        <span className="flex items-center gap-1.5 text-[10.5px] leading-[1.2] font-bold tracking-[0.1em] uppercase opacity-75">
                            {label}
                            {t.approx ? <span className="normal-case tracking-normal">(est.)</span> : null}
                        </span>
                        {t.loading ? (
                            <Skeleton className="mt-2 h-7 w-20" delay={0} />
                        ) : (
                            <span className="mt-[7px] text-[28px] leading-[1.05] font-extrabold tracking-[-0.045em] tabular-nums">
                                {t.approx ? <span aria-hidden className="opacity-60">≈</span> : null}
                                {fmtMetric(t.metric, t.value, { compact: true, tile: true })}
                            </span>
                        )}
                        {showDelta && d ? (
                            <span className={cn('mt-1 inline-flex items-center gap-1 text-[12px] leading-tight font-bold tabular-nums', deltaClass(tone, d.state === 'change' ? d.tone : 'neutral'))}>
                                {d.direction !== 'flat' ? <DeltaArrow direction={d.direction} /> : null}
                                {d.text}
                                <span className="sr-only"> {d.srText} versus the {comparisonLabel}</span>
                            </span>
                        ) : t.loading ? null : (
                            <span className={cn('mt-1 text-[12px] leading-tight font-semibold', tone === 'plain' ? 'text-fg-muted' : 'opacity-70')}>
                                {t.previous === null ? 'No earlier data' : 'No change'}
                            </span>
                        )}
                        <TileSpark values={data.combined[t.metric]} invert={t.metric === 'position'} />
                    </button>
                );
            })}
        </div>
    );
}

/**
 * The combined chart with axes, hover values and the previous period, behind "Full chart": the same picture as the
 * card's line, to read exact days.
 */
export function TrendPanel({ data, metric, compact, id }: { data: PortfolioResponse; metric: TotalsMetric; compact?: boolean; id?: string }) {
    const isSearch = metric === 'clicks' || metric === 'impressions' || metric === 'position';
    const dates = isSearch ? data.dates.search : data.dates.traffic;
    const window = isSearch ? data.windows.search : data.windows.traffic;
    const cur = data.combined[metric];
    const prev = data.combinedPrev[metric];
    const shift = window ? Math.round((Date.parse(window.curStart) - Date.parse(window.prevStart)) / 86_400_000) : 0;
    const rows = useMemo(() => dates.map((date, i) => ({
        date,
        value: cur[i] ?? null,
        prev: prev ? prev[i] ?? null : null,
        prevDate: shift ? addDays(date, -shift) : null,
    })), [dates, cur, prev, shift]);

    const total = data.totals.sites.total;
    const { up, down, new: fresh } = data.totals.sites;
    const summary = [`${up} up`, `${down} down`, fresh ? `${fresh} new` : null].filter(Boolean).join(' · ');
    const unit = data.bucketDays === 7 ? 'per week' : 'per day';
    return (
        <div id={id} className="rounded-card border border-border-subtle bg-surface p-4 shadow-card">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="flex flex-wrap items-center gap-x-1 text-body-sm text-fg-secondary">
                    <span className="font-medium text-fg">{METRICS[metric].label}</span> {metric === 'position' ? 'across all sites, weighted by impressions' : `${unit}, all ${total} sites`}
                    {window ? <span className="text-fg-muted"> · {fmtDateRange(window.curStart, window.curEnd)}</span> : null}
                    {metric === 'users' && total > 1 ? (
                        <Tooltip content="Users are exact per site and added up across sites, so a visitor of two sites counts twice.">
                            <button type="button" aria-label="About the users total" className="ml-0.5 inline-flex rounded text-fg-muted hover:text-fg">
                                <Info aria-hidden size={14} strokeWidth={1.75} />
                            </button>
                        </Tooltip>
                    ) : null}
                </p>
                <p className="text-meta text-fg-muted tabular-nums">Sites: {summary}</p>
            </div>
            <TimeSeriesChart
                data={rows}
                series={[{ metric, key: 'value', compareKey: prev ? 'prev' : undefined }]}
                compareDateKey={prev ? 'prevDate' : undefined}
                height={compact ? 180 : 240}
                ariaLabel={`${METRICS[metric].label} ${unit} across all sites`}
            />
        </div>
    );
}
