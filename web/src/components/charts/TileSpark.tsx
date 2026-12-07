'use client';

import { useMemo } from 'react';

import { cn } from '@/lib/cn';
import { linePoints, seriesExtent, smoothPath } from '@/lib/smoothPath';
import '@/components/ui/stage.css';

const BOX = { w: 100, h: 34, top: 5, bottom: 4 };

export interface TileSparkProps {
    /** One value per day; null = no data that day (the line bridges it). */
    values: ReadonlyArray<number | null | undefined>;
    /** Low values at the top (average position: lower is better). */
    invert?: boolean;
    className?: string;
}

/**
 * The trend line along the bottom edge of a KPI tile: one smooth stroke in the tile's own text colour (lime on a
 * black tile), no fill, no axis. The tile's number and delta carry the values, so the line is decoration and is
 * hidden from assistive tech. Put it in a `relative overflow-hidden` tile with room at the bottom.
 */
export function TileSpark({ values, invert, className }: TileSparkProps) {
    const d = useMemo(() => {
        const ext = seriesExtent(values);
        if (!ext) return '';
        return smoothPath(linePoints(values, BOX, { min: ext.min, max: ext.max, invert }));
    }, [values, invert]);
    if (!d) return null;
    return (
        <svg aria-hidden className={cn('tc-tile-spark', className)} viewBox={`0 0 ${BOX.w} ${BOX.h}`} preserveAspectRatio="none">
            <path d={d} />
        </svg>
    );
}
