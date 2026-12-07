import Link from 'next/link';
import { ArrowRight, Eye, ListChecks, Plug, Sparkles, type LucideIcon } from 'lucide-react';

import { CopyButton } from '@/components/connect-ai/CopyButton';
import { SetupTabs } from '@/components/connect-ai/SetupTabs';
import { TOOL_SUMMARIES } from '@/components/connect-ai/toolSummaries';
import { ConnectGoogleButton } from '../site/ConnectGoogleButton';
import { AiAppLogos } from './AiAppLogos';
import { McpChatWindow } from './McpChatWindow';

/** The tools shown on the home page, by the name an AI app shows (the full list of 13 is on /ai). */
const SHOWN_TOOLS = ['portfolio_summary', 'top_movers', 'compare_periods', 'page_detail', 'gsc_search_analytics', 'gsc_inspect_url', 'ga4_run_report', 'ga4_realtime'];

/**
 * AItraffic (github.com/devanshug2307/aitraffic, npm `aitraffic`): the terminal-first sibling of the hosted connector.
 * It runs on the person's own machine and signs in to Google through TrafficClaw's broker (auth.trafficclaw.com).
 */
const AITRAFFIC_URL = 'https://aitraffic.dev';
const AITRAFFIC_COMMAND = 'npx -y aitraffic@latest';

const FACTS: ReadonlyArray<{ icon: LucideIcon; title: string; text: string }> = [
    { icon: Eye, title: 'Read-only', text: 'No tool can change anything in Analytics, Search Console or TrafficClaw.' },
    { icon: Sparkles, title: 'Free, on your AI plan', text: 'Claude or ChatGPT writes the answer on your own account, so the connector costs nothing.' },
    { icon: ListChecks, title: 'You choose the sites', text: 'Share all of them or only a few, and switch an app off at any time.' },
];

/**
 * "Ask Claude about your traffic": the connector (TrafficClaw's MCP server) as the product. Left, the server's
 * address and how to add it in each AI app (the same per-app steps as Connect AI in the app); right, a conversation
 * in Claude that calls the connector's real tools on the sample numbers; below, the tools by name and what holds for
 * all of them. `serverUrl` is the live server's address (lib/mcp/config.ts publicMcpUrl), never a localhost one.
 */
export function McpShowcase({ serverUrl }: { serverUrl: string }) {
    const tools = SHOWN_TOOLS.map((name) => TOOL_SUMMARIES.find((t) => t.name === name)).filter((t) => t !== undefined);

    return (
        <section id="ai" aria-labelledby="ai-title" className="scroll-mt-20 border-y border-border-subtle bg-surface py-16 md:py-24">
            <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
                    <div className="min-w-0">
                        <p className="eyebrow flex items-center gap-2.5 text-fg-muted">
                            <span className="inline-flex h-6 items-center rounded-full bg-[var(--tc-gray-900)] px-2.5 text-[10.5px] leading-none font-extrabold tracking-[0.14em] text-[var(--tc-lime-300)]">MCP</span>
                            The TrafficClaw connector
                        </p>
                        <h2 id="ai-title" className="mt-4 font-display text-[clamp(2.125rem,4.4vw,3.375rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance text-fg">
                            Ask <span className="marker">Claude</span> about your traffic.
                        </h2>
                        <p className="mt-5 max-w-[52ch] text-[17px] leading-[1.55] text-pretty text-fg-secondary">
                            One connector puts every Google Analytics and Search Console site you own inside Claude, ChatGPT or Cursor. Ask in plain words. The answer comes from your own numbers.
                        </p>

                        {/* The one address, on ink like the app's Connect AI page: copy it, then follow your app's steps. */}
                        <div className="mt-7 rounded-[22px] bg-ink p-4 text-ink-fg md:p-5">
                            <p className="eyebrow flex items-center gap-2 text-ink-fg-3">
                                <Plug aria-hidden size={13} strokeWidth={2} className="text-[var(--tc-lime-300)]" />
                                MCP server URL
                            </p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
                                <code className="min-w-0 flex-1 basis-56 font-mono text-[17px] leading-tight font-medium tracking-[-0.02em] break-all text-white md:text-[19px]">{serverUrl}</code>
                                <CopyButton text={serverUrl} label="Copy" size="md" variant="accent" className="shrink-0" />
                            </div>
                        </div>

                        <div className="mt-3 rounded-[22px] border border-border-subtle bg-canvas p-4 md:p-5">
                            <h3 className="mb-3 text-[15.5px] leading-6 font-bold text-fg">Add it to your AI app</h3>
                            <SetupTabs url={serverUrl} initial="claude" urlShown />
                        </div>

                        {/* The same Google data from a terminal: AItraffic, the open-source CLI with its own local MCP server (16 read-only tools). Its Google sign-in runs through a TrafficClaw broker. */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] border border-dashed border-border-strong p-4 md:px-5">
                            <div className="min-w-0 flex-1 basis-56">
                                <p className="text-[15.5px] leading-6 font-bold text-fg">Prefer the terminal?</p>
                                <p className="mt-0.5 text-body text-fg-secondary">
                                    <a href={AITRAFFIC_URL} target="_blank" rel="noopener" className="link-brand">AItraffic by TrafficClaw</a> is an open-source CLI with a local MCP server for Claude Code and Codex.
                                </p>
                            </div>
                            <div className="flex min-w-0 max-w-full items-center gap-2 rounded-full border border-border bg-surface py-1 pr-1 pl-4 shadow-xs">
                                <code className="min-w-0 truncate font-mono text-[13px] text-fg">{AITRAFFIC_COMMAND}</code>
                                <CopyButton text={AITRAFFIC_COMMAND} label="Copy" size="sm" variant="secondary" className="shrink-0" />
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col gap-x-5 gap-y-3 sm:flex-row sm:items-center">
                            <ConnectGoogleButton size="xl" variant="accent" mark />
                            <Link href="/ai" className="link-brand tap-area inline-flex items-center gap-1.5 text-body">
                                The full guide
                                <ArrowRight aria-hidden size={16} strokeWidth={2} />
                            </Link>
                        </div>
                    </div>

                    {/* The apps first, then a conversation in one of them: the column fills the height of the steps beside it. */}
                    <div className="flex min-w-0 flex-col gap-4">
                        <AiAppLogos />
                        <McpChatWindow />
                    </div>
                </div>

                {/* The tools by name, on the ink panel: what the AI can read, and what holds for every one of them. */}
                <div className="mt-14 rounded-[30px] bg-[radial-gradient(55%_110%_at_100%_0%,color-mix(in_srgb,var(--tc-accent)_14%,transparent)_0%,transparent_60%)] bg-ink p-6 text-ink-fg md:mt-20 md:p-10">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
                        <div>
                            <p className="eyebrow text-ink-fg-3">{TOOL_SUMMARIES.length} read-only tools</p>
                            <h3 className="mt-3 font-display text-[1.875rem] leading-[1.06] font-semibold tracking-[-0.04em] text-balance text-white">Everything your AI can read.</h3>
                            <p className="mt-3 max-w-[40ch] text-body-lg text-ink-fg-2">
                                Your AI picks the tool. TrafficClaw runs it against Google and hands back the numbers.
                            </p>
                            <Link href="/ai#tools" className="tap-area mt-5 inline-flex items-center gap-1.5 text-body font-bold text-[var(--tc-lime-300)] underline decoration-white/25 decoration-2 underline-offset-4 hover:decoration-[var(--tc-lime-300)]">
                                See all {TOOL_SUMMARIES.length} tools
                                <ArrowRight aria-hidden size={16} strokeWidth={2} />
                            </Link>
                        </div>
                        <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                            {tools.map((tool) => (
                                <li key={tool.name} className="flex flex-col gap-0.5 border-t border-white/10 py-3">
                                    <code className="font-mono text-[12.5px] leading-5 font-medium text-[var(--tc-lime-300)]">{tool.name}</code>
                                    <span className="text-body text-ink-fg-2">&ldquo;{tool.example}&rdquo;</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {FACTS.map((fact) => (
                            <li key={fact.title} className="rounded-[20px] bg-white/[0.06] p-5 ring-1 ring-white/10">
                                <fact.icon aria-hidden size={20} strokeWidth={1.9} className="text-[var(--tc-lime-300)]" />
                                <p className="mt-3 text-[15.5px] leading-6 font-bold text-white">{fact.title}</p>
                                <p className="mt-1 text-body text-ink-fg-2">{fact.text}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}
