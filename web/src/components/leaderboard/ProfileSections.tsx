import Link from 'next/link';
import { Globe } from 'lucide-react';

import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Favicon } from '@/components/ui/Favicon';
import { BarList } from '@/components/charts/BarList';
import { TileSpark } from '@/components/charts/TileSpark';
import { billingPeriodSuffix, formatCents } from '@/lib/adSlots';
import { cn } from '@/lib/cn';
import { fmtDay, fmtFull } from '@/lib/format';
import { CATEGORY_LABELS, OPEN_TO_OPTIONS, profilePath, RANGE_PREV_NAMES } from '@/lib/leaderboard/constants';
import { durationText, engagementText } from '@/lib/leaderboard/format';
import { channelColor, deviceColor } from '@/lib/metrics';
import type { CountMetric, EngagementMetric, ProfilePayload, RangeKey } from '@/lib/leaderboard/types';
import { PctDelta, CountValue } from './shared';
import { RequestSlotButton } from './ProfileClient';

function flag(iso2?: string): string | null {
    if (!iso2 || iso2.length !== 2) return null;
    const up = iso2.toUpperCase();
    return String.fromCodePoint(...[...up].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function hostOf(url: string | null): string {
    return (url || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
}

type TileTone = 'ink' | 'accent' | 'plain';

/** Fill and colour scope per tone (styles/tokens.css, tile scopes): visitors is the black tile and search clicks the lime one, as in the app. */
const TILE_TONE: Record<TileTone, string> = {
    ink: 'tc-on-ink border-transparent bg-ink',
    accent: 'tc-on-accent border-transparent bg-accent',
    plain: 'border-border-subtle bg-surface shadow-card',
};

const TILE_BOX = 'relative flex min-h-[136px] min-w-0 flex-col overflow-hidden rounded-[24px] border px-5 pt-[18px]';
const TILE_NUMBER = 'text-[clamp(1.75rem,3.6vw,2.625rem)] leading-none font-extrabold tracking-[-0.045em] text-fg';

/**
 * A number the owner shares, in the app's tile language: a small capital label, the figure (or the range), its
 * change against the period before, and the trend along the bottom edge when the owner shares the daily series.
 */
export function KpiTile({ label, tone = 'plain', value, sub, range, spark }: {
    label: string;
    tone?: TileTone;
    value: CountMetric | null;
    sub?: string;
    range: RangeKey;
    /** One value per day (exact numbers, or the 0 to 100 shape of a range). */
    spark?: Array<number | null> | null;
}) {
    if (!value) return null;
    const hasSpark = Boolean(spark && spark.filter((v) => v !== null).length > 2);
    return (
        <div className={cn(TILE_BOX, hasSpark ? 'pb-12' : 'pb-[18px]', TILE_TONE[tone])}>
            <span className="eyebrow block truncate text-fg-muted">{label}</span>
            <span className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <CountValue m={value} bold={false} className={TILE_NUMBER} />
                <PctDelta pct={value.delta_pct} size="md" comparisonLabel={`versus ${RANGE_PREV_NAMES[range]}`} />
            </span>
            <span className="mt-1.5 text-meta text-fg-muted">{sub ?? `vs ${RANGE_PREV_NAMES[range]}`}</span>
            {hasSpark ? <TileSpark values={spark as Array<number | null>} /> : null}
        </div>
    );
}

export function EngagementTile({ e }: { e: EngagementMetric | null }) {
    if (!e) return null;
    return (
        <div className={cn(TILE_BOX, 'pb-[18px]', TILE_TONE.plain)}>
            <span className="eyebrow block truncate text-fg-muted">Engagement</span>
            <span className={cn('mt-2.5 tabular-nums', TILE_NUMBER)}>{engagementText(e)}</span>
            <span className="mt-1.5 text-meta text-fg-muted">
                {e.mode === 'exact' && e.avg_session_seconds !== null ? `Avg. session ${durationText(e.avg_session_seconds)}` : 'engagement rate'}
            </span>
        </div>
    );
}

/** Tiles per row, by how many numbers the owner shares: a row is always full, never a pair with a hole beside it. */
const KPI_COLS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-2 lg:grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4' };

export function KpiGrid({ p }: { p: ProfilePayload }) {
    const k = p.kpis;
    if (!k) return null;
    const trend = (s: NonNullable<ProfilePayload['series']>['visitors'] | undefined) => (s ? s.points.map((x) => x.v) : null);
    const tiles = [
        k.visitors ? <KpiTile key="v" label="Visitors" tone="ink" value={k.visitors} range={p.range} spark={trend(p.series?.visitors)} /> : null,
        k.clicks ? <KpiTile key="c" label="Search clicks" tone="accent" value={k.clicks} range={p.range} spark={trend(p.series?.clicks)} /> : null,
        k.pageviews ? <KpiTile key="p" label="Pageviews" value={k.pageviews} range={p.range} /> : null,
        k.impressions ? <KpiTile key="i" label="Search impressions" value={k.impressions} range={p.range} /> : null,
        k.engagement ? <EngagementTile key="e" e={k.engagement} /> : null,
    ].filter(Boolean).slice(0, 4);
    if (tiles.length === 0) {
        return (
            <Card className="text-body text-fg-muted">The owner does not share numbers on this profile. Verification and the daily check still apply.</Card>
        );
    }
    return <div className={cn('grid gap-3', KPI_COLS[tiles.length])}>{tiles}</div>;
}

export function Breakdowns({ p }: { p: ProfilePayload }) {
    const b = p.breakdowns;
    const cards: React.ReactNode[] = [];
    if (b.countries?.length) {
        cards.push(
            <Card key="countries">
                <CardHeader title="Top countries" description="Share of visitors" />
                <BarList
                    metric="users"
                    limit={6}
                    valueFormat="percent100"
                    items={b.countries.map((c) => ({ key: c.name, label: c.name, text: c.name, value: c.share, icon: flag(c.iso2) ? <span aria-hidden className="text-body-lg leading-none">{flag(c.iso2)}</span> : undefined }))}
                />
            </Card>,
        );
    }
    if (b.channels?.length) {
        cards.push(
            <Card key="channels">
                <CardHeader title="Traffic sources" description="Share of sessions by channel" />
                <BarList
                    metric="sessions"
                    limit={6}
                    valueFormat="percent100"
                    items={b.channels.map((c) => ({ key: c.name, label: c.name, text: c.name, value: c.share, icon: <span aria-hidden className="size-2 rounded-full" style={{ background: channelColor(c.name) }} /> }))}
                />
            </Card>,
        );
    }
    if (b.devices?.length) {
        cards.push(
            <Card key="devices">
                <CardHeader title="Devices" description="Share of visitors" />
                <BarList
                    metric="users"
                    limit={4}
                    valueFormat="percent100"
                    items={b.devices.map((c) => ({ key: c.name, label: <span className="capitalize">{c.name}</span>, text: c.name, value: c.share, icon: <span aria-hidden className="size-2 rounded-full" style={{ background: deviceColor(c.name) }} /> }))}
                />
            </Card>,
        );
    }
    if (b.pages?.length) {
        const hasViews = b.pages.some((x) => x.views !== undefined);
        cards.push(
            <Card key="pages">
                <CardHeader title="Top pages" description={hasViews ? 'Pageviews' : 'Share of pageviews'} />
                <BarList
                    metric="pageviews"
                    limit={6}
                    valueFormat={hasViews ? undefined : 'percent100'}
                    items={b.pages.map((x) => ({ key: x.path, label: x.path, text: x.path, value: hasViews ? (x.views ?? 0) : x.share }))}
                />
            </Card>,
        );
    }
    if (b.queries?.length) {
        const hasClicks = b.queries.some((x) => x.clicks !== undefined);
        cards.push(
            <Card key="queries" className="lg:col-span-2">
                <CardHeader title="Top search queries" description={hasClicks ? 'Google clicks' : 'Most clicked, in order'} />
                {hasClicks ? (
                    <BarList metric="clicks" limit={8} items={b.queries.map((x) => ({ key: x.query, label: x.query, text: x.query, value: x.clicks ?? 0 }))} />
                ) : (
                    <ol className="flex flex-col">
                        {b.queries.slice(0, 8).map((x, i) => (
                            <li key={x.query} className="flex h-9 items-center gap-3 text-body text-fg">
                                <span className="w-5 text-right text-meta text-fg-muted tabular-nums">{i + 1}</span>
                                <span className="truncate">{x.query}</span>
                            </li>
                        ))}
                    </ol>
                )}
            </Card>,
        );
    }
    if (cards.length === 0) return null;
    return <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">{cards}</div>;
}

/** "China" for "CN"; the code itself when the runtime has no name for it. */
export function regionName(iso2: string): string {
    try {
        return new Intl.DisplayNames(['en'], { type: 'region' }).of(iso2.toUpperCase()) ?? iso2;
    } catch {
        return iso2;
    }
}

/**
 * What else is known about the site, as one card of facts in columns: where it ranks in its category, its best day,
 * since when it is listed, its top country and what the owner wrote about themself. (The changes against the period
 * before are on the tiles and the overall rank is in the page's head, so neither is repeated here.)
 */
export function FactsCard({ p }: { p: ProfilePayload }) {
    const g = p.growth;
    // "Other" says nothing about a site: no category fact and no rank inside it.
    const category = p.category && p.category !== 'Other' ? CATEGORY_LABELS[p.category] ?? p.category : null;
    const facts: Array<{ label: string; value: React.ReactNode }> = [];
    if (g && g.rank_category !== null && category) {
        facts.push({ label: `Rank in ${category}`, value: <>#{g.rank_category}<span className="font-medium text-fg-muted"> of {g.rank_category_total}</span></> });
    } else if (category) {
        facts.push({ label: 'Category', value: category });
    }
    if (g?.best_day) {
        facts.push({ label: 'Best day', value: <>{fmtDay(g.best_day.date)}{g.best_day.value !== undefined ? <span className="font-medium text-fg-muted"> · {fmtFull(g.best_day.value)} visitors</span> : null}</> });
    }
    if (p.created_at) facts.push({ label: 'Listed since', value: fmtDay(p.created_at.slice(0, 10)) });
    if (p.country) facts.push({ label: 'Top country', value: <>{flag(p.country) ? <span aria-hidden className="mr-1.5">{flag(p.country)}</span> : null}{regionName(p.country)}</> });
    if (p.founder_name) facts.push({ label: 'Founder', value: p.founder_name });
    if (p.twitter_handle) {
        facts.push({ label: 'On X', value: <a className="link-brand" href={`https://x.com/${p.twitter_handle}`} target="_blank" rel="noopener noreferrer nofollow">@{p.twitter_handle}</a> });
    }
    if (p.topic_labels?.length) facts.push({ label: 'Audience topics', value: p.topic_labels.join(', ') });
    if (facts.length === 0) return null;
    return (
        <Card>
            <CardHeader title="About this site" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3 lg:grid-cols-4">
                {facts.map((f) => (
                    <div key={f.label} className="min-w-0">
                        <dt className="eyebrow truncate text-fg-muted">{f.label}</dt>
                        <dd className="mt-1.5 text-body-lg font-bold text-fg">{f.value}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    );
}

export function SlotsCard({ p }: { p: ProfilePayload }) {
    if (p.ad_slots.length === 0) return null;
    return (
        <Card id="sponsor" className="scroll-mt-24">
            <CardHeader title="Sponsor this site" description="Prices are set by the owner. Payment and delivery are arranged directly with them." />
            <ul className="divide-y divide-border-subtle">
                {p.ad_slots.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                        <div className="min-w-0 flex-1 basis-48">
                            <p className="text-body font-semibold text-fg">{s.name}</p>
                            {s.preview_note ? <p className="text-body-sm text-fg-muted">{s.preview_note}</p> : null}
                        </div>
                        <p className="text-body font-medium text-fg tabular-nums">{formatCents(s.price_cents)} <span className="font-normal text-fg-muted">{billingPeriodSuffix(s.billing_period)}</span></p>
                        <p className="w-24 text-body-sm text-fg-muted">{s.quantity_open > 0 ? `${s.quantity_open} of ${s.quantity_total} open` : 'Sold out'}</p>
                        {s.quantity_open > 0 ? <RequestSlotButton slotId={s.id} /> : <Badge variant="neutral">Sold out</Badge>}
                    </li>
                ))}
            </ul>
        </Card>
    );
}

export function SimilarCard({ p }: { p: ProfilePayload }) {
    if (p.similar.length === 0) return null;
    return (
        <Card>
            <CardHeader title="Similar sites" description={p.category ? `More in ${p.category}` : undefined} />
            <ul className="flex flex-col gap-2.5 pointer-coarse:gap-0">
                {p.similar.map((s) => (
                    <li key={s.id} className="flex items-center gap-2.5">
                        <Favicon host={s.name} size={24} />
                        <Link href={profilePath(s)} className="min-w-0 flex-1 truncate text-body font-medium text-fg hover:underline pointer-coarse:py-1.5">{s.name}</Link>
                        <span className="text-body-sm text-fg-secondary"><CountValue m={s.visitors} bold={false} /></span>
                    </li>
                ))}
            </ul>
        </Card>
    );
}

export function OpenToLine({ p }: { p: ProfilePayload }) {
    if (p.open_to.length === 0) return null;
    return (
        <p className="flex flex-wrap items-center gap-2 text-body-sm text-fg-secondary">
            <span className="font-medium text-fg">Open to</span>
            {p.open_to.map((o) => (
                <a key={o} href={o === 'sponsorships' && p.ad_slots.length ? '#sponsor' : '#offers'} className="relative rounded-full border border-border bg-surface px-2.5 py-0.5 text-meta font-medium text-fg-secondary transition-colors hover:border-border-strong hover:text-fg pointer-coarse:after:absolute pointer-coarse:after:-inset-x-0.5 pointer-coarse:after:-inset-y-1.5">
                    {OPEN_TO_OPTIONS.find((x) => x.value === o)?.label}
                </a>
            ))}
        </p>
    );
}

export function SiteLine({ p }: { p: ProfilePayload }) {
    const host = hostOf(p.website_url);
    if (!host) return null;
    return (
        <a href={p.website_url || '#'} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-body text-brand-text hover:underline">
            <Globe aria-hidden size={14} /> {host}
        </a>
    );
}

