'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';

import { cn } from '@/lib/cn';
import { CONNECT_AI_HREF, FEATURES } from '@/lib/features';
import { fmtFull, fmtPercent } from '@/lib/format';
import { Sparkline } from '@/components/charts/Sparkline';
import { MetricDelta } from '@/components/ui/MetricDelta';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stage } from '@/components/ui/Stage';
import { isAiSource } from '../lib/rules';
import { sourceInfo } from '../lib/sources';
import type { Ga4BreakdownResponse, Ga4Summary } from '../lib/types';
import { askHref, LoadError } from '../SiteStates';
import { useGa4, useSite, useSiteRange } from '../useSiteData';

const ROWS = 6;

/**
 * Visits from AI assistants on the black card of the home page's traffic view: the period's sessions as the lime
 * figure, their share of all sessions, and the assistants that sent them as thin lime bars. The same numbers as the
 * "AI" tab of Sources and the AI traffic tile (one definition: lib/rules isAiSource over the page's window).
 */
export function AiCard({ className }: { className?: string }) {
    const site = useSite();
    const { compareOn, compareText } = useSiteRange();
    // Same reports (and SWR cache) as the tiles and the Sources card: no extra request.
    const summary = useGa4<Ga4Summary>('summary');
    const referrers = useGa4<Ga4BreakdownResponse>('referrers');
    const total = summary.data?.totals.ai;
    const sessions = summary.data?.totals.sessions ?? 0;
    const prev = summary.data?.previous;
    const share = total !== undefined && sessions > 0 ? total / sessions : null;
    const prevShare = prev && prev.sessions > 0 ? prev.ai / prev.sessions : null;
    const rows = useMemo(() => (referrers.data?.rows ?? [])
        .filter((r) => isAiSource(r.dims.sessionSource))
        .map((r) => ({ key: r.key, label: sourceInfo(r.dims.sessionSource).label, value: r.cur.sessions ?? 0 }))
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, ROWS), [referrers.data]);
    const max = Math.max(1, ...rows.map((r) => r.value));
    // The same daily series as the AI traffic tile, drawn as the card's own small trend.
    const spark = useMemo(() => {
        const series = summary.data?.series ?? [];
        return { dates: series.map((p) => p.date), values: series.map((p) => p.ai ?? 0) };
    }, [summary.data]);
    const hasTrend = spark.values.length > 2 && spark.values.some((v) => v > 0);
    const loading = summary.state === 'loading' || referrers.state === 'loading';
    const name = site.siteHost ?? site.label;

    return (
        <Stage aria-label="Visits from AI assistants" className={cn('flex min-w-0 flex-col p-5', className)}>
            <p className="eyebrow text-fg-muted">From AI assistants</p>
            {summary.state === 'error' ? <LoadError error={summary.error} onRetry={summary.mutate} className="mt-3" /> : loading ? (
                <div className="mt-3 space-y-4" aria-busy>
                    <Skeleton className="h-9 w-32" delay={0} />
                    {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" delay={0} />)}
                </div>
            ) : (
                <>
                    <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <b className="text-[34px] leading-none font-extrabold tracking-[-0.045em] text-accent tabular-nums">{fmtFull(total ?? 0)}</b>
                        <span className="text-[12.5px] text-fg-secondary">sessions</span>
                        {compareOn && prev ? <MetricDelta metric="ai" current={total} previous={prev.ai} comparisonLabel={`versus ${compareText}`} className="gap-1 font-bold" /> : null}
                    </p>
                    {share !== null ? (
                        <p className="mt-1.5 text-[12.5px] text-fg-secondary">
                            <span className="font-semibold text-fg">{fmtPercent(share)}</span> of all sessions
                            {compareOn && prevShare !== null && Math.abs(share - prevShare) >= 0.0005 ? `, ${share > prevShare ? 'up' : 'down'} from ${fmtPercent(prevShare)}` : ''}
                        </p>
                    ) : null}
                    {hasTrend ? (
                        <Sparkline className="mt-4" series={[{ metric: 'ai', values: spark.values, label: 'AI sessions' }]} dates={spark.dates} height={56} interactive />
                    ) : null}
                    {rows.length ? (
                        <ul className="mt-5 flex flex-col gap-3">
                            {rows.map((r) => (
                                <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1.5 text-body-sm">
                                    <span className="min-w-0 truncate font-medium text-fg">{r.label}</span>
                                    <b className="num text-[13px] text-fg">{fmtFull(r.value)}</b>
                                    {/* The thin lime bar of the brand, on a faint white track. */}
                                    <span aria-hidden className="col-span-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                        <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-4 text-body-sm text-pretty text-fg-secondary">No AI referrals in this period. Visits from ChatGPT, Perplexity, Claude and Gemini show up here.</p>
                    )}
                    <div className="mt-auto pt-5">
                        {FEATURES.ask ? (
                            <Link
                                href={askHref(`How much traffic do AI assistants send to ${name}, which pages do they land on, and how can I get more of it?`, { ga4: site.ga4, gsc: site.gsc }, 'site:ai')}
                                prefetch={false}
                                title="Opens Ask with this question (uses 1 message)"
                                className="tc-stage-btn tc-stage-btn-glass h-9! text-[12.5px]!"
                            >
                                Ask AI how to get more
                                <ArrowRight aria-hidden size={15} strokeWidth={2} />
                            </Link>
                        ) : (
                            <Link href={CONNECT_AI_HREF} title="Connect ChatGPT, Claude or another AI app to these numbers" className="tc-stage-btn tc-stage-btn-glass h-9! text-[12.5px]!">
                                Ask in ChatGPT or Claude
                                <ArrowRight aria-hidden size={15} strokeWidth={2} />
                            </Link>
                        )}
                    </div>
                </>
            )}
        </Stage>
    );
}
