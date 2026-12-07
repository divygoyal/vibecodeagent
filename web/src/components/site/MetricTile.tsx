'use client';

import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { fmtValuePair, type MetricFormat } from '@/lib/format';
import { METRICS, type MetricKey } from '@/lib/metrics';
import { TileSpark } from '@/components/charts/TileSpark';
import { MetricDelta } from '@/components/ui/MetricDelta';
import { Skeleton } from '@/components/ui/Skeleton';

export interface TileSpec {
    /** Which metric the tile shows: its tone and (unless overridden) label, format and polarity. */
    metric: MetricKey;
    label?: string;
    format?: MetricFormat;
    better?: 'up' | 'down';
    /** Money tiles: the property's currency (ISO 4217) and whether to show cents (per-session values). */
    currency?: string;
    cents?: boolean;
}

export interface MetricTileProps extends TileSpec {
    value: number | null | undefined;
    previous?: number | null;
    spark?: (number | null)[];
    /** Kept for callers that pass the dates of `spark`; the tile's line has no hover. */
    sparkDates?: string[];
    loading?: boolean;
    /** Makes the tile a toggle that selects the chart metric. */
    selected?: boolean;
    onSelect?: () => void;
    comparisonLabel?: string;
    footer?: ReactNode;
    className?: string;
}

type Tone = 'accent' | 'ink' | 'plain';

/** Fill and colour scope per tone (styles/tokens.css, tile scopes). */
const TONE: Record<Tone, string> = {
    accent: 'tc-on-accent border-transparent bg-accent',
    ink: 'tc-on-ink border-transparent bg-ink',
    plain: 'border-border-subtle bg-surface shadow-card',
};

/**
 * KPI tile in the home page's tile language: a small capital label, a big number, the change against the previous
 * period, and the trend along the bottom edge. Clicks is the lime tile and Users the black one, the two lead
 * metrics, everywhere in the app; a relabelled tile ("New users", "Indexed") only borrows a metric's format and
 * stays white. With onSelect it is a toggle button for the chart it controls; the selected tile gets a ring.
 */
export function MetricTile({
    metric, label, format, better, currency, cents, value, previous, spark, loading, selected, onSelect, comparisonLabel, footer, className,
}: MetricTileProps) {
    const m = METRICS[metric];
    const fmt = format ?? m.format;
    const name = label ?? m.label;
    const pair = fmtValuePair(fmt, value, typeof previous === 'number' ? previous : null, { compact: true, tile: true, currency, cents });
    const hasSpark = Boolean(spark && spark.length > 1);
    const body = (
        <>
            <span className="eyebrow block max-w-full truncate text-fg-muted" title={name}>{name}</span>
            {loading ? (
                <>
                    <Skeleton className="mt-2.5 h-7 w-24" delay={0} />
                    <Skeleton className="mt-2 h-3.5 w-14" delay={0} />
                </>
            ) : (
                <>
                    <span className="mt-2 block text-stat-md text-fg tabular-nums">{pair.value}</span>
                    {previous !== undefined ? (
                        <MetricDelta
                            current={value}
                            previous={previous}
                            format={fmt}
                            decimals={pair.deltaDecimals}
                            better={better ?? m.better}
                            comparisonLabel={comparisonLabel ? `versus ${comparisonLabel}` : undefined}
                            className="mt-1 gap-1 text-[12px] leading-tight font-bold"
                        />
                    ) : null}
                    {hasSpark ? <TileSpark values={spark as (number | null)[]} invert={fmt === 'position'} /> : null}
                    {footer}
                </>
            )}
        </>
    );
    const tone: Tone = label ? 'plain' : metric === 'clicks' ? 'accent' : metric === 'users' ? 'ink' : 'plain';
    const base = cn(
        'relative flex min-w-0 flex-col items-start overflow-hidden rounded-[22px] border px-4 pt-4 text-left',
        // Room for the trend line along the bottom edge (it sits under the delta, never across it).
        spark ? 'min-h-[128px] pb-10' : 'pb-4',
        TONE[tone],
    );
    if (!onSelect) return <div className={cn(base, className)}>{body}</div>;
    return (
        <button
            type="button"
            aria-pressed={Boolean(selected)}
            onClick={onSelect}
            className={cn(
                base,
                'transition-[box-shadow,border-color,transform] duration-120 ease-standard hover:-translate-y-px motion-reduce:hover:translate-y-0',
                // The ring is the page's own ink (or lime on dark), not the tile's text colour.
                'outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-[var(--tc-brand)]',
                tone === 'plain' && !selected && 'hover:border-border',
                className,
            )}
        >
            {body}
        </button>
    );
}
