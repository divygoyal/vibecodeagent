'use client';

import { useId, useMemo } from 'react';

/**
 * The small charts of the home page's working window (HeroDemo and its views): smooth lines drawn from the sample
 * series, no axis, no hover. Styles are in hero-demo.css (`hd-chart`, `hd-c-*`, `hd-spark`).
 */

type Pt = readonly [number, number];

function toPoints(values: readonly number[], w: number, h: number, top: number, bottom: number, right: number, min: number, span: number): Pt[] {
    return values.map((v, i) => [((w - right) * i) / (values.length - 1), top + (h - top - bottom) * (1 - (v - min) / span)] as const);
}

/** A smooth line through the points (Catmull-Rom as cubic Béziers). */
function smooth(p: readonly Pt[]): string {
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i += 1) {
        const p0 = p[i - 1] ?? p[i];
        const p1 = p[i];
        const p2 = p[i + 1];
        const p3 = p[i + 2] ?? p2;
        d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
}

/** A trend line for a tile or a table row. */
export function Spark({ className, values }: { className: string; values: readonly number[] }) {
    const min = Math.min(...values);
    const span = Math.max(...values) - min || 1;
    return (
        <svg aria-hidden className={className} viewBox="0 0 100 28" preserveAspectRatio="none">
            <path d={smooth(toPoints(values, 100, 28, 3, 3, 0, min, span))} />
        </svg>
    );
}

const CHART_W = 600;

function useChart(current: readonly number[], other: readonly number[], height: number, top: number, ownScale: boolean) {
    return useMemo(() => {
        const scale = (vals: readonly number[]) => {
            const min = Math.min(...vals);
            return { min, span: Math.max(...vals) - min || 1 };
        };
        // One scale for a period against the one before; a scale each for two different numbers (clicks, impressions).
        const a = scale(ownScale ? current : [...current, ...other]);
        const b = ownScale ? scale(other) : a;
        const pc = toPoints(current, CHART_W, height, top, 14, 14, a.min, a.span);
        const line = smooth(pc);
        const last = pc[pc.length - 1];
        return {
            line,
            area: `${line} L${last[0].toFixed(1)} ${height} L0 ${height} Z`,
            other: smooth(toPoints(other, CHART_W, height, top, 14, 14, b.min, b.span)),
            lastX: (last[0] / CHART_W) * 100,
            lastY: (last[1] / height) * 100,
        };
    }, [current, other, height, top, ownScale]);
}

/**
 * The window's line chart: the main series as a line over a soft fill, with a second line that is either the period
 * before (dashed, same scale) or, with `second="series"`, another number on its own scale (solid, as the Search page
 * draws impressions beside clicks). `tag` is a small label at the end of the main line.
 */
export function LineChart({ current, previous, height, top, soft, second = 'previous', label, tag }: {
    current: readonly number[];
    previous: readonly number[];
    height: number;
    top: number;
    soft?: boolean;
    second?: 'previous' | 'series';
    label: string;
    tag?: React.ReactNode;
}) {
    const gid = `hd-g-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const g = useChart(current, previous, height, top, second === 'series');
    return (
        <>
            <svg className="hd-chart" viewBox={`0 0 ${CHART_W} ${height}`} preserveAspectRatio="none" role="img" aria-label={label}>
                <defs>
                    <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" style={{ stopColor: 'var(--hd-accent)', stopOpacity: soft ? 0.34 : 0.26 }} />
                        <stop offset="1" style={{ stopColor: 'var(--hd-accent)', stopOpacity: 0 }} />
                    </linearGradient>
                </defs>
                <path d={g.area} fill={`url(#${gid})`} />
                <path className={second === 'series' ? 'hd-c-second' : 'hd-c-prev'} d={g.other} />
                <path className="hd-c-line" d={g.line} />
            </svg>
            <span aria-hidden className="hd-c-dot" style={{ left: `${g.lastX}%`, top: `${g.lastY}%` }} />
            {tag ? <div className="hd-chart-tag" style={{ top: `calc(${g.lastY}% - 38px)` }}>{tag}</div> : null}
        </>
    );
}
