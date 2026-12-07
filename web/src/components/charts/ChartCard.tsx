'use client';

import { useState, type ReactNode } from 'react';
import { BarChart3, Download, LayoutDashboard, MoreHorizontal, RotateCw, Sparkles, Table2 } from 'lucide-react';

import { cn } from '@/lib/cn';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Drawer } from '@/components/ui/Drawer';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stage, useOnStage } from '@/components/ui/Stage';

export type ChartState = 'ready' | 'loading' | 'refetching' | 'empty' | 'error';

export const CHART_HEIGHTS = { compact: 200, default: 280, large: 340 } as const;

export interface ChartCardProps {
    title: ReactNode;
    subtitle?: ReactNode;
    /** Right side of the header: legend toggles, metric picker, segmented control. */
    actions?: ReactNode;
    /** Plot height: compact 200 · default 280 · large 340, or px. Mobile caps at 220. */
    height?: keyof typeof CHART_HEIGHTS | number;
    state?: ChartState;
    /** Empty state copy: say what happened and what to do. */
    empty?: { title: ReactNode; description?: ReactNode; action?: ReactNode };
    error?: { message?: ReactNode; onRetry?: () => void };
    /** Footer note: "Data through Oct 24 · GSC is delayed about 2 days". */
    footer?: ReactNode;
    /** Overflow menu entries; each shows only when its handler is given. */
    onDownloadCsv?: () => void;
    onAddToDashboard?: () => void;
    onAskAi?: () => void;
    /** Content of the "View as table" drawer (usually a <Table>). */
    tableView?: ReactNode;
    /** Extra menu items (DropdownMenuItem elements). */
    menuItems?: ReactNode;
    /**
     * No card chrome (border, padding, shadow, radius): for a chart that sits
     * inside another card. Use this instead of `!p-0 !border-0` overrides.
     */
    bare?: boolean;
    /**
     * 'ink': the chart sits on the black stage (components/ui/Stage), for a page's lead chart. A chart inside a
     * stage (bare, in a KpiStrip) takes the on-ink header by itself.
     */
    tone?: 'surface' | 'ink';
    /** With tone="ink": the chart has several series, so they keep their metric colours instead of the lime line. */
    multiSeries?: boolean;
    children?: ReactNode;
    className?: string;
}

/** Skeleton that mirrors a chart: 3 gridline bars + a flat area block. */
export function ChartSkeleton({ height }: { height: number }) {
    return (
        <div aria-hidden className="relative flex flex-col justify-between" style={{ height }}>
            {[0, 1, 2].map((i) => <span key={i} className="block h-px w-full bg-chart-grid" />)}
            <Skeleton className="absolute inset-x-0 bottom-0 h-2/5 rounded-md opacity-70" />
        </div>
    );
}

/**
 * Card + header + overflow menu + plot area with loading / refetching / empty /
 * error states (DESIGN 3.7). Put a TimeSeriesChart, BarList or Donut inside.
 */
export function ChartCard({
    title, subtitle, actions, height = 'default', state = 'ready', empty, error, footer,
    onDownloadCsv, onAddToDashboard, onAskAi, tableView, menuItems, bare, tone = 'surface', multiSeries, children, className,
}: ChartCardProps) {
    const [tableOpen, setTableOpen] = useState(false);
    const h = typeof height === 'number' ? height : CHART_HEIGHTS[height];
    const hasMenu = Boolean(onDownloadCsv || onAddToDashboard || onAskAi || tableView || menuItems);
    const inStage = useOnStage();
    const ink = tone === 'ink' && !bare;
    // On the stage the title is the small capital line over the chart; the finding below it is the headline.
    const onInk = ink || inStage;
    const headerActions = actions || hasMenu ? (
        <>
            {actions}
            {hasMenu ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" iconOnly icon={MoreHorizontal} aria-label="Chart options" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {onDownloadCsv ? <DropdownMenuItem icon={Download} onSelect={onDownloadCsv}>Download CSV</DropdownMenuItem> : null}
                        {tableView ? <DropdownMenuItem icon={Table2} onSelect={() => setTableOpen(true)}>View as table</DropdownMenuItem> : null}
                        {onAddToDashboard ? <DropdownMenuItem icon={LayoutDashboard} onSelect={onAddToDashboard}>Add to dashboard</DropdownMenuItem> : null}
                        {onAskAi ? (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem icon={Sparkles} onSelect={onAskAi}>Ask AI about this chart</DropdownMenuItem>
                            </>
                        ) : null}
                        {menuItems}
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : null}
        </>
    ) : undefined;

    const body = (
        <>
            {state === 'refetching' ? (
                <span aria-hidden className={cn('absolute inset-x-0 top-0 h-0.5 overflow-hidden', ink ? 'rounded-t-[28px]' : !bare && 'rounded-t-card')}>
                    <span className="block h-full w-2/5 animate-progress bg-brand" />
                </span>
            ) : null}
            {onInk ? (
                <div className="mb-2.5 flex items-start justify-between gap-3">
                    <h3 className="eyebrow min-w-0 pt-2 text-fg-muted">
                        {title}
                        {subtitle ? <span className="font-semibold tracking-[0.08em] opacity-80"> · {subtitle}</span> : null}
                    </h3>
                    {headerActions ? <div className="flex shrink-0 items-center gap-1.5">{headerActions}</div> : null}
                </div>
            ) : (
                <CardHeader title={title} description={subtitle} actions={headerActions} />
            )}
            <div style={{ minHeight: state === 'ready' || state === 'refetching' ? undefined : Math.min(h, 220) }}>
                {state === 'loading' ? (
                    <ChartSkeleton height={h} />
                ) : state === 'error' ? (
                    <div className="flex items-center justify-center" style={{ minHeight: Math.min(h, 220) }}>
                        <Banner
                            variant="danger"
                            className="w-full max-w-md"
                            actions={error?.onRetry ? <Button size="sm" icon={RotateCw} onClick={error.onRetry}>Try again</Button> : undefined}
                        >
                            {error?.message ?? 'This chart could not load.'}
                        </Banner>
                    </div>
                ) : state === 'empty' ? (
                    <div className="flex items-center justify-center" style={{ minHeight: Math.min(h, 220) }}>
                        <EmptyState variant="inline" icon={BarChart3} title={empty?.title ?? 'No data for this period'} description={empty?.description} actions={empty?.action} />
                    </div>
                ) : (
                    <div className={cn('transition-opacity duration-120', state === 'refetching' && 'opacity-60')}>{children}</div>
                )}
            </div>
            {/* mt-auto: in a row of stretched cards the footnotes line up at the bottom. */}
            {footer ? <p className="mt-auto pt-3 text-meta text-fg-muted">{footer}</p> : null}
            {tableView ? (
                <Drawer open={tableOpen} onOpenChange={setTableOpen} title={typeof title === 'string' ? title : 'Data'} eyebrow="Table view" width="wide">
                    {tableView}
                </Drawer>
            ) : null}
        </>
    );

    if (ink) {
        return <Stage as="div" mono={!multiSeries} className={cn('relative flex flex-col p-5 md:p-6', className)}>{body}</Stage>;
    }
    return (
        // No overflow-hidden on the card: it clipped the footnote's first letter in the rounded
        // corner when nested (critique #10) and cut chart tooltips at the card edge. The
        // refetch bar clips itself.
        <Card
            padding={bare ? 'none' : 'md'}
            className={cn('relative flex flex-col', bare && 'border-0! bg-transparent shadow-none', className)}
        >
            {body}
        </Card>
    );
}
