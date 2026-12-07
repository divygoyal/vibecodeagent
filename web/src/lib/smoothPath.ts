/**
 * Small SVG line helpers for the hand-drawn charts (the portfolio home's dark card and tiles): points for a series
 * inside a box, and a smooth path through them. Pure, client-safe.
 */

export type Pt = readonly [number, number];

export interface LineBox {
    /** Width and height of the viewBox. */
    w: number;
    h: number;
    /** Room kept free at the top, bottom and right edge. */
    top?: number;
    bottom?: number;
    right?: number;
}

/**
 * One point per value that is a number; `null` entries (days without data) are skipped, so the line bridges them.
 * `min` and `max` set the vertical scale; `invert` draws low values at the top (average position: lower is better).
 */
export function linePoints(values: ReadonlyArray<number | null | undefined>, box: LineBox, scale: { min: number; max: number; invert?: boolean }): Pt[] {
    const { w, h, top = 0, bottom = 0, right = 0 } = box;
    const span = scale.max - scale.min || 1;
    const last = Math.max(values.length - 1, 1);
    const out: Pt[] = [];
    values.forEach((v, i) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) return;
        const t = (v - scale.min) / span;
        const y = top + (h - top - bottom) * (scale.invert ? t : 1 - t);
        out.push([((w - right) * i) / last, y]);
    });
    return out;
}

/** A smooth line through the points (Catmull-Rom as cubic Béziers). Empty string for fewer than two points. */
export function smoothPath(p: readonly Pt[]): string {
    if (p.length < 2) return '';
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

/** Lowest and highest number in the series (nulls ignored), or null when there is none. */
export function seriesExtent(...series: ReadonlyArray<ReadonlyArray<number | null | undefined> | undefined>): { min: number; max: number } | null {
    let min = Infinity;
    let max = -Infinity;
    for (const s of series) {
        for (const v of s ?? []) {
            if (typeof v !== 'number' || !Number.isFinite(v)) continue;
            if (v < min) min = v;
            if (v > max) max = v;
        }
    }
    return min === Infinity ? null : { min, max };
}
