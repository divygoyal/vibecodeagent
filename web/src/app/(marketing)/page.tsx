import type { Metadata } from 'next';
import Link from 'next/link';

import { HOME_FAQ, HOME_FAQ_PICK } from '@/components/marketing/home/content';
import { demoHref } from '@/components/marketing/home/demoLinks';
import { GoPublic } from '@/components/marketing/home/GoPublic';
import { HeroCopy, SECONDARY_CTA } from '@/components/marketing/home/Hero';
import { HeroDemo } from '@/components/marketing/home/HeroDemo';
import { HOME_THEME_SCRIPT } from '@/components/marketing/home/homeTheme';
import { HomeThemeSync } from '@/components/marketing/home/HomeThemeSync';
import { McpShowcase } from '@/components/marketing/home/McpShowcase';
import { HERO_BOARD_ROWS, heroBoard, isTestServer, topListing } from '@/components/marketing/home/proof';
import { Faq } from '@/components/marketing/site/Faq';
import { FinalCta } from '@/components/marketing/site/FinalCta';
import { Section, SectionHeading } from '@/components/marketing/site/Section';
import { SignInNotice } from '@/components/marketing/site/SignInNotice';
import { BRAND_NAME, SITE_URL } from '@/lib/brand';
import { FEATURES } from '@/lib/features';
import { getBoard } from '@/lib/leaderboard/server';
import { publicMcpUrl } from '@/lib/mcp/config';
import { PAID_PLANS } from '@/lib/plans';

// The page's live data is the public leaderboard (its own fetch is cached for a minute, and the window refreshes
// it in the browser); everything else is copy and sample numbers. Rebuilt at least every 10 minutes.
export const revalidate = 600;

const TITLE = `${BRAND_NAME}: All your sites. One screen. Free.`;
const DESCRIPTION =
    'Every Google Analytics 4 and Search Console site you own on one free screen, inside Claude and ChatGPT through one connector, and on a verified public leaderboard with a dofollow link and a badge. Read-only, nothing to install.';

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: '/' },
    openGraph: { title: TITLE, description: DESCRIPTION, url: '/' },
    twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const appSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: BRAND_NAME,
    url: SITE_URL,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: DESCRIPTION,
    offers: [
        { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' },
        // The paid plans sell Ask messages: listed only while the Ask chat is part of the product (lib/features.ts).
        ...(FEATURES.ask ? PAID_PLANS.map((p) => ({ '@type': 'Offer', name: p.name, price: String(p.priceUsd), priceCurrency: 'USD', description: `${p.credits} Ask messages a month` })) : []),
    ],
};

export default async function HomePage() {
    // The public board's own first rows for 28 days (same query, ranks and privacy as /leaderboard), rendered here
    // so the window's leaderboard side and the "go public" example show without JavaScript. Never sample rows.
    const testServer = testServerHost();
    const board = await getBoard({ tab: 'top', range: '28d', page: 1, page_size: HERO_BOARD_ROWS });
    const demo = demoHref('/dashboard');
    return (
        // Dark mode: stronger sparkline fills on this page (the app's 8% reads as flat on the marketing cards).
        <div className="contents dark:[--tc-spark-fill-top:24%]">
            <script dangerouslySetInnerHTML={{ __html: HOME_THEME_SCRIPT }} />
            <HomeThemeSync />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
            <SignInNotice />

            <section aria-label="Introduction" className="relative bg-canvas pb-16 md:pb-24">
                {/* Graph-paper dots and a lime glow behind the headline; both fade out before the window. */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(900px_520px_at_104%_0%,color-mix(in_srgb,var(--tc-accent)_22%,transparent),transparent_60%)] dark:opacity-40" />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--tc-fg)_8%,transparent)_1px,transparent_0)] bg-[length:28px_28px] [mask-image:linear-gradient(#000,transparent_80%)]" />
                <HeroCopy />
                {/* #tour-portfolio: the old anchor for this spot, still linked from outside. */}
                <div id="tour-portfolio" className="relative mx-auto max-w-[1200px] scroll-mt-20 px-3 sm:px-4 md:px-6">
                    <HeroDemo demoHref={demo} board={heroBoard(board, testServer)} />
                </div>
            </section>

            {/* #how-it-works: the old anchor of the section that stood here. */}
            <span id="how-it-works" aria-hidden className="block scroll-mt-20" />
            <McpShowcase serverUrl={publicMcpUrl()} />

            {/* #tour-leaderboard and #going-public: old anchors for this spot. */}
            <span id="tour-leaderboard" aria-hidden className="block scroll-mt-20" />
            <span id="going-public" aria-hidden className="block scroll-mt-20" />
            <GoPublic top={topListing(board, testServer)} />

            <Section id="faq" tone="surface" labelledBy="faq-title">
                <div className="mx-auto max-w-[800px]">
                    <SectionHeading
                        id="faq-title"
                        eyebrow="FAQ"
                        title="Before you connect"
                        description={<>More in <Link href="/security" className="text-brand-text underline underline-offset-4 hover:text-fg">Security and data</Link>, or <Link href="/contact" className="text-brand-text underline underline-offset-4 hover:text-fg">ask us</Link>.</>}
                        align="center"
                    />
                    <div className="mt-8">
                        <Faq items={HOME_FAQ_PICK.map((i) => HOME_FAQ[i]).filter(Boolean)} />
                    </div>
                </div>
            </Section>

            <FinalCta
                title="See all your sites in one place."
                description={<>Free, <span className="whitespace-nowrap">read-only</span>, nothing to install, no card.</>}
                secondary={{ href: demo, label: SECONDARY_CTA }}
            />
        </div>
    );
}

/** A dev or test server (the board holds seed listings there), by the app's own URL. */
function testServerHost(): boolean {
    try {
        return isTestServer(new URL(process.env.NEXTAUTH_URL || SITE_URL).hostname);
    } catch {
        return false;
    }
}
