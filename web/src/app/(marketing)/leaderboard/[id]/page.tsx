import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, ExternalLink, ShieldCheck } from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Favicon } from '@/components/ui/Favicon';
import { VerificationBadge, VerifiedMark } from '@/components/leaderboard/shared';
import { CATEGORY_LABELS, RANGE_NAMES } from '@/lib/leaderboard/constants';
import { EmbedCard, LiveNow, OfferSection, ProfileTrend, RangeSwitch, ShareButton } from '@/components/leaderboard/ProfileClient';
import { Breakdowns, FactsCard, KpiGrid, OpenToLine, regionName, SimilarCard, SlotsCard } from '@/components/leaderboard/ProfileSections';
import { DEFAULT_RANGE, SITE_ORIGIN } from '@/lib/leaderboard/constants';
import { fmtDay } from '@/lib/format';
import { freshness, metricText } from '@/lib/leaderboard/format';
import { getProfile, parseRange } from '@/lib/leaderboard/server';
import { jsonLdString } from '@/lib/leaderboard/jsonld';
import { canonicalRedirect } from '@/lib/leaderboard/canonical';
import { badgeEligible } from '@/lib/leaderboard/trafficBadge';
import type { ProfilePayload, RangeKey } from '@/lib/leaderboard/types';

// Server rendered per request; the data fetch is cached 60 s.
export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
    const { id } = await params;
    const sp = await searchParams;
    const p = await getProfile(id, parseRange(sp.range));
    if (!p) return { title: 'Site not found', robots: { index: false, follow: false } };

    const visitors = metricText(p.kpis?.visitors);
    const title = visitors
        ? `${p.name}: ${visitors} visitors a month | ${BRAND_NAME}`
        : `${p.name} on the ${BRAND_NAME} verified traffic leaderboard`;
    const description = p.description
        || `${p.name} on the ${BRAND_NAME} verified traffic leaderboard.${visitors ? ` ${visitors} visitors in the last 28 days (Google Analytics). Owner verified in Google Search Console.` : ''}`;
    // Relative: resolved against metadataBase (the brand's site URL), like every other page's canonical.
    const canonical = `/leaderboard/${p.slug || p.id}`;
    const indexable = p.status === 'ranked' && !sp.range;
    return {
        // The page title gets "| TrafficClaw" from the root template only when it does not already name it.
        title: { absolute: title.includes(BRAND_NAME) ? title : `${title} | ${BRAND_NAME}` },
        description,
        alternates: { canonical },
        robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
        openGraph: { title, description, url: canonical, siteName: BRAND_NAME, type: 'profile' },
        twitter: { card: 'summary_large_image', title, description },
    };
}

/**
 * Where the site stands, as the lime tile of the page's head: its place on the whole board for the chosen range and,
 * when it has a category, its place there. A site that is not ranked yet gets a quiet outlined tile that says why.
 */
function RankTile({ p, range, categoryName }: { p: ProfilePayload; range: RangeKey; categoryName: string | null }) {
    const g = p.growth;
    if (p.status === 'pending' || !g || g.rank_overall === null) {
        return (
            <aside aria-label="Rank" className="flex flex-col rounded-[28px] border border-dashed border-border-strong p-6 md:p-7">
                <p className="eyebrow text-fg-muted">Rank</p>
                <p className="mt-3 font-display text-[1.75rem] leading-[1.08] font-semibold tracking-[-0.035em] text-fg">Not ranked yet</p>
                <p className="mt-2 text-body text-fg-secondary">A site gets its rank once its owner is verified in Google Search Console.</p>
                <Link href="/leaderboard" className="link-brand tap-area mt-auto inline-flex items-center gap-1.5 pt-5 text-body">
                    See the leaderboard
                    <ArrowRight aria-hidden size={16} strokeWidth={2} />
                </Link>
            </aside>
        );
    }
    const total = g.rank_overall_total ?? g.rank_overall;
    return (
        <aside aria-label="Rank" className="flex flex-col rounded-[28px] bg-[var(--tc-lime-300)] p-6 text-[var(--tc-lime-950)] md:p-7">
            <p className="eyebrow opacity-70">Rank · {RANGE_NAMES[range]}</p>
            <p className="mt-2 font-display text-[clamp(4.25rem,10vw,6.25rem)] leading-[0.88] font-extrabold tracking-[-0.06em] tabular-nums">
                <span className="mr-[0.02em] text-[0.62em] font-bold opacity-55">#</span>{g.rank_overall}
            </p>
            <p className="mt-3 text-[15.5px] leading-6 font-bold">of {total.toLocaleString('en-US')} {total === 1 ? 'site' : 'sites'} on the leaderboard</p>
            {g.rank_category !== null && categoryName ? (
                <p className="mt-3 inline-flex h-8 items-center self-start rounded-full bg-[var(--tc-gray-900)] px-3.5 text-body-sm font-bold text-[var(--tc-lime-300)]">
                    #{g.rank_category} in {categoryName}
                </p>
            ) : null}
            <Link href="/leaderboard" className="tap-area mt-auto inline-flex items-center gap-1.5 self-start pt-6 text-body font-bold underline decoration-[var(--tc-lime-950)]/35 decoration-2 underline-offset-4 hover:decoration-[var(--tc-lime-950)]">
                See the leaderboard
                <ArrowRight aria-hidden size={16} strokeWidth={2} />
            </Link>
        </aside>
    );
}

export default async function ProfilePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
    const { id } = await params;
    const sp = await searchParams;
    const range = parseRange(sp.range);
    const p = await getProfile(id, range);
    if (!p) notFound();

    // An id (or any other spelling the admin API resolves) goes to the canonical slug. Unknown
    // or retired slugs never resolve, so they fall through to notFound() above.
    const canonical = canonicalRedirect(id, p);
    if (canonical) {
        // Temporary redirect: the slug itself can change again.
        redirect(`/leaderboard/${canonical}${range !== DEFAULT_RANGE ? `?range=${encodeURIComponent(range)}` : ''}`);
    }

    const slug = p.slug || String(p.id);
    const profileUrl = `${SITE_ORIGIN}/leaderboard/${slug}`;
    const host = (p.website_url || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const pending = p.status === 'pending';
    const updated = freshness(p.updated_at);

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `${p.name} on ${BRAND_NAME}`,
        url: profileUrl,
        breadcrumb: {
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Leaderboard', item: `${SITE_ORIGIN}/leaderboard` },
                { '@type': 'ListItem', position: 2, name: p.name, item: profileUrl },
            ],
        },
        mainEntity: { '@type': 'Organization', name: p.name, description: p.description || undefined, url: p.website_url || undefined, logo: p.logo_url || undefined },
    };

    // "Other" says nothing about a site, so it is not shown as its category (nor as a place to rank in).
    const categoryName = p.category && p.category !== 'Other' ? CATEGORY_LABELS[p.category] ?? p.category : null;
    // What stands behind the numbers, as short checked facts under the name.
    const trust: string[] = [];
    if (!pending) {
        trust.push(p.verification.label);
        if (p.verification.ga4_connected && p.verification.level === 'owner' && host) trust.push(`GA4 data stream matches ${host}`);
        if (p.verification.checked_at) trust.push(`Checked ${fmtDay(p.verification.checked_at.slice(0, 10))}`);
        if (updated.text) trust.push(`Numbers ${updated.text.charAt(0).toLowerCase() + updated.text.slice(1)}`);
    }

    return (
        <main className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-8 md:px-6">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-body-sm text-fg-muted">
                    <Link href="/leaderboard" className="hover:text-fg hover:underline">Leaderboard</Link>
                    <span aria-hidden>/</span>
                    <span className="truncate text-fg-secondary">{p.name}</span>
                </nav>
                <div className="flex items-center gap-2">
                    {!pending ? <ShareButton url={profileUrl} title={`${p.name} on the ${BRAND_NAME} verified traffic leaderboard`} ogPath={`/leaderboard/${slug}/opengraph-image`} /> : null}
                    {p.website_url ? (
                        <Button asChild variant="secondary" size="md" trailingIcon={<ExternalLink aria-hidden size={16} strokeWidth={1.75} />}>
                            <a href={p.website_url} target="_blank" rel="noopener noreferrer">Visit site</a>
                        </Button>
                    ) : null}
                </div>
            </div>

            {pending ? (
                <div className="mt-4">
                    <Banner variant="warn" title="Pending verification">
                        This site is listed but its owner has not been verified in Google Search Console yet, so no numbers are shown and it is not ranked.
                    </Banner>
                </div>
            ) : null}

            {/* The head: who the site is, what stands behind its numbers, and where it ranks. */}
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
                <section aria-labelledby="profile-name" className="relative overflow-hidden rounded-[28px] border border-border-subtle bg-surface p-6 shadow-card md:p-8">
                    <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(58%_95%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_24%,transparent),transparent_62%)] dark:opacity-35" />
                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
                        {/* A site without an icon of its own shows its initial on the soft accent (the span), not a grey gap. */}
                        <Favicon host={host || p.name} size={64} className="rounded-[18px] [&:is(span)]:bg-accent-soft [&:is(span)]:font-extrabold [&:is(span)]:text-accent-text [&:is(span)]:ring-0" />
                        <div className="min-w-0 flex-1">
                            <p className="eyebrow flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-fg-muted">
                                <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[var(--tc-gray-900)] px-2.5 text-[10.5px] leading-none font-extrabold tracking-[0.14em] text-[var(--tc-lime-300)]">
                                    <span aria-hidden className="size-[7px] rounded-full bg-[var(--tc-lime-300)]" />
                                    Verified traffic
                                </span>
                                {categoryName ? <span>{categoryName}</span> : null}
                                {p.country ? <span>{regionName(p.country)}</span> : null}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                                <h1 id="profile-name" className="font-display text-[clamp(2rem,4.8vw,3.25rem)] leading-[1.02] font-semibold tracking-[-0.045em] [overflow-wrap:anywhere] text-fg">{p.name}</h1>
                                {pending ? <VerificationBadge v={p.verification} /> : <VerifiedMark v={p.verification} size={26} />}
                                {p.live.enabled ? <LiveNow entryId={p.id} /> : null}
                            </div>
                            {p.description ? <p className="mt-3 max-w-[62ch] text-[17px] leading-[1.55] text-pretty text-fg-secondary">{p.description}</p> : null}
                            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2.5">
                                {host ? (
                                    // The listing's link back to the site: a plain followed link (no rel="nofollow").
                                    <a href={p.website_url || '#'} target="_blank" rel="noopener noreferrer" className="link-brand inline-flex min-w-0 items-center gap-1 text-body-lg">
                                        <span className="truncate">{host}</span>
                                        <ArrowUpRight aria-hidden size={16} strokeWidth={2.2} className="shrink-0" />
                                    </a>
                                ) : null}
                                <OpenToLine p={p} />
                            </div>
                            {trust.length ? (
                                <ul aria-label="Verification" className="mt-5 flex flex-wrap gap-2">
                                    {trust.map((t, i) => (
                                        <li key={t} className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 text-body-sm font-medium text-fg-secondary">
                                            {i === 0 ? <ShieldCheck aria-hidden size={14} strokeWidth={2} className="shrink-0 text-accent-text" /> : <Check aria-hidden size={14} strokeWidth={2.4} className="shrink-0 text-accent-text" />}
                                            <span className="truncate">{t}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                        </div>
                    </div>
                </section>

                <RankTile p={p} range={range} categoryName={categoryName} />
            </div>

            {!pending ? (
                <>
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                        <p className="eyebrow text-fg-muted">{RANGE_NAMES[range]} versus the period before</p>
                        <RangeSwitch range={range} />
                    </div>

                    <div className="mt-3"><KpiGrid p={p} /></div>

                    {p.series ? (
                        <div className="mt-3">
                            <ProfileTrend series={p.series} range={range} name={p.name} deltas={{ users: p.kpis?.visitors?.delta_pct ?? null, clicks: p.kpis?.clicks?.delta_pct ?? null }} />
                        </div>
                    ) : null}

                    <div className="mt-3 flex flex-col gap-3">
                        <Breakdowns p={p} />
                        <FactsCard p={p} />
                        <SlotsCard p={p} />
                        <OfferSection idOrSlug={slug} siteName={p.name} openTo={p.open_to} slots={p.ad_slots} initialSlotId={Number(Array.isArray(sp.slot) ? sp.slot[0] : sp.slot) || null} />
                        {p.similar.length ? (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                                <EmbedCard origin={SITE_ORIGIN} slug={slug} id={p.id} name={p.name} liveEnabled={p.live.enabled} trafficBadge={badgeEligible(p)} />
                                <SimilarCard p={p} />
                            </div>
                        ) : (
                            <EmbedCard wide origin={SITE_ORIGIN} slug={slug} id={p.id} name={p.name} liveEnabled={p.live.enabled} trafficBadge={badgeEligible(p)} />
                        )}
                    </div>
                </>
            ) : null}

            {/* The way in for the next owner, on the ink panel that closes the marketing pages. */}
            <section aria-labelledby="own-profile-title" className="mt-10 flex flex-col gap-7 rounded-[30px] bg-[radial-gradient(60%_120%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_16%,transparent)_0%,transparent_60%)] bg-ink px-6 py-10 text-ink-fg md:flex-row md:items-center md:justify-between md:px-12 md:py-12">
                <div className="min-w-0">
                    <p className="eyebrow text-ink-fg-3">Your site next</p>
                    <h2 id="own-profile-title" className="mt-3 font-display text-[clamp(1.75rem,3.6vw,2.5rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-balance text-white">Get your own verified profile.</h2>
                    <p className="mt-3 max-w-[54ch] text-lead text-pretty text-ink-fg-2">Free. A rank on the board, a dofollow link to your site and a badge. You choose which numbers are public.</p>
                </div>
                <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col xl:flex-row">
                    <Button asChild variant="accent" size="xl" trailingIcon={<ArrowRight aria-hidden size={18} strokeWidth={2} />}>
                        <Link href="/leaderboard/join">Add your site, free</Link>
                    </Button>
                    <Link href="/leaderboard" className="inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-white/8 px-5 text-[15px] font-extrabold text-ink-fg ring-1 ring-white/15 transition-colors duration-120 hover:bg-white/14">
                        See the leaderboard
                    </Link>
                </div>
            </section>
        </main>
    );
}
