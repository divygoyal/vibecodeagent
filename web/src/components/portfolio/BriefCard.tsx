'use client';

import Link from 'next/link';
import { useId, useMemo } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';

import { Skeleton } from '@/components/ui';
import { buildAskAiUrl } from '@/lib/askAi';
import { cn } from '@/lib/cn';
import { CONNECT_AI_HREF, FEATURES } from '@/lib/features';
import { fmtDay } from '@/lib/format';
import { fmtMetric, METRICS } from '@/lib/metrics';
import { buildBrief } from '@/lib/portfolio/brief';
import { RANGE_LABEL } from '@/lib/portfolio/ranges';
import type { PortfolioAlert, PortfolioResponse } from '@/lib/portfolio/types';
import { linePoints, seriesExtent, smoothPath } from '@/lib/smoothPath';
import { metricTotals } from './MetricTiles';
import type { TotalsMetric } from './TotalsStrip';
import './overview.css';

const W = 600;
const H = 176;
/** The top keeps room for the total printed over the chart. */
const BOX = { w: W, h: H, top: 60, bottom: 14, right: 14 };

/** This period as a glowing line over a soft fill, the previous period dashed. Null when there is nothing to draw. */
function useLine(current: ReadonlyArray<number | null>, previous: ReadonlyArray<number | null> | undefined, invert: boolean) {
    return useMemo(() => {
        const ext = seriesExtent(current, previous);
        if (!ext) return null;
        // Counts start at zero, so a small change does not read as a cliff. Position keeps its own band, best at the top.
        const scale = invert ? { min: ext.min, max: ext.max, invert: true } : { min: 0, max: ext.max * 1.04 || 1 };
        const pc = linePoints(current, BOX, scale);
        if (pc.length < 2) return null;
        const line = smoothPath(pc);
        const first = pc[0];
        const last = pc[pc.length - 1];
        return {
            line,
            area: `${line} L${last[0].toFixed(1)} ${H} L${first[0].toFixed(1)} ${H} Z`,
            prev: previous ? smoothPath(linePoints(previous, BOX, scale)) : '',
            lastX: (last[0] / W) * 100,
            lastY: (last[1] / H) * 100,
        };
    }, [current, previous, invert]);
}

function lastPoint(values: ReadonlyArray<number | null>): { index: number; value: number } | null {
    for (let i = values.length - 1; i >= 0; i -= 1) {
        const v = values[i];
        if (typeof v === 'number' && Number.isFinite(v)) return { index: i, value: v };
    }
    return null;
}

export interface BriefCardProps {
    data: PortfolioResponse;
    /** The metric the line shows (picked on the tiles below). */
    metric: TotalsMetric;
    usersLoading?: boolean;
    /** Link to a site's fixes; absent on read-only views. */
    fixHref?: (alert: PortfolioAlert) => string;
    onOpenAlert?: (alert: PortfolioAlert) => void;
    /** Shows the Ask buttons (not on read-only views). */
    ask?: boolean;
    trendOpen: boolean;
    onTrendOpenChange: (open: boolean) => void;
    /** id of the full chart the toggle opens. */
    trendId: string;
    dimmed?: boolean;
}

/**
 * The portfolio home's lead card: what changed across every site, in a sentence, beside the trend of the chosen
 * metric. The words come from lib/portfolio/brief (totals, sites up and down, the worst alert); nothing is invented.
 */
export function BriefCard({ data, metric, usersLoading, fixHref, onOpenAlert, ask, trendOpen, onTrendOpenChange, trendId, dimmed }: BriefCardProps) {
    const gid = `pf-g-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const brief = useMemo(() => buildBrief(data), [data]);
    const current = data.combined[metric];
    const previous = data.combinedPrev[metric];
    const invert = metric === 'position';
    const g = useLine(current, previous, invert);
    const total = metricTotals(data, { usersLoading }).find((t) => t.metric === metric);
    const isSearch = metric === 'clicks' || metric === 'impressions' || metric === 'position';
    const dates = isSearch ? data.dates.search : data.dates.traffic;
    const last = lastPoint(current);
    const lastDate = last ? dates[last.index] : undefined;
    const unit = data.bucketDays === 7 ? 'week' : 'day';
    const m = METRICS[metric];
    const alert = brief.alert;
    const question = alert
        ? `Why did ${alert.metric} drop on ${alert.host}, and what should I fix first?`
        : `What changed across my sites in the ${RANGE_LABEL[data.range]}, and what should I do next?`;

    return (
        <div className={cn('pf-brief-wrap transition-opacity duration-180', dimmed && 'opacity-60')}>
            <article className="pf-brief" aria-label="What changed across your sites">
                <div className="pf-brief-copy">
                    <p className="flex items-center gap-[9px] text-[10.5px] leading-none font-bold tracking-[0.16em] text-ink-fg-3 uppercase">
                        <i aria-hidden className="pf-pulse" />
                        What changed
                    </p>
                    <h2 className="pf-brief-h">
                        {brief.lead.before}
                        {brief.lead.figure ? <b>{brief.lead.figure}</b> : null}
                        {brief.lead.after}
                        <span>{brief.follow}</span>
                    </h2>
                    {brief.text ? <p className="pf-brief-p">{brief.text}</p> : null}
                    <div className="mt-[15px] flex flex-wrap gap-2">
                        {alert && fixHref ? (
                            <Link href={fixHref(alert)} prefetch={false} onClick={() => onOpenAlert?.(alert)} className="pf-btn pf-btn-accent">
                                {FEATURES.actions ? 'See what to fix' : 'Open the site'}
                                <ArrowRight aria-hidden size={16} strokeWidth={2} />
                            </Link>
                        ) : null}
                        {!ask ? null : FEATURES.ask ? (
                            <Link
                                href={buildAskAiUrl(question, { prefill: true })}
                                prefetch={false}
                                title="Opens Ask with this question typed in"
                                className={cn('pf-btn', alert && fixHref ? 'pf-btn-ghost' : 'pf-btn-accent')}
                            >
                                {alert ? 'Ask AI why' : 'Ask AI what changed'}
                            </Link>
                        ) : (
                            // Ask is off: the AI is the connector (ChatGPT, Claude and others on these numbers).
                            <Link
                                href={CONNECT_AI_HREF}
                                title="Connect ChatGPT, Claude or another AI app to these numbers"
                                className={cn('pf-btn', alert && fixHref ? 'pf-btn-ghost' : 'pf-btn-accent')}
                            >
                                Ask in ChatGPT or Claude
                            </Link>
                        )}
                        <button type="button" className="pf-btn pf-btn-ghost" aria-expanded={trendOpen} aria-controls={trendId} onClick={() => onTrendOpenChange(!trendOpen)}>
                            {trendOpen ? 'Hide full chart' : 'Full chart'}
                            {trendOpen ? <ChevronUp aria-hidden size={16} strokeWidth={2} /> : <ChevronDown aria-hidden size={16} strokeWidth={2} />}
                        </button>
                    </div>
                </div>

                <div className="pf-brief-chart">
                    <div className="pf-brief-num">
                        {total?.loading ? (
                            <Skeleton className="ml-auto h-8 w-24 bg-white/10!" delay={0} />
                        ) : (
                            <b title={total?.hint}>
                                {total?.approx ? <span aria-hidden className="opacity-60">≈</span> : null}
                                {fmtMetric(metric, total?.value, { compact: true, tile: true })}
                            </b>
                        )}
                        <span>{metric === 'position' ? 'avg. position' : m.label}{total?.approx ? ' (est.)' : ''}</span>
                    </div>
                    {g ? (
                        <div className="pf-chart-box" key={`${data.range}-${metric}`}>
                            <svg
                                className="pf-chart"
                                viewBox={`0 0 ${W} ${H}`}
                                preserveAspectRatio="none"
                                role="img"
                                aria-label={`${m.label} per ${unit} across all sites, this period${g.prev ? ' against the previous one' : ''}`}
                            >
                                <defs>
                                    <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0" style={{ stopColor: 'var(--tc-lime-300)', stopOpacity: 0.26 }} />
                                        <stop offset="1" style={{ stopColor: 'var(--tc-lime-300)', stopOpacity: 0 }} />
                                    </linearGradient>
                                </defs>
                                {/* Position has no "amount under the line", so no fill. */}
                                {invert ? null : <path d={g.area} fill={`url(#${gid})`} />}
                                {g.prev ? <path className="pf-c-prev" d={g.prev} /> : null}
                                <path className="pf-c-line" d={g.line} />
                            </svg>
                            <span aria-hidden className="pf-c-dot" style={{ left: `${g.lastX}%`, top: `${g.lastY}%` }} />
                            {last && lastDate ? (
                                <div className="pf-chart-tag" style={{ top: `calc(${g.lastY}% - 38px)` }}>
                                    <b>{fmtMetric(metric, last.value, { compact: true })}</b> {data.bucketDays === 7 ? `week to ${fmtDay(lastDate)}` : fmtDay(lastDate)}
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <p className="pf-chart-empty">No {m.label.toLowerCase()} to draw for this range yet.</p>
                    )}
                </div>
            </article>
        </div>
    );
}
