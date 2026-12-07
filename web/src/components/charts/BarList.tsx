'use client';

import { useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { fmtFull, fmtPercent } from '@/lib/format';
import { fmtMetric, METRICS, type MetricKey } from '@/lib/metrics';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table } from '@/components/ui/Table';
import { fmtShare } from './style';

export interface BarListItem {
    key: string;
    label: ReactNode;
    /** Plain text label for the full table and title attribute. */
    text?: string;
    value: number;
    /** Favicon, flag or icon, 16px. */
    icon?: ReactNode;
    href?: string;
}

export interface BarListProps {
    items: BarListItem[];
    /** Heat-bar colour and value format. 'neutral' = grey bars, full counts. */
    metric: MetricKey | 'neutral';
    /** Rows shown before "View all" (default 8). */
    limit?: number;
    /** Show share of total after the value. */
    showShare?: boolean;
    /** Override the value format (default full numbers for the metric). */
    formatValue?: (v: number) => string;
    /**
     * Serializable alternative to `formatValue`, for Server Components (which
     * cannot pass functions to this client component). 'percent100' renders a
     * 0-100 share as a percentage.
     */
    valueFormat?: 'percent100';
    onItemClick?: (item: BarListItem) => void;
    /** Header of the label column in the "View all" table. */
    labelHeader?: string;
    valueHeader?: string;
    /** Custom "View all": otherwise a Drawer with the full Table opens. */
    onViewAll?: () => void;
    viewAllTitle?: string;
    loading?: boolean;
    empty?: ReactNode;
    className?: string;
    /**
     * Fill a stretched parent (a card in an equal-height row): the list grows and
     * "View all" sits at the bottom. The parent must be a flex column.
     */
    fill?: boolean;
}

/**
 * A ranked list (DESIGN 3.7): each row is a name on a small icon tile and its figure in the mono face, on a hairline
 * that is drawn thick in ink for the row's share of the largest (the "rule bar", as in ui/Table). Sources,
 * pages, countries, devices, queries.
 */
export function BarList({
    items, metric, limit = 8, showShare, formatValue, valueFormat, onItemClick, labelHeader = 'Name', valueHeader, onViewAll, viewAllTitle = 'All rows', loading, empty, className, fill,
}: BarListProps) {
    const [open, setOpen] = useState(false);
    const fmt = formatValue
        ?? (valueFormat === 'percent100' ? (v: number) => fmtPercent(v / 100, { axis: true }) : undefined)
        ?? ((v: number) => (metric === 'neutral' ? fmtFull(v) : fmtMetric(metric, v)));
    const total = items.reduce((a, b) => a + (Number.isFinite(b.value) ? b.value : 0), 0);
    const max = Math.max(0, ...items.map((i) => i.value));
    const shown = items.slice(0, limit);

    if (loading) {
        return (
            <div className={cn('flex flex-col', fill && 'flex-1', className)} aria-busy>
                {Array.from({ length: fill ? limit : Math.min(limit, 6) }, (_, i) => (
                    <div key={i} className="flex h-10 items-center gap-3 border-b border-border-subtle">
                        <Skeleton className="h-3.5" style={{ width: `${62 - i * 6}%` }} />
                        <Skeleton className="ml-auto h-3 w-10" />
                    </div>
                ))}
            </div>
        );
    }
    if (items.length === 0) return <>{empty ?? <p className="py-6 text-center text-body text-fg-muted">No data</p>}</>;

    return (
        <div className={cn(fill && 'flex flex-1 flex-col', className)}>
            <ul className="-mx-2 flex flex-col">
                {shown.map((item) => {
                    const pct = max > 0 ? (item.value / max) * 100 : 0;
                    const content = (
                        <>
                            {/* The icon sits on a small tile, like the favicons of the site rows. */}
                            {item.icon ? <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[7px] bg-subtle px-0.5 text-fg-secondary">{item.icon}</span> : null}
                            <span className="min-w-0 flex-1 truncate text-body-sm font-semibold text-fg" title={item.text}>{item.label}</span>
                            <span className="num shrink-0 pl-3 text-[12.5px] font-semibold! text-fg">{fmt(item.value)}</span>
                            {showShare ? <span className="num w-11 shrink-0 text-right text-[11.5px] text-fg-muted">{total > 0 ? fmtShare(item.value / total) : '–'}</span> : null}
                            {/* The rule bar: the row's own hairline, 2px thick in ink (lime on dark) for the share of the largest row. */}
                            <span
                                aria-hidden
                                className="pointer-events-none absolute -bottom-px left-2 h-[2px] rounded-full bg-brand"
                                style={{ width: `calc((100% - 16px) * ${(Math.max(pct, 0.8) / 100).toFixed(4)})` }}
                            />
                        </>
                    );
                    const rowCls = 'group relative flex h-10 w-full items-center gap-2.5 border-b border-border-subtle px-2 text-left transition-colors duration-120';
                    return (
                        <li key={item.key}>
                            {item.href ? (
                                <a href={item.href} className={cn(rowCls, 'hover:bg-subtle/45')}>{content}</a>
                            ) : onItemClick ? (
                                <button type="button" onClick={() => onItemClick(item)} className={cn(rowCls, 'cursor-pointer hover:bg-subtle/45')}>{content}</button>
                            ) : (
                                <div className={rowCls}>{content}</div>
                            )}
                        </li>
                    );
                })}
            </ul>
            {items.length > limit ? (
                <div className={cn('flex justify-end', fill ? 'mt-auto pt-3.5' : 'mt-3.5')}>
                    <Button variant="link" size="sm" onClick={() => (onViewAll ? onViewAll() : setOpen(true))}>
                        View all {fmtFull(items.length)}
                    </Button>
                </div>
            ) : null}
            {!onViewAll ? (
                <Drawer open={open} onOpenChange={setOpen} title={viewAllTitle} subtitle={`${fmtFull(items.length)} rows`} width="wide">
                    <Table
                        rows={items}
                        rowKey={(r) => r.key}
                        defaultSort={{ key: 'value', dir: 'desc' }}
                        pagination={{ pageSize: 50 }}
                        onRowClick={onItemClick}
                        columns={[
                            { key: 'label', header: labelHeader, cell: (r) => <span className="flex items-center gap-2">{r.icon}{r.label}</span>, sortable: true, sortValue: (r) => r.text ?? String(r.key), firstSortDir: 'asc', heat: { metric, value: (r) => r.value } },
                            { key: 'value', header: valueHeader ?? (metric === 'neutral' ? 'Value' : METRICS[metric].label), align: 'right', cell: (r) => fmt(r.value), sortable: true, sortValue: (r) => r.value },
                            ...(showShare ? [{ key: 'share', header: 'Share', align: 'right' as const, cell: (r: BarListItem) => (total > 0 ? fmtShare(r.value / total) : '–') }] : []),
                        ]}
                    />
                </Drawer>
            ) : null}
        </div>
    );
}
