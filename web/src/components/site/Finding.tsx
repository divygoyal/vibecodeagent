'use client';

import { Lightbulb, Minus, TrendingDown, TrendingUp } from 'lucide-react';

import { cn } from '@/lib/cn';
import { Skeleton } from '@/components/ui/Skeleton';
import { useOnStage } from '@/components/ui/Stage';
import { findingParts, type Finding } from './lib/findings';

/**
 * The one-line, rule-based finding above a chart ("Clicks up 18% vs previous
 * 28 days, led by /pricing (+340 clicks)."). Written by fixed rules from the
 * numbers on screen, so it costs nothing and never invents a cause.
 *
 * On the ink stage it is the chart's headline: the claim in the display face with its figure in lime, and what it
 * is measured against as a caption under it.
 */
export function FindingLine({ finding, loading, className }: { finding: Finding | null | undefined; loading?: boolean; className?: string }) {
    const onStage = useOnStage();
    if (loading) return <Skeleton className={cn(onStage ? 'mb-4 h-7 w-1/2' : 'mb-3 h-4 w-2/3', className)} />;
    if (!finding) return null;
    if (onStage) return <FindingHeadline finding={finding} className={cn('mb-4', className)} />;
    const Icon = finding.tone === 'good' || finding.tone === 'bad'
        ? (/\bdown\b/.test(finding.text) ? TrendingDown : TrendingUp)
        : finding.tone === 'flat' ? Minus : Lightbulb;
    // On a white card the finding is a note: the brand's lime box (grey when nothing moved, coral when it fell).
    const box = finding.tone === 'bad' ? 'bg-down-soft' : finding.tone === 'flat' ? 'bg-subtle' : 'bg-accent-soft';
    const tone = finding.tone === 'bad' ? 'text-down' : finding.tone === 'flat' ? 'text-fg-muted' : 'text-accent-text';
    return (
        <p className={cn('mb-3.5 flex items-start gap-2.5 rounded-[14px] px-3.5 py-2.5 text-body-sm font-medium text-fg', box, className)}>
            <Icon aria-hidden size={16} strokeWidth={2} className={cn('stroke-keep mt-px shrink-0', tone)} />
            <span className="min-w-0 text-pretty">{finding.text}</span>
        </p>
    );
}

/** The on-ink form: "Users up 13.4%." big, "vs previous 28 days, led by Organic Search (+2,741 users)" under it. */
export function FindingHeadline({ finding, className, size = 'md' }: { finding: Finding; className?: string; size?: 'md' | 'lg' }) {
    const p = findingParts(finding.text);
    // A fall is marked in the "down" red, anything else in lime: the colour says good or bad, the word says which way.
    const mark = finding.tone === 'bad' ? 'text-down' : 'text-accent';
    return (
        <div className={className}>
            <p className={cn('font-display font-semibold tracking-[-0.035em] text-balance text-white', size === 'lg' ? 'text-[30px] leading-[1.08]' : 'text-[22px] leading-[1.15] md:text-[24px]')}>
                {p.before}
                {p.figure ? <span className={mark}>{p.figure}</span> : null}
                {p.after}
            </p>
            {p.rest ? <p className="mt-1.5 max-w-[70ch] text-body-sm text-pretty text-fg-secondary">{p.rest}</p> : null}
        </div>
    );
}
