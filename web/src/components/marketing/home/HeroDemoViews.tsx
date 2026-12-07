'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight, Check, ClipboardCheck, Download, Plug, Plus, Search, Wrench } from 'lucide-react';

import { SETUP_CLIENTS, type SetupClient } from '@/components/connect-ai/setupClients';
import { BrandMark } from '@/components/shell/BrandMark';
import { DemoLogo } from '@/components/ui/DemoLogo';
import { ClaudeMark } from './BrandMarks';
import { demoHref } from './demoLinks';
import { LineChart } from './heroDemoCharts';
import {
    DEMO_ANSWERS,
    DEMO_DASHBOARDS,
    DEMO_PAGES,
    DEMO_SEARCH,
    DEMO_SITE,
    DEMO_TRAFFIC,
    demoSeries,
    type DemoAnswer,
    type DemoAnswerKey,
    type DemoStat,
} from './heroDemoData';

/**
 * The site and tool pages of the home page's sample dashboard (HeroDemo): Traffic, Search, Pages, Dashboards and
 * Connect AI, each laid out like the app's own page of that name so a visitor can click through and see what the
 * dashboard looks like. Sample numbers only (heroDemoData.ts). The sidebar switches between them; a page's own tabs
 * and filters are a picture of the real ones, and "Open in the live demo" opens the real page.
 */

const SITE_BASE = `/dashboard/s/${DEMO_SITE.host}`;
const full = (n: number) => n.toLocaleString('en-US');

function OpenLive({ path }: { path: string }) {
    return (
        <Link href={demoHref(path)} prefetch={false} className="hd-open">
            Open in the live demo
            <ArrowUpRight aria-hidden className="hd-i" strokeWidth={2} />
        </Link>
    );
}

/** The head of a site page: the facts line, the site with the page's name under the lime marker, the date range. */
function SiteHead({ eyebrow, section, path, extra }: { eyebrow: string; section: string; path: string; extra?: ReactNode }) {
    return (
        <div className="hd-view-top">
            <div className="hd-sitehead">
                <div className="hd-kicker">{eyebrow}</div>
                <h2 className="hd-view-title hd-site-title">
                    <DemoLogo host={DEMO_SITE.host} size={30} />
                    <span className="hd-site-name">{DEMO_SITE.host}</span>
                    <mark>{section}</mark>
                </h2>
            </div>
            <div className="hd-head-tools">
                {extra}
                <span className="hd-seg hd-seg-light hd-seg-static" aria-hidden><span>7d</span><span data-on>28d</span><span>3m</span></span>
                <OpenLive path={path} />
            </div>
        </div>
    );
}

/** A page's own tabs or filters, drawn as they look in the app (the first one is the open one). */
function TabRow({ items }: { items: ReadonlyArray<string | readonly [string, number]> }) {
    return (
        <div className="hd-tabs" aria-hidden>
            {items.map((item, i) => (typeof item === 'string'
                ? <span key={item} data-on={i === 0 || undefined}>{item}</span>
                : <span key={item[0]} data-on={i === 0 || undefined}>{item[0]}<b>{item[1]}</b></span>))}
        </div>
    );
}

function Delta({ stat }: { stat: Pick<DemoStat, 'delta' | 'down'> }) {
    return stat.delta ? <em className={stat.down ? 'hd-down' : 'hd-up'}>{stat.delta}</em> : null;
}

/** "▲ 12.8%" from a signed percent. */
function Pct({ value }: { value: number }) {
    return <em className={value >= 0 ? 'hd-up' : 'hd-down'}>{value >= 0 ? '▲' : '▼'} {Math.abs(value).toFixed(1)}%</em>;
}

// ───────────── Traffic ─────────────

const T_CURRENT = demoSeries(28, DEMO_TRAFFIC.current);
const T_PREVIOUS = demoSeries(28, DEMO_TRAFFIC.previous);

export function TrafficView() {
    const maxSource = DEMO_TRAFFIC.sources[0].sessions;
    const aiTotal = DEMO_TRAFFIC.ai.reduce((n, s) => n + s.sessions, 0);
    return (
        <div className="hd-view">
            <SiteHead
                eyebrow={DEMO_TRAFFIC.eyebrow}
                section="Traffic"
                path={`${SITE_BASE}/traffic`}
                extra={<span className="hd-online-now"><i className="hd-ok" />{DEMO_TRAFFIC.online} users right now</span>}
            />
            <TabRow items={DEMO_TRAFFIC.tabs} />

            <section className="hd-stage" aria-label="Users per day">
                <div className="hd-kpis">
                    {DEMO_TRAFFIC.kpis.map((k, i) => (
                        <div key={k.label} className="hd-kpi" data-on={i === 0 || undefined}>
                            <span className="hd-lab">{k.label}</span>
                            <b>{k.value}</b>
                            {k.delta ? <em>{k.delta}</em> : null}
                        </div>
                    ))}
                </div>
                <div className="hd-stage-body">
                    <div className="hd-stage-copy">
                        <div className="hd-kicker-ink">Users per day · dashed: previous 28 days</div>
                        <h3 className="hd-stage-h">{DEMO_TRAFFIC.headline[0]}<b>{DEMO_TRAFFIC.headline[1]}</b>{DEMO_TRAFFIC.headline[2]}</h3>
                        <p>{DEMO_TRAFFIC.sub}</p>
                    </div>
                    <div className="hd-stage-chart" style={{ height: 124 }}>
                        <LineChart current={T_CURRENT} previous={T_PREVIOUS} height={124} top={10} label="Users per day, this period against the previous one" />
                    </div>
                </div>
            </section>

            <div className="hd-tiles hd-tiles-sm">
                {DEMO_TRAFFIC.small.map((s) => (
                    <div key={s.label} className="hd-tile hd-tile-plain">
                        <span className="hd-lab">{s.label}</span>
                        <span className="hd-num">{s.value}</span>
                        {s.delta ? <span className="hd-sub"><Delta stat={s} /></span> : null}
                    </div>
                ))}
            </div>

            <div className="hd-split">
                <div className="hd-card hd-card-pad">
                    <div className="hd-card-row">
                        <h3 className="hd-h3">Sources</h3>
                        <span className="hd-kicker">Sessions</span>
                    </div>
                    <ul className="hd-barlist">
                        {DEMO_TRAFFIC.sources.map((s) => (
                            <li key={s.name}>
                                <span>{s.name}</span>
                                <b>{full(s.sessions)}</b>
                                <i style={{ '--w': `${Math.max(3, Math.round((s.sessions / maxSource) * 100))}%` } as React.CSSProperties} />
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="hd-card-ink">
                    <div className="hd-kicker-ink">From AI assistants</div>
                    <div className="hd-big"><b>{full(aiTotal)}</b><span>sessions</span><em className="hd-up-ink">▲ 7.1%</em></div>
                    <ul className="hd-srcbars">
                        {DEMO_TRAFFIC.ai.map((s) => (
                            <li key={s.name}>
                                <span>{s.name}</span>
                                <b>{full(s.sessions)}</b>
                                <i style={{ '--w': `${Math.round((s.sessions / DEMO_TRAFFIC.ai[0].sessions) * 100)}%` } as React.CSSProperties} />
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}

// ───────────── Search ─────────────

const S_CLICKS = demoSeries(28, DEMO_SEARCH.clicks);
const S_IMPRESSIONS = demoSeries(28, DEMO_SEARCH.impressions);

export function SearchView() {
    return (
        <div className="hd-view">
            <SiteHead
                eyebrow={DEMO_SEARCH.eyebrow}
                section="Search"
                path={`${SITE_BASE}/search`}
                extra={<span className="hd-pillbtn" aria-hidden><ClipboardCheck className="hd-i" strokeWidth={2} />Site audit</span>}
            />
            <TabRow items={DEMO_SEARCH.tabs} />

            <section className="hd-stage" aria-label="Clicks and impressions per day">
                <div className="hd-kpis hd-kpis-4">
                    {DEMO_SEARCH.metrics.map((m) => (
                        <div key={m.label} className="hd-kpi hd-kpi-check" data-off={!m.on || undefined}>
                            <span className="hd-lab"><i aria-hidden className="hd-box">{m.on ? <Check strokeWidth={3.4} /> : null}</i>{m.label}</span>
                            <b>{m.value}</b>
                            <em>{m.delta}</em>
                        </div>
                    ))}
                </div>
                <div className="hd-stage-body">
                    <div className="hd-stage-copy">
                        <div className="hd-kicker-ink">Clicks, impressions · each line has its own axis</div>
                        <h3 className="hd-stage-h">{DEMO_SEARCH.headline[0]}<b>{DEMO_SEARCH.headline[1]}</b>{DEMO_SEARCH.headline[2]}</h3>
                        <p>{DEMO_SEARCH.sub}</p>
                        <p className="hd-stage-legend"><i />Clicks<i className="hd-lg-white" />Impressions</p>
                    </div>
                    <div className="hd-stage-chart">
                        <LineChart current={S_CLICKS} previous={S_IMPRESSIONS} second="series" height={150} top={12} label="Clicks and impressions per day over the last 28 days" />
                    </div>
                </div>
            </section>

            <div className="hd-card hd-tablecard">
                <div className="hd-card-h">
                    <h3 className="hd-h3">Top queries</h3>
                    <span className="hd-muted">by clicks, last 28 days</span>
                </div>
                <table className="hd-grid hd-grid-queries">
                    <thead>
                        <tr><th scope="col">Query</th><th scope="col">Clicks</th><th scope="col">Impr.</th><th scope="col">CTR</th><th scope="col">Position</th><th scope="col">Clicks vs before</th></tr>
                    </thead>
                    <tbody>
                        {DEMO_SEARCH.queries.map((q) => (
                            <tr key={q.query}>
                                <th scope="row">{q.query}</th>
                                <td>{full(q.clicks)}</td>
                                <td>{full(q.impressions)}</td>
                                <td>{q.ctr}</td>
                                <td>{q.position}</td>
                                <td><Pct value={q.delta} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// ───────────── Pages ─────────────

/** The row's trend as the app draws it: a run of small bars, taller for a busier page. */
function TrendBars({ weight, seed }: { weight: number; seed: number }) {
    const bars = demoSeries(14, [0.62, 0.95, 0.5, seed]);
    return (
        <span className="hd-trendbars" aria-hidden>
            {bars.map((v, i) => <i key={i} style={{ height: `${Math.max(8, Math.round(Math.min(1, Math.max(0.12, v)) * (22 + 78 * weight)))}%` }} />)}
        </span>
    );
}

export function PagesView() {
    return (
        <div className="hd-view">
            <SiteHead eyebrow={DEMO_PAGES.eyebrow} section="Pages" path={`${SITE_BASE}/pages`} />
            <TabRow items={DEMO_PAGES.filters} />

            <div className="hd-card hd-tablecard">
                <div className="hd-pages-top">
                    <span className="hd-fakefield" aria-hidden><Search className="hd-i" strokeWidth={2} />Search pages</span>
                    <span className="hd-muted">{DEMO_PAGES.total} pages</span>
                    <span className="hd-export" aria-hidden><Download className="hd-i" strokeWidth={2} />Export</span>
                </div>
                <table className="hd-grid hd-grid-pages">
                    <thead>
                        <tr>
                            <th scope="col">Page</th><th scope="col">Trend</th><th scope="col">Views</th><th scope="col">Users</th><th scope="col">Eng. time</th>
                            <th scope="col">Clicks</th><th scope="col">Impr.</th><th scope="col">Pos</th><th scope="col">Views vs before</th>
                        </tr>
                    </thead>
                    <tbody>
                        {DEMO_PAGES.rows.map((r, i) => (
                            <tr key={r.path}>
                                <th scope="row"><b>{r.title}</b><i>{r.path}</i></th>
                                <td><TrendBars weight={r.weight} seed={i + 3} /></td>
                                <td>{full(r.views)}</td>
                                <td>{full(r.users)}</td>
                                <td>{r.time}</td>
                                <td>{r.clicks === null ? '–' : full(r.clicks)}</td>
                                <td>{r.impressions === null ? '–' : full(r.impressions)}</td>
                                <td>{r.position ?? '–'}</td>
                                <td><Pct value={r.delta} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// ───────────── Dashboards ─────────────

/** A dashboard's thumbnail: its widgets as plain shapes (a line, bars, a ring, rows of a table), like the app's own. */
function Thumb({ kind }: { kind: string }) {
    const line = 'M8 30 L28 26 L46 31 L66 22 L86 25 L104 19';
    const panel = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx="4" className="hd-th-panel" />;
    const rows = (x: number, y: number, w: number, n: number) => Array.from({ length: n }, (_, i) => <rect key={i} x={x} y={y + i * 7} width={w * (1 - (i % 3) * 0.14)} height="2.4" rx="1.2" className="hd-th-row" />);
    return (
        <svg className="hd-thumb" viewBox="0 0 240 132" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <rect width="240" height="132" className="hd-th-bg" />
            {panel(10, 8, 220, 16)}
            <rect x="16" y="14" width="34" height="3.4" rx="1.7" className="hd-th-title" />
            {kind === 'table' ? (
                <>
                    {panel(10, 30, 106, 94)}{rows(18, 40, 88, 10)}
                    {panel(124, 30, 106, 94)}{rows(132, 40, 88, 10)}
                </>
            ) : kind === 'line' ? (
                <>
                    {panel(10, 30, 220, 46)}
                    <path d="M18 62 L52 58 L84 61 L120 52 L156 55 L190 48 L222 50" className="hd-th-line" />
                    {panel(10, 82, 106, 42)}{rows(18, 91, 88, 4)}
                    {panel(124, 82, 106, 42)}{rows(132, 91, 88, 4)}
                </>
            ) : kind === 'bars' ? (
                <>
                    {panel(10, 30, 140, 46)}
                    <path d="M18 62 L42 58 L66 61 L92 52 L118 55 L142 49" className="hd-th-line" />
                    {panel(158, 30, 72, 46)}
                    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="166" y={37 + i * 7.4} width={56 - i * 9} height="4.6" rx="1.4" className="hd-th-bar" />)}
                    {panel(10, 82, 220, 42)}{rows(18, 91, 200, 4)}
                </>
            ) : kind === 'donut' ? (
                <>
                    {panel(10, 30, 140, 94)}
                    <path d="M18 96 L42 86 L66 92 L92 74 L118 80 L142 64" className="hd-th-line" />
                    {panel(158, 30, 72, 94)}
                    <circle cx="194" cy="77" r="20" className="hd-th-ring" />
                    <path d="M194 57 a20 20 0 0 1 17.3 30" className="hd-th-arc" />
                </>
            ) : (
                <>
                    {panel(10, 30, 106, 44)}
                    <g transform="translate(10 30)"><path d={line} className="hd-th-line" /></g>
                    {panel(124, 30, 106, 44)}
                    <g transform="translate(124 30)"><path d={line} className="hd-th-line hd-th-line-2" /></g>
                    {panel(10, 80, 140, 44)}{rows(18, 89, 124, 4)}
                    {panel(158, 80, 72, 44)}
                    <circle cx="194" cy="102" r="14" className="hd-th-ring" />
                    <path d="M194 88 a14 14 0 0 1 12.1 21" className="hd-th-arc" />
                </>
            )}
        </svg>
    );
}

export function DashboardsView() {
    return (
        <div className="hd-view">
            <div className="hd-view-top">
                <div>
                    <h2 className="hd-view-title">Dashboards</h2>
                    <p className="hd-view-sub">Build and share live reports. Free, unlimited.</p>
                </div>
                <div className="hd-head-tools">
                    <span className="hd-btn hd-btn-ink hd-btn-static" aria-hidden><Plus className="hd-i" strokeWidth={2.2} />New dashboard</span>
                    <OpenLive path="/dashboard/dashboards" />
                </div>
            </div>

            <div className="hd-card-row">
                <h3 className="hd-h3">Start from a template</h3>
                <span className="hd-muted">{DEMO_DASHBOARDS.templateCount} templates</span>
            </div>
            <ul className="hd-tpls">
                {DEMO_DASHBOARDS.templates.map((t) => (
                    <li key={t.title} className="hd-tpl">
                        <Thumb kind={t.kind} />
                        <span><b>{t.title}</b><i>{t.who}</i></span>
                    </li>
                ))}
            </ul>

            <ul className="hd-boards">
                {DEMO_DASHBOARDS.boards.map((b) => (
                    <li key={b.title} className="hd-boardcard">
                        <Thumb kind={b.kind} />
                        <div>
                            <b>{b.title}</b>
                            <i>{b.site} · edited 1d ago</i>
                            <p><span className="hd-chip-soft">Private</span><span className="hd-muted">{b.widgets} widgets</span></p>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ───────────── Connect AI ─────────────

/** The live server's address: what the app's Connect AI page shows on the real site. */
const MCP_URL = 'https://trafficclaw.com/mcp';
const APPS: ReadonlyArray<SetupClient['id']> = ['claude', 'chatgpt', 'claude-code', 'cursor'];

export function ConnectAiView({ answer, question, onAsk }: { answer: DemoAnswer; question: DemoAnswerKey; onAsk: (next: DemoAnswerKey) => void }) {
    const [app, setApp] = useState<SetupClient['id']>('claude');
    const [copied, setCopied] = useState(false);
    const client = SETUP_CLIENTS.find((c) => c.id === app) ?? SETUP_CLIENTS[0];
    // The app's own snippet for this client, when it is more than the address itself (a command, a config file).
    const snippet = client.snippets(MCP_URL).find((s) => s.code !== MCP_URL) ?? null;
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(MCP_URL);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
        } catch {
            /* clipboard blocked: the address is on screen and can be selected */
        }
    };
    return (
        <div className="hd-view">
            <div className="hd-view-top">
                <div>
                    <div className="hd-kicker">Your numbers, in your own AI</div>
                    <h2 className="hd-view-title">Connect AI</h2>
                </div>
                <div className="hd-head-tools"><OpenLive path="/dashboard/connect-ai" /></div>
            </div>

            <div className="hd-cai">
                <div className="hd-cai-col">
                    <section className="hd-stage hd-stage-url" aria-label="Server URL">
                        <div className="hd-kicker-ink"><Plug aria-hidden className="hd-i" strokeWidth={2} />Server URL</div>
                        <div className="hd-url">
                            <code>{MCP_URL}</code>
                            <button type="button" className="hd-btn hd-btn-accent" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
                        </div>
                        <p>Paste this into your AI app and sign in when it asks.</p>
                    </section>
                    <div className="hd-card hd-card-pad hd-setup">
                        <h3 className="hd-h3">Set up your app</h3>
                        <div className="hd-seg hd-seg-light hd-apps" role="group" aria-label="AI app">
                            {APPS.map((id) => (
                                <button key={id} type="button" aria-pressed={app === id} onClick={() => setApp(id)}>{SETUP_CLIENTS.find((c) => c.id === id)?.name ?? id}</button>
                            ))}
                        </div>
                        <ol className="hd-steps">
                            {client.steps.map((step, i) => (
                                <li key={step}><span aria-hidden className="hd-step-n">{i + 1}</span><span>{step}</span></li>
                            ))}
                        </ol>
                        {snippet ? <pre className="hd-snippet"><code>{snippet.code}</code></pre> : null}
                    </div>
                </div>

                <div className="hd-cai-col">
                    <div className="hd-mcp-chips" role="group" aria-label="Example questions">
                        {(Object.keys(DEMO_ANSWERS) as DemoAnswerKey[]).map((k) => (
                            <button key={k} type="button" aria-pressed={question === k} onClick={() => onAsk(k)}>{DEMO_ANSWERS[k].question}</button>
                        ))}
                    </div>
                    {/* A Claude conversation with the connector on: the question, the tool it calls, the answer from the sample numbers. */}
                    <div className="hd-mcp-win">
                        <div className="hd-mcp-bar">
                            <ClaudeMark size={17} />
                            <b>Claude</b>
                            <span className="hd-mcp-conn"><i />TrafficClaw connected</span>
                        </div>
                        <div className="hd-mcp-body" aria-live="polite">
                            <p className="hd-mcp-q">{answer.question}</p>
                            <div className="hd-mcp-turn" key={question}>
                                <p className="hd-mcp-tool">
                                    <Wrench aria-hidden strokeWidth={2} />
                                    <span>TrafficClaw</span>
                                    <code>{answer.tool}</code>
                                    <em><Check aria-hidden strokeWidth={2.6} />{answer.source}</em>
                                </p>
                                <p className="hd-mcp-a">{answer.text.map((part) => (part.strong ? <b key={part.t}>{part.t}</b> : part.t))}</p>
                                <ul className="hd-mcp-rows">
                                    {answer.rows.map((row) => (
                                        <li key={row.label}>
                                            <span>{row.label}</span>
                                            <span>
                                                <span>{row.value}</span>
                                                {row.delta ? <span className={row.down ? 'hd-down' : 'hd-up'}>{row.down ? '▼' : '▲'} {row.delta}</span> : null}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <div className="hd-mcp-in" aria-hidden>
                            <span>Reply to Claude</span>
                            <span className="hd-mcp-on"><BrandMark size={14} />TrafficClaw</span>
                            <span className="hd-mcp-send"><ArrowUp strokeWidth={2.4} /></span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
