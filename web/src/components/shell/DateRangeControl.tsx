'use client';

import { useCallback, useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { parseAsString, useQueryStates } from 'nuqs';

import { cn } from '@/lib/cn';
import {
    COMPARE_OPTIONS, compareSuffix, normalizeDateRange, presetDef, QUICK_PRESETS, RANGE_PRESETS, resolveWindow, toLegacyRange,
    type CompareMode, type DateRangeValue, type RangePreset, type ResolvedDateRange,
} from '@/lib/dateRange';
import { fmtDateRange, fmtMonthYear } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useWorkspace } from './workspaceContext';

const QUERY = { range: parseAsString, compare: parseAsString, from: parseAsString, to: parseAsString };

export interface DateRangeState {
    /** Canonical value: { preset, compare, from?, to? }. */
    value: DateRangeValue;
    setValue: (v: DateRangeValue) => void;
    setPreset: (p: RangePreset) => void;
    setCompare: (c: CompareMode) => void;
    /** GA4 days (complete days: ends yesterday). lib/dateRange resolveWindow, the app's one window rule. */
    resolved: ResolvedDateRange;
    /** Search Console days (ends 2 days ago, the usual GSC delay). */
    resolvedSearch: ResolvedDateRange;
    /** 'Last 28 days' */
    label: string;
    /** 'vs previous 28 days' ('' when compare is none). */
    compareLabel: string;
    /** Nearest legacy key for old APIs ('30d'). */
    legacyRange: string;
}

/**
 * The page date range (DESIGN 3.3). Lives in the URL (?range=28d&compare=prev,
 * custom: &from=2026-09-01&to=2026-09-30) so every view is linkable; falls back
 * to the range saved in the workspace, then to 3 months. Changing it saves the
 * preset to the workspace (all pages, all devices) and moves old pages along.
 *
 * Render inside <Suspense> (AppShell wraps page content already).
 */
export function useDateRange(): DateRangeState {
    const ws = useWorkspace();
    const [q, setQ] = useQueryStates(QUERY, { history: 'replace', shallow: true, scroll: false });
    const fallback = useMemo(() => normalizeDateRange({ range: ws.rangeKey }), [ws.rangeKey]);
    const value = useMemo(() => (q.range ? normalizeDateRange(q, fallback) : fallback), [q, fallback]);
    const { saveWorkspace } = ws;

    const setValue = useCallback((v: DateRangeValue) => {
        void setQ({
            range: v.preset,
            compare: v.compare,
            from: v.preset === 'custom' ? v.from ?? null : null,
            to: v.preset === 'custom' ? v.to ?? null : null,
        });
        // Custom ranges stay in the URL only; presets are remembered everywhere.
        if (v.preset !== 'custom') void saveWorkspace({ range: v.preset });
    }, [setQ, saveWorkspace]);

    return useMemo(() => {
        const now = new Date();
        return {
            value,
            setValue,
            setPreset: (p: RangePreset) => setValue({ ...value, preset: p, from: undefined, to: undefined }),
            setCompare: (c: CompareMode) => setValue({ ...value, compare: c }),
            resolved: resolveWindow(value, 'ga4', { now }),
            resolvedSearch: resolveWindow(value, 'gsc', { now }),
            label: presetDef(value.preset).label,
            compareLabel: compareSuffix(value),
            legacyRange: toLegacyRange(value.preset),
        };
    }, [value, setValue]);
}

export interface DateRangeControlProps {
    /** Hide 'Last 24 hours' (Search Console pages). */
    searchOnly?: boolean;
    /** Hide the compare section. */
    hideCompare?: boolean;
    className?: string;
}

/**
 * ( 7d | 28d | 3m ) [calendar]: the quick presets plus a popover with every
 * preset, a custom range calendar and "Compare to". Put it last (rightmost)
 * in PageHeader actions.
 */
export function DateRangeControl({ searchOnly, hideCompare, className }: DateRangeControlProps) {
    const { value, setValue, setPreset, setCompare } = useDateRange();
    const [open, setOpen] = useState(false);
    const [customOpen, setCustomOpen] = useState(value.preset === 'custom');
    const quick = (QUICK_PRESETS as RangePreset[]).includes(value.preset) ? value.preset : null;
    const triggerLabel = value.preset === 'custom' && value.from && value.to ? fmtDateRange(value.from, value.to) : presetDef(value.preset).short;

    return (
        <div className={cn('flex shrink-0 items-center gap-2', className)}>
            <SegmentedControl
                ariaLabel="Date range"
                value={quick}
                onChange={(p) => setPreset(p as RangePreset)}
                options={QUICK_PRESETS.map((p) => ({ value: p, label: presetDef(p).short }))}
            />
            <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setCustomOpen(value.preset === 'custom'); }}>
                <PopoverTrigger asChild>
                    {quick ? (
                        <Button variant="secondary" iconOnly icon={CalendarDays} aria-label="More date ranges" />
                    ) : (
                        // A range that is not one of the quick ones is the chosen control: filled, like a chosen segment.
                        <button
                            type="button"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand pr-3 pl-3.5 text-[12.5px] leading-4 font-bold text-brand-fg transition-colors duration-120 hover:bg-brand-hover"
                        >
                            <CalendarDays aria-hidden size={15} strokeWidth={1.75} />
                            <span className="num font-semibold!">{triggerLabel}</span>
                            <ChevronDown aria-hidden size={14} />
                        </button>
                    )}
                </PopoverTrigger>
                <PopoverContent align="end" className={cn('p-1.5', customOpen ? 'w-auto max-w-[calc(100vw-16px)]' : 'w-72')} aria-label="Date range">
                    <div className={cn(customOpen && 'md:flex')}>
                        <div className={cn(customOpen && 'md:w-60 md:border-r md:border-border-subtle')} role="listbox" aria-label="Presets">
                            {RANGE_PRESETS.filter((p) => !(searchOnly && p.ga4Only)).map((p) => {
                                const active = value.preset === p.value;
                                return (
                                    <button
                                        key={p.value}
                                        type="button"
                                        role="option"
                                        aria-selected={active}
                                        onClick={() => {
                                            if (p.value === 'custom') {
                                                setCustomOpen(true);
                                                return;
                                            }
                                            setPreset(p.value);
                                            setOpen(false);
                                        }}
                                        className={cn('flex h-[34px] w-full items-center gap-2 rounded-[10px] px-2.5 text-left text-body text-fg hover:bg-subtle', active ? 'font-bold' : 'font-medium')}
                                    >
                                        <span className="flex-1">{p.label}</span>
                                        {active ? <Check aria-hidden size={16} strokeWidth={1.75} /> : null}
                                    </button>
                                );
                            })}
                            {hideCompare ? null : (
                                <>
                                    <div className="-mx-1.5 my-1.5 h-px bg-border-subtle" />
                                    <p className="eyebrow px-2.5 pt-2 pb-1.5 text-fg-muted">Compare to</p>
                                    <div role="radiogroup" aria-label="Compare to">
                                        {COMPARE_OPTIONS.map((c) => (
                                            <button
                                                key={c.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={value.compare === c.value}
                                                onClick={() => setCompare(c.value)}
                                                className="flex h-[34px] w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-body font-medium text-fg hover:bg-subtle"
                                            >
                                                {/* The app's radio: an ink disc with the lime dot (ui/Checkbox). */}
                                                <span aria-hidden className={cn('flex size-[18px] items-center justify-center rounded-full border', value.compare === c.value ? 'border-brand bg-brand' : 'border-border-strong')}>
                                                    {value.compare === c.value ? <span className="size-2 rounded-full bg-[var(--tc-lime-300)] dark:bg-[var(--tc-gray-900)]" /> : null}
                                                </span>
                                                {c.label}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                        {customOpen ? (
                            <RangeCalendar
                                from={value.preset === 'custom' ? value.from : undefined}
                                to={value.preset === 'custom' ? value.to : undefined}
                                onApply={(from, to) => {
                                    setValue({ preset: 'custom', compare: value.compare, from, to });
                                    setOpen(false);
                                }}
                            />
                        ) : null}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}

// ─── Custom range calendar ──────────────────────────────────────────────────

function isoOf(y: number, m: number, d: number) {
    return new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
}

function MonthGrid({ year, month, from, to, hover, today, onPick, onHover }: {
    year: number; month: number; from: string | null; to: string | null; hover: string | null; today: string;
    onPick: (iso: string) => void; onHover: (iso: string | null) => void;
}) {
    const first = new Date(Date.UTC(year, month, 1));
    const offset = (first.getUTCDay() + 6) % 7; // Monday first
    const daysIn = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const end = to ?? (from && hover && hover >= from ? hover : null);
    return (
        <div className="w-[224px]">
            <p className="mb-2.5 text-center text-title-sm text-fg">{fmtMonthYear(first)}</p>
            <div className="grid grid-cols-7 gap-y-0.5 text-center">
                {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <span key={d} className="eyebrow pb-1 text-fg-muted">{d}</span>)}
                {Array.from({ length: offset }, (_, i) => <span key={`b${i}`} />)}
                {Array.from({ length: daysIn }, (_, i) => {
                    const iso = isoOf(year, month, i + 1);
                    const future = iso > today;
                    const isStart = iso === from;
                    const isEnd = iso === end;
                    const isEdge = isStart || isEnd;
                    const spans = Boolean(from && end && from !== end);
                    const inRange = Boolean(from && end && iso > from && iso < end);
                    const col = (offset + i) % 7;
                    // One state per day, each with its own classes: cn() does not merge, so two colours on one
                    // element would leave the stylesheet's order to pick.
                    const band = inRange
                        ? cn('bg-brand-soft', (col === 0 || i === 0) && 'rounded-l-full', (col === 6 || i === daysIn - 1) && 'rounded-r-full')
                        : isEdge && spans && !(isStart && isEnd)
                            // The band runs half-way under each end, so the two discs sit on it.
                            ? (isStart ? 'bg-[linear-gradient(to_right,transparent_50%,var(--tc-brand-soft)_50%)]' : 'bg-[linear-gradient(to_left,transparent_50%,var(--tc-brand-soft)_50%)]')
                            : null;
                    const disc = isEdge
                        ? 'bg-brand font-semibold! text-brand-fg group-hover/day:bg-brand-hover'
                        : inRange
                            ? 'text-brand-soft-fg group-hover/day:bg-surface/70'
                            : future
                                ? 'text-fg-faint' // faint-ok: future days are disabled
                                : 'text-fg group-hover/day:bg-subtle';
                    return (
                        <button
                            key={iso}
                            type="button"
                            disabled={future}
                            aria-pressed={isEdge}
                            aria-label={iso}
                            onClick={() => onPick(iso)}
                            onMouseEnter={() => onHover(iso)}
                            onMouseLeave={() => onHover(null)}
                            className={cn('group/day flex h-8 w-full items-center justify-center disabled:cursor-not-allowed', band)}
                        >
                            <span className={cn('num flex size-8 items-center justify-center rounded-full text-[12.5px] transition-colors duration-80', disc)}>
                                {i + 1}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function RangeCalendar({ from: initFrom, to: initTo, onApply }: { from?: string; to?: string; onApply: (from: string, to: string) => void }) {
    const today = new Date().toISOString().slice(0, 10);
    const anchor = initTo ?? today;
    const [view, setView] = useState(() => {
        const d = new Date(`${anchor}T00:00:00Z`);
        return { y: d.getUTCFullYear(), m: d.getUTCMonth() - 1 };
    });
    const [from, setFrom] = useState<string | null>(initFrom ?? null);
    const [to, setTo] = useState<string | null>(initTo ?? null);
    const [hover, setHover] = useState<string | null>(null);
    const left = new Date(Date.UTC(view.y, view.m, 1));
    const right = new Date(Date.UTC(view.y, view.m + 1, 1));
    const shift = (n: number) => setView((v) => {
        const d = new Date(Date.UTC(v.y, v.m + n, 1));
        return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
    const pick = (iso: string) => {
        if (!from || to) {
            setFrom(iso);
            setTo(null);
        } else if (iso < from) {
            setFrom(iso);
        } else {
            setTo(iso);
        }
    };
    return (
        <div className="border-t border-border-subtle p-3 md:border-t-0">
            <div className="mb-2 flex items-center justify-between">
                <Button variant="ghost" size="sm" iconOnly icon={ChevronLeft} aria-label="Previous month" onClick={() => shift(-1)} />
                <span className="text-meta text-fg-muted">{from ? (to ? fmtDateRange(from, to) : 'Pick the end date') : 'Pick the start date'}</span>
                <Button variant="ghost" size="sm" iconOnly icon={ChevronRight} aria-label="Next month" onClick={() => shift(1)} />
            </div>
            <div className="flex gap-4">
                <MonthGrid year={left.getUTCFullYear()} month={left.getUTCMonth()} from={from} to={to} hover={hover} today={today} onPick={pick} onHover={setHover} />
                <div className="hidden md:block">
                    <MonthGrid year={right.getUTCFullYear()} month={right.getUTCMonth()} from={from} to={to} hover={hover} today={today} onPick={pick} onHover={setHover} />
                </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
                <Button size="sm" variant="primary" disabled={!from || !to} onClick={() => from && to && onApply(from, to)}>Apply</Button>
            </div>
        </div>
    );
}
