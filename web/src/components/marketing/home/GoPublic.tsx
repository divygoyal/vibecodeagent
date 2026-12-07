import Link from 'next/link';
import { Activity, ArrowRight, ArrowUpRight, Check, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { badgeSvg, type BadgeTheme, type BadgeVariant } from '@/lib/leaderboard/badgeSvg';
import type { EmbedPayload } from '@/lib/leaderboard/types';
import { SiteIcon } from '../site/SiteIcon';
import { PrivacyToy } from './PrivacyToy';
import type { TopListing } from './proof';

/** The badge drawn when the board is still empty: a plainly labelled example, never shown next to real rows. */
const EXAMPLE_BADGE: EmbedPayload = {
    id: 0,
    slug: 'your-site',
    name: 'yoursite.com',
    logo_url: null,
    website_url: 'https://yoursite.com',
    category: null,
    verification: { level: 'owner', label: 'Verified owner (Search Console)', ga4_connected: true, ranked: true, checked_at: null },
    range: '28d',
    visitors: { mode: 'range', label: '10K–50K', delta_pct: null },
    clicks: null,
    spark: null,
    rank_overall: null,
    rank_category: null,
    live_enabled: false,
    updated_at: null,
};

const STEPS = ['Connect Google', 'Pick a site you own', 'Flip the switch'];

/** The leaderboard's own badge, drawn by the same function as the image a listing embeds (lib/leaderboard/badgeSvg). */
function BadgeArt({ data, variant, theme, className }: { data: EmbedPayload; variant: BadgeVariant; theme: BadgeTheme; className?: string }) {
    const svg = badgeSvg({ data, variant, theme, brand: BRAND_NAME }).replace(/^<\?xml[^>]*\?>\s*/, '');
    return <span className={cn('block [&>svg]:block [&>svg]:h-auto [&>svg]:max-w-full', className)} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** "▲ 174%" / "▼ 18.4%" as the board writes a change. */
function Change({ pct }: { pct: number }) {
    const a = Math.abs(pct);
    return (
        <span className={pct >= 0 ? 'text-up' : 'text-down'}>
            <span aria-hidden className="mr-[0.12em] inline-block -translate-y-[0.14em] text-[0.56em]">{pct >= 0 ? '▲' : '▼'}</span>{a >= 100 ? Math.round(a) : a.toFixed(1)}%
            <span className="sr-only">{pct >= 0 ? ' up' : ' down'}</span>
        </span>
    );
}

/**
 * "Go public": what listing a site on the leaderboard gets its owner, as five tiles: the public page (the site that
 * is first on the board right now, as a live example), the dofollow link, the badge (drawn from that same listing),
 * the privacy choice, and the three steps. When the board is empty the page and the badge are a labelled example.
 */
export function GoPublic({ top }: { top: TopListing | null }) {
    const row = top?.row ?? null;
    const badge = top?.badge ?? EXAMPLE_BADGE;
    const live = Boolean(top) && !top?.sample;
    const external = row ? /^https?:/.test(row.href) : false;

    return (
        <section id="go-public" aria-labelledby="go-public-title" className="scroll-mt-20 bg-canvas py-16 md:py-24">
            <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                <div className="grid grid-cols-1 items-end gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <div>
                        <p className="eyebrow flex items-center gap-2.5 text-fg-muted">
                            <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[var(--tc-gray-900)] px-2.5 text-[10.5px] leading-none font-extrabold tracking-[0.14em] text-[var(--tc-lime-300)]">
                                <span aria-hidden className="size-[7px] rounded-full bg-[var(--tc-lime-300)]" />
                                Public
                            </span>
                            The verified leaderboard
                        </p>
                        <h2 id="go-public-title" className="mt-4 font-display text-[clamp(2.125rem,4.4vw,3.375rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance text-fg">
                            List your site. Get a <span className="marker">dofollow link</span> and a badge.
                        </h2>
                    </div>
                    <p className="max-w-[52ch] text-[17px] leading-[1.55] text-pretty text-fg-secondary lg:pb-1.5">
                        Flip one switch on any site you own in Search Console. It ranks on the public board with numbers straight from Google, its page links back to you, and you get a badge for your own site.
                    </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-3.5 md:mt-12 md:grid-cols-6 lg:grid-cols-12">
                    {/* The public page */}
                    <article className="flex flex-col rounded-[28px] border border-border-subtle bg-surface p-6 shadow-card md:col-span-6 md:p-8 lg:col-span-7">
                        <div className="flex items-center justify-between gap-3">
                            <p className="eyebrow text-fg-muted">Your page on the leaderboard</p>
                            <span className={cn('eyebrow inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5', live ? 'bg-[var(--tc-gray-900)] text-[var(--tc-lime-300)]' : 'border border-border text-fg-muted')}>
                                {live ? <span aria-hidden className="size-[6px] rounded-full bg-[var(--tc-lime-300)]" /> : null}
                                {live ? 'Live example' : 'Example'}
                            </span>
                        </div>

                        <div className="mt-6 flex items-center gap-4">
                            {row ? (
                                // A site without an icon of its own shows its initial on the soft accent (the span), not a grey gap.
                                <SiteIcon host={row.host ?? row.name} size={64} className="rounded-[18px] [&:is(span)]:bg-accent-soft [&:is(span)]:font-extrabold [&:is(span)]:text-accent-text [&:is(span)]:ring-0" />
                            ) : (
                                <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-[18px] bg-[var(--tc-gray-900)] font-display text-[1.75rem] font-extrabold text-[var(--tc-lime-300)]">Y</span>
                            )}
                            <div className="min-w-0">
                                <p className="flex items-center gap-2 font-display text-[clamp(1.375rem,2.6vw,1.75rem)] leading-tight font-semibold tracking-[-0.035em] text-fg">
                                    <span className="truncate">{row ? row.name : 'Your site'}</span>
                                    {!row || row.level === 'owner' ? (
                                        <span className="inline-flex shrink-0" title="Verified owner in Google Search Console, checked daily"><ShieldCheck aria-label="Verified owner" size={20} strokeWidth={2} className="text-accent-text" /></span>
                                    ) : row.level === 'ga4' ? (
                                        <span className="inline-flex shrink-0" title="Google Analytics connected"><Activity aria-label="Google Analytics connected" size={20} strokeWidth={2} className="text-fg-muted" /></span>
                                    ) : null}
                                </p>
                                <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                    <span className="inline-flex min-w-0 items-center gap-1 text-body-lg font-bold text-fg underline decoration-[var(--tc-accent-deep)] decoration-2 underline-offset-4">
                                        <span className="truncate">{row?.host ?? 'yoursite.com'}</span>
                                        <ArrowUpRight aria-hidden size={15} strokeWidth={2.2} className="shrink-0" />
                                    </span>
                                    <span className="inline-flex h-[22px] items-center rounded-full bg-accent px-2.5 text-[10px] leading-none font-extrabold tracking-[0.1em] text-accent-fg uppercase">Dofollow</span>
                                </p>
                            </div>
                        </div>

                        <dl className="mt-7 grid grid-cols-3 divide-x divide-border-subtle rounded-[20px] border border-border-subtle bg-canvas">
                            <div className="min-w-0 px-3 py-4 sm:px-4 md:px-5">
                                <dt className="eyebrow text-fg-muted">Rank</dt>
                                <dd className="mt-2 text-[clamp(1.25rem,3.2vw,2.125rem)] leading-none font-extrabold tracking-[-0.045em] text-fg tabular-nums">{row ? `#${row.rank}` : '#1'}</dd>
                                <dd className="mt-1.5 truncate text-meta text-fg-muted">{top ? `of ${top.total.toLocaleString('en-US')} ${top.total === 1 ? 'site' : 'sites'}` : 'be the first'}</dd>
                            </div>
                            <div className="min-w-0 px-3 py-4 sm:px-4 md:px-5">
                                <dt className="eyebrow truncate text-fg-muted">Visitors</dt>
                                <dd className="mt-2 truncate text-[clamp(1.25rem,3.2vw,2.125rem)] leading-none font-extrabold tracking-[-0.045em] text-fg tabular-nums">{row ? row.visitors ?? 'Hidden' : '10K–50K'}</dd>
                                <dd className="mt-1.5 truncate text-meta text-fg-muted">last 28 days</dd>
                            </div>
                            <div className="min-w-0 px-3 py-4 sm:px-4 md:px-5">
                                <dt className="eyebrow text-fg-muted">Change</dt>
                                <dd className="mt-2 text-[clamp(1.25rem,3.2vw,2.125rem)] leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap tabular-nums">
                                    {row && row.deltaPct !== null && row.deltaPct !== 0 ? <Change pct={row.deltaPct} /> : <span className="text-fg-muted">—</span>}
                                </dd>
                                <dd className="mt-1.5 truncate text-meta text-fg-muted">vs previous</dd>
                            </div>
                        </dl>

                        <p className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-6 text-body text-fg-secondary">
                            <span>{row ? (live ? `${row.name} is first on the board today.` : 'Seed data on a test server.') : 'An example of the page your site gets.'} Ownership is checked in Search Console every day.</span>
                            {row ? (
                                <Link href={row.href} prefetch={false} className="link-brand tap-area inline-flex items-center gap-1.5" {...(external ? { target: '_blank', rel: 'noopener' } : {})}>
                                    Open its page
                                    <ArrowRight aria-hidden size={16} strokeWidth={2} />
                                </Link>
                            ) : null}
                        </p>
                    </article>

                    {/* The link */}
                    <article className="flex flex-col rounded-[28px] bg-[var(--tc-lime-300)] p-6 text-[var(--tc-lime-950)] md:col-span-6 md:p-8 lg:col-span-5">
                        <p className="eyebrow opacity-70">The link</p>
                        <h3 className="mt-3 font-display text-[clamp(2.5rem,5vw,3.75rem)] leading-[0.96] font-extrabold tracking-[-0.055em]">Dofollow.</h3>
                        <p className="mt-4 max-w-[36ch] text-[15.5px] leading-[1.55] font-medium opacity-80">
                            Your public page links to your site with a normal link that search engines can follow.
                        </p>
                        {/* Where the link sits: on the site's public page, pointing at the site. */}
                        <div aria-hidden className="mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[12.5px] leading-none font-bold">
                            <span className="inline-flex h-9 items-center gap-2 rounded-full bg-white/55 px-3.5">
                                <span className="size-2 rounded-full bg-[var(--tc-lime-950)]" />
                                Your page<span className="max-sm:hidden">&nbsp;on the board</span>
                            </span>
                            <span className="flex min-w-6 flex-1 items-center">
                                <span className="h-0 flex-1 border-t-2 border-dashed border-[var(--tc-lime-950)]/45" />
                                <ArrowRight size={16} strokeWidth={2.6} className="-ml-1 shrink-0" />
                            </span>
                            <span className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--tc-gray-900)] px-3.5 text-[var(--tc-lime-300)]">yoursite.com</span>
                        </div>
                        <div className="mt-auto pt-7">
                            <code className="block overflow-x-auto rounded-[16px] bg-[var(--tc-gray-900)] px-4 py-3.5 font-mono text-[12.5px] leading-6 whitespace-nowrap text-white/90 [scrollbar-width:none]">
                                <span className="text-white/45">&lt;a</span> href=<span className="text-[var(--tc-lime-300)]">&quot;https://yoursite.com&quot;</span><span className="text-white/45">&gt;</span>yoursite.com<span className="text-white/45">&lt;/a&gt;</span>
                            </code>
                            <p className="mt-3 flex items-center gap-2 text-body-sm font-bold">
                                <Check aria-hidden size={15} strokeWidth={3} />
                                No rel=&quot;nofollow&quot; on it
                            </p>
                        </div>
                    </article>

                    {/* The badge */}
                    <article className="flex flex-col rounded-[28px] bg-[radial-gradient(70%_90%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_14%,transparent)_0%,transparent_62%)] bg-ink p-6 text-ink-fg md:col-span-3 md:p-8 lg:col-span-5">
                        <p className="eyebrow text-ink-fg-3">The badge</p>
                        <h3 className="mt-3 font-display text-[1.75rem] leading-[1.08] font-semibold tracking-[-0.035em] text-balance text-white">A badge that updates itself.</h3>
                        <p className="mt-3 max-w-[38ch] text-body-lg text-ink-fg-2">Paste one line of HTML on your site. It shows your verified numbers and links to your page.</p>
                        <div className="mt-6 flex flex-col items-start gap-3">
                            <BadgeArt data={badge} variant="stats" theme="light" />
                            <BadgeArt data={badge} variant="minimal" theme="dark" />
                        </div>
                        <p className="mt-auto pt-6 text-meta text-ink-fg-3">
                            {live ? `${badge.name}'s badge, from today's numbers.` : 'An example badge.'} Light or dark, four layouts.
                        </p>
                    </article>

                    {/* The privacy choice */}
                    <article className="flex flex-col rounded-[28px] border border-border-subtle bg-surface p-6 shadow-card md:col-span-3 md:p-7 lg:col-span-4">
                        <p className="eyebrow text-fg-muted">Your call</p>
                        <h3 className="mt-3 font-display text-[1.5rem] leading-[1.1] font-semibold tracking-[-0.035em] text-fg">You choose what shows.</h3>
                        <p className="mt-2 mb-5 text-body text-fg-secondary">For every number: exact, a range, or hidden. You can make the site private again at any time.</p>
                        <div className="mt-auto"><PrivacyToy /></div>
                    </article>

                    {/* The steps */}
                    <article className="flex flex-col rounded-[28px] border border-dashed border-border-strong p-6 md:col-span-6 md:p-7 lg:col-span-3">
                        <p className="eyebrow text-fg-muted">Three steps</p>
                        <ol className="mt-4 flex flex-col gap-3 md:max-lg:flex-row md:max-lg:flex-wrap md:max-lg:gap-x-6">
                            {STEPS.map((step, i) => (
                                <li key={step} className="flex items-center gap-3 text-body-lg font-bold text-fg">
                                    <span aria-hidden className="num flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--tc-gray-900)] text-[12px] font-semibold text-[var(--tc-lime-300)]">{i + 1}</span>
                                    {step}
                                </li>
                            ))}
                        </ol>
                        <div className="mt-auto pt-6">
                            <Button asChild variant="primary" size="lg" className="w-full md:max-lg:w-auto" trailingIcon={<ArrowRight aria-hidden size={16} strokeWidth={2} />}>
                                <Link href="/leaderboard/join">Add your site, free</Link>
                            </Button>
                            <Link href="/leaderboard" className="link-brand tap-area mt-3.5 inline-flex items-center gap-1.5 text-body md:max-lg:ml-5">
                                See the leaderboard
                                <ArrowRight aria-hidden size={16} strokeWidth={2} />
                            </Link>
                        </div>
                    </article>
                </div>
            </div>
        </section>
    );
}
