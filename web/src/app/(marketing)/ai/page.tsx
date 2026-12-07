import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ArrowRight, Eye, ListChecks, Lock, Plug, Undo2, type LucideIcon } from 'lucide-react';

import { CopyButton } from '@/components/connect-ai/CopyButton';
import { SetupTabs } from '@/components/connect-ai/SetupTabs';
import { TOOL_SUMMARIES } from '@/components/connect-ai/toolSummaries';
import { AiAppLogos } from '@/components/marketing/home/AiAppLogos';
import { McpChatWindow } from '@/components/marketing/home/McpChatWindow';
import { ConnectGoogleButton } from '@/components/marketing/site/ConnectGoogleButton';
import { Faq, type FaqItem } from '@/components/marketing/site/Faq';
import { FinalCta } from '@/components/marketing/site/FinalCta';
import { cn } from '@/lib/cn';
import { publicMcpUrl } from '@/lib/mcp/config';

export const metadata: Metadata = {
    title: 'Use your Google Analytics and Search Console in ChatGPT and Claude',
    description: 'Connect Google Analytics 4 and Search Console to Claude, ChatGPT, Gemini CLI, Cursor and any MCP app. Ask about every site you own. Read-only, you choose the sites, free.',
    alternates: { canonical: '/ai' },
    openGraph: {
        title: 'Use your Google Analytics and Search Console in ChatGPT and Claude',
        description: 'One connector for all your GA4 properties and Search Console sites. Read-only and free.',
        url: '/ai',
    },
};

const STEPS: ReadonlyArray<{ title: string; text: string }> = [
    { title: 'Copy the server URL', text: 'One URL for every app and for every site you own.' },
    { title: 'Add it to your AI app', text: 'Paste it as a custom connector or MCP server. The steps for each app are below.' },
    { title: 'Sign in and pick sites', text: 'Sign in with Google and choose what the app may read. Then ask in plain words.' },
];

/** Step tiles in the tile language: lime, ink, white. */
const STEP_TONE = [
    { box: 'bg-[var(--tc-lime-300)] text-[var(--tc-lime-950)]', disc: 'bg-[var(--tc-gray-900)] text-[var(--tc-lime-300)]', text: 'opacity-80' },
    { box: 'bg-ink text-ink-fg', disc: 'bg-[var(--tc-lime-300)] text-[var(--tc-lime-950)]', text: 'text-ink-fg-2' },
    { box: 'border border-border-subtle bg-surface text-fg shadow-card', disc: 'bg-[var(--tc-gray-900)] text-[var(--tc-lime-300)]', text: 'text-fg-secondary' },
] as const;

const TRY_ASKING: ReadonlyArray<{ area: string; prompt: string }> = [
    { area: 'Search', prompt: 'Which of my sites lost the most clicks this month, and why?' },
    { area: 'Traffic', prompt: 'Where do visitors from ChatGPT land on my site?' },
    { area: 'Growth', prompt: 'What should I fix first on my main site?' },
    { area: 'SEO', prompt: 'Where are my quick SEO wins on example.com?' },
    { area: 'Indexing', prompt: 'Is my new blog post indexed?' },
    { area: 'Right now', prompt: 'How many people are on my site right now?' },
];

/** The 13 tools by what they are for (every tool once; components/connect-ai/toolSummaries.ts has the words). */
const TOOL_GROUPS: ReadonlyArray<{ title: string; hint: string; names: readonly string[] }> = [
    { title: 'Across your sites', hint: 'Answers first: what changed, and where', names: ['list_sites', 'portfolio_summary', 'site_health', 'top_movers', 'compare_periods'] },
    { title: 'Search Console', hint: 'Queries, pages and indexing', names: ['seo_opportunities', 'gsc_search_analytics', 'gsc_inspect_url', 'page_detail'] },
    { title: 'Google Analytics', hint: 'Any report, live visitors, field names', names: ['ga4_run_report', 'ga4_realtime', 'ga4_metadata', 'trafficclaw_help'] },
];

const PROMISES: ReadonlyArray<{ icon: LucideIcon; title: string; text: string; tone: 'ink' | 'accent' | 'plain' }> = [
    { icon: Eye, title: 'Read-only', text: 'No tool can change anything in Analytics, Search Console or TrafficClaw.', tone: 'ink' },
    { icon: ListChecks, title: 'You choose the sites', text: 'Share all of your sites or a few, and hide search queries per app if you prefer.', tone: 'accent' },
    { icon: Undo2, title: 'Revoke any time', text: 'Disconnect an app in your dashboard and it loses access within seconds.', tone: 'plain' },
];

const PROMISE_TONE = {
    ink: { box: 'bg-ink text-ink-fg', icon: 'bg-white/10 text-[var(--tc-lime-300)]', text: 'text-ink-fg-2', title: 'text-white' },
    accent: { box: 'bg-[var(--tc-lime-300)] text-[var(--tc-lime-950)]', icon: 'bg-[var(--tc-gray-900)] text-[var(--tc-lime-300)]', text: 'opacity-80', title: '' },
    plain: { box: 'border border-border-subtle bg-surface text-fg shadow-card', icon: 'bg-subtle text-fg', text: 'text-fg-secondary', title: '' },
} as const;

const FAQ: FaqItem[] = [
    { q: 'Is it really free?', a: 'Yes. The connector is free for every TrafficClaw account, with a fair-use limit of about 60 tool calls a minute. Your AI app writes the answers, so there is nothing for us to charge for.' },
    { q: 'Which apps work?', a: 'Claude (web, desktop and mobile), ChatGPT, Claude Code, Gemini CLI, Cursor, VS Code with GitHub Copilot, Windsurf and any app that connects to remote MCP servers over HTTP. Apps without OAuth can use a personal API key.' },
    { q: 'What can the AI see?', a: 'Aggregate numbers from the GA4 properties and Search Console sites you choose: sessions, users, clicks, impressions, page paths and, unless you turn them off, search queries. No emails, no visitor-level data, nothing outside Analytics and Search Console.' },
    { q: 'Can it change anything?', a: 'No. Every tool is read-only, and TrafficClaw only asks Google for read-only access.' },
    { q: 'Can I try it without my own data?', a: 'Yes. On the approval screen choose "Use demo data instead". You get synthetic example sites, no Google account needed, so you can see every tool answer before you connect your own.' },
    { q: 'How do I disconnect?', a: 'Open Connect AI in your TrafficClaw dashboard and press Revoke next to the app. It loses access within seconds.' },
];

/** A section's head in the home page's type: eyebrow, a big display title, one line under it. */
function Head({ id, eyebrow, title, text, center }: { id: string; eyebrow: string; title: ReactNode; text?: ReactNode; center?: boolean }) {
    return (
        <div className={cn(center ? 'mx-auto max-w-[720px] text-center' : 'max-w-[760px]')}>
            <p className="eyebrow text-fg-muted">{eyebrow}</p>
            <h2 id={id} className="mt-3 font-display text-[clamp(1.875rem,3.8vw,2.875rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-balance text-fg">{title}</h2>
            {text ? <p className={cn('mt-4 text-[17px] leading-[1.55] text-pretty text-fg-secondary', center && 'mx-auto max-w-[60ch]')}>{text}</p> : null}
        </div>
    );
}

export default function AiConnectorPage() {
    const url = publicMcpUrl();
    const byName = new Map(TOOL_SUMMARIES.map((t) => [t.name, t]));
    return (
        <div className="bg-canvas text-fg">
            {/* The connector: what it is, the address to copy, and a conversation in Claude that uses it. */}
            <section aria-labelledby="ai-title" className="relative overflow-hidden pb-12 md:pb-16">
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(900px_520px_at_104%_0%,color-mix(in_srgb,var(--tc-accent)_22%,transparent),transparent_60%)] dark:opacity-40" />
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--tc-fg)_8%,transparent)_1px,transparent_0)] bg-[length:28px_28px] [mask-image:linear-gradient(#000,transparent_80%)]" />
                <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-4 pt-10 md:px-6 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
                    <div className="min-w-0">
                        <p className="eyebrow flex flex-wrap items-center gap-2.5 text-fg-muted">
                            <span className="inline-flex h-6 items-center rounded-full bg-[var(--tc-gray-900)] px-2.5 text-[10.5px] leading-none font-extrabold tracking-[0.14em] text-[var(--tc-lime-300)]">MCP</span>
                            The TrafficClaw connector
                        </p>
                        <h1 id="ai-title" className="mt-4 font-display text-[clamp(2.375rem,5.4vw,4.125rem)] leading-[1] font-semibold tracking-[-0.05em] text-balance text-fg">
                            Your Google data, inside <span className="marker">Claude</span> and ChatGPT.
                        </h1>
                        <p className="mt-5 max-w-[56ch] text-[17.5px] leading-[1.55] text-pretty text-fg-secondary">
                            Connect Google Analytics 4 and Search Console once, then ask the AI you already use about every site you own. Read-only, you pick the sites, and it is free.
                        </p>

                        <div className="mt-7 rounded-[22px] bg-ink p-4 text-ink-fg md:p-5">
                            <p className="eyebrow flex items-center gap-2 text-ink-fg-3">
                                <Plug aria-hidden size={13} strokeWidth={2} className="text-[var(--tc-lime-300)]" />
                                MCP server URL
                            </p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
                                <code className="min-w-0 flex-1 basis-56 font-mono text-[17px] leading-tight font-medium tracking-[-0.02em] break-all text-white md:text-[20px]">{url}</code>
                                <CopyButton text={url} label="Copy" size="md" variant="accent" className="shrink-0" />
                            </div>
                            <p className="mt-2.5 text-body-sm text-ink-fg-2">Streamable HTTP with OAuth sign-in. {TOOL_SUMMARIES.length} read-only tools.</p>
                        </div>

                        <div className="mt-6 flex flex-col gap-x-5 gap-y-3 sm:flex-row sm:items-center">
                            <ConnectGoogleButton size="xl" variant="accent" mark label="Connect your sites" callbackUrl="/dashboard/connect-ai" signedInHref="/dashboard/connect-ai" signedInLabel="Open Connect AI" />
                            <a href="#setup" className="link-brand tap-area inline-flex items-center gap-1.5 text-body">
                                Setup for each app
                                <ArrowRight aria-hidden size={16} strokeWidth={2} />
                            </a>
                        </div>
                    </div>

                    <McpChatWindow />
                </div>
            </section>

            <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                <AiAppLogos variant="wall" />
            </div>

            {/* How it works, then the steps for each app next to what to ask. */}
            <section id="setup" aria-labelledby="setup-title" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-16 md:px-6 md:pt-24">
                <Head id="setup-title" eyebrow="How it works" title="Three steps, about two minutes." text="No install for Claude or ChatGPT: the connector runs on TrafficClaw's servers and your AI app talks to it." />
                <ol className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
                    {STEPS.map((step, i) => (
                        <li key={step.title} className={cn('flex flex-col rounded-[24px] p-6 md:p-7', STEP_TONE[i].box)}>
                            <span aria-hidden className={cn('num flex size-10 items-center justify-center rounded-full text-[14px] font-semibold', STEP_TONE[i].disc)}>{i + 1}</span>
                            <h3 className="mt-5 font-display text-[1.375rem] leading-[1.15] font-semibold tracking-[-0.03em]">{step.title}</h3>
                            <p className={cn('mt-2 text-body-lg', STEP_TONE[i].text)}>{step.text}</p>
                        </li>
                    ))}
                </ol>
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <div className="min-w-0 rounded-[24px] border border-border-subtle bg-surface p-5 shadow-card md:p-7">
                        <h3 className="font-display text-[1.375rem] leading-[1.15] font-semibold tracking-[-0.03em] text-fg">Set it up in your app</h3>
                        <p className="mt-1.5 mb-5 text-body text-fg-muted">Server URL: <span className="font-mono text-fg">{url}</span></p>
                        <SetupTabs url={url} initial="claude" />
                    </div>
                    <div className="flex min-w-0 flex-col rounded-[24px] bg-[radial-gradient(80%_70%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_14%,transparent)_0%,transparent_62%)] bg-ink p-6 text-ink-fg md:p-7">
                        <p className="eyebrow text-ink-fg-3">Try asking</p>
                        <ul className="mt-3">
                            {TRY_ASKING.map((t) => (
                                <li key={t.area} className="border-t border-white/10 py-3.5 first:border-t-0 first:pt-1">
                                    <span className="eyebrow text-[var(--tc-lime-300)]">{t.area}</span>
                                    <p className="mt-1.5 text-[16.5px] leading-[1.4] font-semibold text-white">&ldquo;{t.prompt}&rdquo;</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* The tools by name, on the ink panel. #tools is linked from the home page. */}
            <section id="tools" aria-labelledby="tools-title" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-16 md:px-6 md:pt-24">
                <div className="rounded-[30px] bg-[radial-gradient(55%_90%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_14%,transparent)_0%,transparent_60%)] bg-ink p-6 text-ink-fg md:p-10">
                    <p className="eyebrow text-ink-fg-3">{TOOL_SUMMARIES.length} read-only tools</p>
                    <h2 id="tools-title" className="mt-3 font-display text-[clamp(1.875rem,3.8vw,2.875rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-balance text-white">Everything your AI can read.</h2>
                    <p className="mt-3 max-w-[62ch] text-body-lg text-ink-fg-2">High-level answers first (your sites, what changed and where), with raw Analytics and Search Console reports when your AI needs them. Your AI picks the tool; TrafficClaw runs it against Google.</p>
                    <div className="mt-9 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-3">
                        {TOOL_GROUPS.map((group) => (
                            <div key={group.title} className="min-w-0">
                                <h3 className="text-[15.5px] leading-6 font-bold text-white">{group.title}</h3>
                                <p className="text-body-sm text-ink-fg-3">{group.hint}</p>
                                <ul className="mt-3">
                                    {group.names.map((name) => byName.get(name)).filter((t) => t !== undefined).map((t) => (
                                        <li key={t.name} className="border-t border-white/10 py-3">
                                            <code className="font-mono text-[12.5px] leading-5 font-medium text-[var(--tc-lime-300)]">{t.name}</code>
                                            <p className="mt-0.5 text-body text-white">{t.summary}</p>
                                            <p className="mt-1 text-body-sm text-ink-fg-3">&ldquo;{t.example}&rdquo;</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section aria-labelledby="privacy-title" className="mx-auto max-w-[1200px] px-4 pt-16 md:px-6 md:pt-24">
                <Head id="privacy-title" eyebrow="Privacy" title="Your data, your call." />
                <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
                    {PROMISES.map((p) => {
                        const tone = PROMISE_TONE[p.tone];
                        return (
                            <li key={p.title} className={cn('rounded-[24px] p-6 md:p-7', tone.box)}>
                                <span aria-hidden className={cn('flex size-11 items-center justify-center rounded-[14px]', tone.icon)}><p.icon size={20} strokeWidth={1.9} /></span>
                                <h3 className={cn('mt-5 font-display text-[1.375rem] leading-[1.15] font-semibold tracking-[-0.03em]', tone.title)}>{p.title}</h3>
                                <p className={cn('mt-2 text-body-lg', tone.text)}>{p.text}</p>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-5 flex items-start gap-2 text-body text-fg-muted">
                    <Lock aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                    Google tokens stay on TrafficClaw&apos;s servers; AI apps get their own revocable access. Tool calls are logged without their contents for 30 days.
                </p>
            </section>

            <section aria-labelledby="faq-title" className="mx-auto max-w-[840px] px-4 pt-16 md:px-6 md:pt-24">
                <Head id="faq-title" eyebrow="FAQ" title="Questions" center />
                <Faq items={FAQ} className="mt-8" />
            </section>

            <FinalCta
                title="Ask your AI about your traffic today."
                description={<>Connect Google, copy the URL, approve. About two minutes.</>}
                primaryLabel="Connect your sites"
                secondary={{ href: '/dashboard/connect-ai', label: 'Open Connect AI' }}
            />
        </div>
    );
}
