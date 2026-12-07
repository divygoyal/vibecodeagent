'use client';

import type { ReactNode } from 'react';

import { fmtDateRange } from '@/lib/format';
import { Favicon } from '@/components/ui/Favicon';
import { DateRangeControl, useDateRange } from '@/components/shell/DateRangeControl';
import { PageHeader } from '@/components/shell/PageHeader';
import { SubtitleSegments } from '@/components/shell/SubtitleSegments';
import { subtitleSegments } from '@/lib/subtitleSegments';
import { PeriodStepper } from './chart/ChartExtras';
import { useSite } from './useSiteData';

export interface SiteHeaderProps {
    /** 'Overview', 'Traffic', ... shown after the host. */
    section?: string;
    /** First fact of the subtitle: 'Google Analytics 4 · Acme Web'. */
    source?: ReactNode;
    /** Use the Search Console days (end 2 days ago) in the subtitle and hide 24 hours. */
    search?: boolean;
    /**
     * The page shows both sources (Overview, Pages, Actions): name both windows when the site has both
     * ("Traffic Sep 30 – Oct 27 · Search Sep 29 – Oct 26"), as they end on different days.
     */
    both?: boolean;
    /** Extra actions before the date range control. */
    actions?: ReactNode;
    tabs?: ReactNode;
    /** Hide the date range (Actions, Audit, Realtime, Retention). */
    noRange?: boolean;
    /** With noRange: what the page covers instead ("Last 30 minutes · updates every 30 s"). */
    rangeNote?: ReactNode;
    backHref?: string;
    title?: ReactNode;
}

/** Site page header: favicon + host, range facts, date range control last (no source badges: the subtitle names the source). */
export function SiteHeader({ section, source, search, both, actions, tabs, noRange, rangeNote, backHref, title }: SiteHeaderProps) {
    const { site, label, gsc, hasGa4, hasGsc } = useSite();
    const dr = useDateRange();
    // A Search-Console-only site has no GA4 days: its pages cover the Search Console window.
    const searchDays = search || (hasGsc && !hasGa4);
    const r = searchDays ? dr.resolvedSearch : dr.resolved;
    const s = dr.resolvedSearch;
    const range = both && hasGa4 && hasGsc && (r.start !== s.start || r.end !== s.end)
        ? `Traffic ${fmtDateRange(r.start, r.end)} · Search ${fmtDateRange(s.start, s.end)}${dr.compareLabel ? ` · ${dr.compareLabel}` : ''}`
        : `${fmtDateRange(r.start, r.end)}${r.prevStart && r.prevEnd ? ` vs ${fmtDateRange(r.prevStart, r.prevEnd)}` : ''}`;
    const facts = subtitleSegments<ReactNode>([source, noRange ? rangeNote : range]);
    return (
        <PageHeader
            backHref={backHref}
            // The site's icon on a white tile, like the rows of the portfolio.
            icon={site ? (
                <span className="flex size-10 items-center justify-center rounded-[13px] border border-border-subtle bg-surface shadow-xs max-md:size-8 max-md:rounded-[10px]">
                    <Favicon host={gsc ?? site.host} size={24} />
                </span>
            ) : undefined}
            title={title ?? (
                // The section is the marked word of the title: "acmeanalytics.example Traffic", with the lime band under "Traffic".
                // On a narrow screen the site's name gives way (it is also in the top bar); the section word never does.
                section ? (
                    <span className="flex min-w-0 items-baseline gap-x-[0.28em]" title={`${label} ${section}`}>
                        {/* The space is for the heading's text (a screen reader, a copy); the gap draws it. */}
                        <span className="min-w-0 truncate">{label}{' '}</span>
                        <span className="marker shrink-0">{section}</span>
                    </span>
                ) : label
            )}
            eyebrow={facts.length ? <SubtitleSegments items={facts} /> : undefined}
            actions={actions || !noRange ? (
                <>
                    {actions}
                    {noRange ? null : (
                        <span className="flex shrink-0 items-center gap-1">
                            <PeriodStepper search={searchDays} />
                            <DateRangeControl searchOnly={searchDays} />
                        </span>
                    )}
                </>
            ) : undefined}
            tabs={tabs}
        />
    );
}
