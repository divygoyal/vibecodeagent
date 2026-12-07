'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { Check, ChevronDown, RotateCcw, Sparkles, X } from 'lucide-react';

import { cn } from '@/lib/cn';
import { fmtDay } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { ACTION_TYPE_LABEL, shortImpact } from './lib/actionText';
import { displayPage, pageRef } from './lib/rules';
import type { ActionImpact, ActionStatus } from './lib/types';
import { askHref } from './SiteStates';
import type { SiteActionWithStatus } from './useSiteActions';

const IMPACT: Record<ActionImpact, { label: string; bars: number }> = {
    high: { label: 'High impact', bars: 3 },
    medium: { label: 'Medium impact', bars: 2 },
    low: { label: 'Low impact', bars: 1 },
};

/**
 * Priority as signal bars (Linear-style), not a badge: 3 bars high, 2 medium, 1 low. The number of filled bars says
 * the level, so they take the colour of the text around them (no orange and blue beside the lime).
 */
export function ImpactBars({ impact, className }: { impact: ActionImpact; className?: string }) {
    const d = IMPACT[impact];
    return (
        <span className={cn('inline-flex h-3 shrink-0 items-end gap-[2px]', className)} title={d.label}>
            {[5, 8, 11].map((h, i) => (
                <span key={h} aria-hidden className={cn('w-[3px] rounded-[1px] bg-current', i < d.bars ? null : 'opacity-25')} style={{ height: h }} />
            ))}
            <span className="sr-only">{d.label}</span>
        </span>
    );
}

/** The disc at the start of a fix: its rank in lime on ink while it is open, a tick once done, a cross if dismissed. */
function FixMark({ action, rank }: { action: SiteActionWithStatus; rank?: number }) {
    if (action.status === 'done') {
        return <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg"><Check aria-hidden size={16} strokeWidth={2.6} className="stroke-keep" /></span>;
    }
    if (action.status === 'dismissed') {
        return <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-subtle text-fg-muted"><X aria-hidden size={16} strokeWidth={2.2} className="stroke-keep" /></span>;
    }
    return (
        <span className="num flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-semibold! text-[var(--tc-lime-300)]">
            {rank ?? <ImpactBars impact={action.impact} />}
        </span>
    );
}

/**
 * One "what to fix next" task as its own card, in the home page's fix design: the rank on a black disc, the title
 * with what it is about under it, and the monthly gain as the card's figure. Each number shows once; the why (on
 * the lime box), the suggested fix and the buttons open under it.
 */
export function ActionRow({ action, site, onStatus, canSave = true, defaultOpen = false, askLink, rank }: {
    action: SiteActionWithStatus;
    site: { ga4: string | null; gsc: string | null; siteHost?: string | null };
    onStatus?: (status: ActionStatus, undo: ActionStatus) => void;
    canSave?: boolean;
    defaultOpen?: boolean;
    /** Rewrites the Ask link (the home page's sample rows send it through the live demo). */
    askLink?: (href: string) => string;
    /** Place in the ranked list (1 = fix this first), shown on the disc of an open task. */
    rank?: number;
}) {
    const [open, setOpen] = useState(defaultOpen);
    const [leaving, setLeaving] = useState(false);
    const panelId = useId();
    const change = (status: ActionStatus) => {
        setLeaving(true);
        window.setTimeout(() => onStatus?.(status, action.status), 180);
    };
    const gain = shortImpact(action.expectedImpact);
    const page = action.page ? displayPage(pageRef(action.page), site.siteHost ?? null) : null;
    // The page the task is about (once: not when the title already names it); audit tasks say which check and page.
    const where = action.type === 'audit'
        ? `${ACTION_TYPE_LABEL.audit}${page ? ` · ${page === '/' ? 'homepage' : page}` : ''}`
        : page && !action.title.includes(page) ? page : ACTION_TYPE_LABEL[action.type];
    const stamp = action.status !== 'open' && action.updatedAt ? `${action.status === 'done' ? 'Done' : 'Dismissed'} ${fmtDay(action.updatedAt.slice(0, 10))}` : null;
    return (
        <li
            data-action-row
            className={cn(
                'list-none overflow-hidden rounded-[22px] border bg-surface shadow-card transition-[opacity,transform,border-color] duration-180 ease-standard motion-reduce:transition-none',
                open ? 'border-border' : 'border-border-subtle hover:border-border',
                leaving && 'translate-x-2 opacity-0',
            )}
        >
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((v) => !v)}
                className="group grid w-full min-w-0 grid-cols-[36px_minmax(0,1fr)_16px] items-center gap-x-3.5 px-4 py-3.5 text-left focus-visible:-outline-offset-4 md:grid-cols-[36px_minmax(0,1fr)_auto_16px] md:px-[18px]"
            >
                <FixMark action={action} rank={rank} />
                <span className="min-w-0">
                    <span className="block text-[14.5px] leading-[1.3] font-bold text-fg max-md:line-clamp-2 md:truncate [overflow-wrap:anywhere]">{action.title}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] leading-[1.4] text-fg-muted">
                        <span className="font-semibold text-fg-secondary">{IMPACT[action.impact].label}</span> · {where}
                        {stamp ? <span> · {stamp}</span> : null}
                    </span>
                    {/* Phones: the gain sits under the title, so the title keeps the full width. */}
                    {gain ? (
                        <span className="mt-1.5 flex items-baseline gap-1.5 md:hidden">
                            <b className="text-[17px] leading-none font-extrabold tracking-[-0.035em] text-fg tabular-nums">{gain.value}</b>
                            <span className="text-[11.5px] text-fg-muted">{gain.unit}</span>
                        </span>
                    ) : null}
                </span>
                {/* The monthly gain is the card's figure, set like the tiles' numbers. */}
                <span className="text-right max-md:hidden">
                    {gain ? (
                        <>
                            <b className="block text-[19px] leading-[1.1] font-extrabold tracking-[-0.035em] text-fg tabular-nums">{gain.value}</b>
                            <span className="block text-[11.5px] leading-[1.3] text-fg-muted">{gain.unit}</span>
                        </>
                    ) : null}
                </span>
                <ChevronDown aria-hidden size={16} className={cn('shrink-0 text-fg-muted transition-transform duration-180 ease-enter group-hover:text-fg', open && 'rotate-180')} />
            </button>
            {open ? (
                <div id={panelId} className="px-4 pb-[18px] md:pr-[18px] md:pl-[68px]">
                    <div className="rounded-[16px] bg-accent-soft px-4 py-3.5">
                        <span className="eyebrow text-accent-text">Why it matters</span>
                        <p className="mt-1.5 text-[13.5px] leading-[1.5] font-semibold text-fg [overflow-wrap:anywhere]">{action.summary}</p>
                        {!gain ? <p className="mt-1 text-body-sm font-medium text-fg-secondary">{action.expectedImpact}</p> : null}
                    </div>
                    <p className="eyebrow mt-4 text-fg-muted">Suggested fix</p>
                    <ol className="mt-2 list-decimal space-y-1 pl-[18px] text-body-sm leading-[1.55] text-fg-secondary marker:font-mono marker:text-[11.5px] marker:text-fg-muted">
                        {action.fix.map((f) => <li key={f} className="pl-1">{f}</li>)}
                    </ol>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Button asChild size="sm" variant="primary" icon={Sparkles}>
                            <Link href={(askLink ?? String)(askHref(action.askPrompt, site, 'site:actions'))} title="Opens Ask with this question (uses 1 message)">Ask AI about this</Link>
                        </Button>
                        {canSave && onStatus ? (
                            action.status === 'open' ? (
                                <>
                                    <Button size="sm" variant="secondary" icon={Check} onClick={() => change('done')}>Mark done</Button>
                                    <Button size="sm" variant="ghost" icon={X} onClick={() => change('dismissed')}>Dismiss</Button>
                                </>
                            ) : (
                                <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => change('open')}>Reopen</Button>
                            )
                        ) : null}
                    </div>
                </div>
            ) : null}
        </li>
    );
}

/** A stack of fix cards (each task is its own card, 10px apart). */
export function ActionList({ children, className }: { children: React.ReactNode; className?: string }) {
    return <ul className={cn('m-0 flex flex-col gap-2.5 p-0', className)}>{children}</ul>;
}
