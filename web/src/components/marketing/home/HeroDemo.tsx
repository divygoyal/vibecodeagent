'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, ChevronsUpDown, FileText, Flame, LayoutDashboard, LayoutGrid, Plug, Plus, Search, ShieldCheck, Trophy, Users, type LucideIcon } from 'lucide-react';

import { BrandMark } from '@/components/shell/BrandMark';
import { DemoLogo } from '@/components/ui/DemoLogo';
import { cn } from '@/lib/cn';
import { fmtDay } from '@/lib/format';
import { SiteIcon } from '../site/SiteIcon';
import { LineChart, Spark } from './heroDemoCharts';
import {
    DEMO_ANSWERS,
    DEMO_MY_SITES,
    DEMO_RANGES,
    DEMO_SITE,
    demoCount,
    demoDelta,
    demoDrift,
    demoInitialBars,
    demoInitialOnline,
    demoLiveAnswer,
    demoSeries,
    type DemoAnswerKey,
    type DemoRange,
} from './heroDemoData';
import { ConnectAiView, DashboardsView, PagesView, SearchView, TrafficView } from './HeroDemoViews';
import { HERO_BOARD_ROWS, heroBoard, isTestServer, type HeroBoard, type HeroBoardRow } from './proof';
import './hero-demo.css';

type Mode = 'dash' | 'board';
type View = 'overview' | 'traffic' | 'search' | 'pages' | 'dashboards' | 'mcp';

/** The sidebar, as the app's own: the home of all sites, one site's pages, the dashboards, then the two ways to grow. */
const SITE_NAV: ReadonlyArray<{ id: View; label: string; icon: LucideIcon }> = [
    { id: 'traffic', label: 'Traffic', icon: Users },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'pages', label: 'Pages', icon: FileText },
];
/** Every view, in sidebar order (the phone's tab row). */
const VIEWS: ReadonlyArray<{ id: View; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'traffic', label: 'Traffic' },
    { id: 'search', label: 'Search' },
    { id: 'pages', label: 'Pages' },
    { id: 'dashboards', label: 'Dashboards' },
    { id: 'mcp', label: 'Connect AI' },
];
const RANGES: readonly DemoRange[] = ['7d', '28d', '3m'];
const SAMPLE_SITES = 11;
/** The chart lines per range, built once: the same arrays every render, so the charts only redraw when the range changes. */
const SERIES: Record<DemoRange, { current: number[]; previous: number[] }> = {
    '7d': { current: demoSeries(DEMO_RANGES['7d'].points, DEMO_RANGES['7d'].current), previous: demoSeries(DEMO_RANGES['7d'].points, DEMO_RANGES['7d'].previous) },
    '28d': { current: demoSeries(DEMO_RANGES['28d'].points, DEMO_RANGES['28d'].current), previous: demoSeries(DEMO_RANGES['28d'].points, DEMO_RANGES['28d'].previous) },
    '3m': { current: demoSeries(DEMO_RANGES['3m'].points, DEMO_RANGES['3m'].current), previous: demoSeries(DEMO_RANGES['3m'].points, DEMO_RANGES['3m'].previous) },
};

/** A number that fades in again whenever it changes (the key remounts the span). */
function Live({ value }: { value: number }) {
    return <span key={value} className="hd-flash">{value.toLocaleString('en-US')}</span>;
}

function PublicSwitch({ on, name, onToggle, nudge }: { on: boolean; name: string; onToggle: () => void; nudge?: boolean }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={`List ${name} on the public leaderboard`}
            onClick={onToggle}
            className={cn('hd-switch', nudge && 'hd-nudge')}
        >
            <span />
        </button>
    );
}

/** A change against the period before, as the board writes it: "▲ 174%" in green, "▼ 18.4%" in red. */
function BoardDelta({ pct }: { pct: number | null }) {
    if (pct === null || !Number.isFinite(pct) || pct === 0) return null;
    const a = Math.abs(pct);
    return (
        <em className={pct > 0 ? 'hd-up' : 'hd-down'}>
            <span aria-hidden>{pct > 0 ? '▲' : '▼'}</span> {a >= 100 ? Math.round(a) : a.toFixed(1)}%
            <span className="hd-sr">{pct > 0 ? 'up' : 'down'} against the previous 28 days</span>
        </em>
    );
}

function BoardRow({ row, max }: { row: HeroBoardRow; max: number }) {
    const external = /^https?:/.test(row.href);
    const share = row.value && max > 0 ? Math.max(2, Math.round((row.value / max) * 100)) : null;
    return (
        <li>
            <Link href={row.href} prefetch={false} className="hd-frow" {...(external ? { target: '_blank', rel: 'noopener' } : {})}>
                <span className={cn('hd-rank', row.rank <= 3 && 'hd-rank-top')}>{row.rank}</span>
                <span className="hd-bsite">
                    <SiteIcon host={row.host ?? row.name} size={32} className="hd-blogo" />
                    <span className="hd-bname">
                        <b>
                            <span>{row.name}</span>
                            {row.level === 'owner' ? (
                                <span className="hd-vmark" title="Verified owner in Google Search Console, checked daily"><ShieldCheck aria-label="Verified owner" strokeWidth={2} /></span>
                            ) : row.level === 'ga4' ? (
                                <span className="hd-vmark" title="Google Analytics connected"><Activity aria-label="Google Analytics connected" strokeWidth={2} className="hd-ga4" /></span>
                            ) : null}
                            {row.isNew ? <span className="hd-new">New</span> : null}
                        </b>
                        {row.host ? <i>{row.host}</i> : null}
                    </span>
                </span>
                <span className="hd-bcat">{row.category ? <i>{row.category}</i> : null}</span>
                <span className="hd-fv">
                    <b>{row.visitors ?? 'Hidden'}</b>
                    <BoardDelta pct={row.deltaPct} />
                </span>
                <span className="hd-share" aria-hidden>{share !== null ? <i style={{ width: `${share}%` }} /> : null}</span>
            </Link>
        </li>
    );
}

/**
 * The home page's working window: a switch above a thin ink frame.
 *
 * One side is a sample dashboard (what a signed-in owner sees, private): sample numbers on reserved `.example`
 * sites (heroDemoData.ts), nothing fetched or saved. The other side is the real public leaderboard: the first rows
 * of /leaderboard, rendered on the server (`board`) and refreshed from the public API, so nothing on it is invented.
 * A sample site that is "made public" on the dashboard side therefore never appears on the board.
 */
export function HeroDemo({ demoHref, board: initialBoard }: { demoHref: string; board: HeroBoard }) {
    const [mode, setMode] = useState<Mode>('dash');
    const [view, setView] = useState<View>('overview');
    const [range, setRange] = useState<DemoRange>('28d');
    const [listed, setListed] = useState<string[]>([]);
    const [online, setOnline] = useState<Record<string, number>>(demoInitialOnline);
    const [bars, setBars] = useState<number[]>(demoInitialBars);
    const [question, setQuestion] = useState<DemoAnswerKey>('lost');
    const [asked, setAsked] = useState<Record<string, number> | null>(null);
    const [touched, setTouched] = useState(false);
    const [board, setBoard] = useState<HeroBoard>(initialBoard);
    const onlineRef = useRef(online);

    // The live simulation of the sample dashboard: a site or two drift every 1.6 s. Off when the visitor asked for reduced motion.
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const id = window.setInterval(() => {
            const next = demoDrift(onlineRef.current, Math.random);
            onlineRef.current = next;
            setOnline(next);
            setBars((b) => [...b.slice(1), DEMO_MY_SITES.reduce((n, s) => n + next[s.id], 0)]);
        }, 1600);
        return () => window.clearInterval(id);
    }, []);

    // The real board: the server's rows first, then the public API's (the same query as /leaderboard), once a minute.
    useEffect(() => {
        let stop = false;
        const load = () => {
            fetch(`/api/leaderboard?tab=top&range=28d&page_size=${HERO_BOARD_ROWS}`, { headers: { Accept: 'application/json' } })
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (stop || !data) return;
                    const next = heroBoard(data, isTestServer(window.location.hostname));
                    if (next.rows.length) setBoard(next);
                })
                .catch(() => { /* offline: keep the rows we have */ });
        };
        load();
        const id = window.setInterval(load, 60_000);
        return () => { stop = true; window.clearInterval(id); };
    }, []);

    const data = DEMO_RANGES[range];
    const { current, previous } = SERIES[range];
    const mine = DEMO_MY_SITES.filter((s) => listed.includes(s.id));
    const myTotal = DEMO_MY_SITES.reduce((n, s) => n + online[s.id], 0);
    const barMin = Math.min(...bars);
    const barSpan = Math.max(...bars) - barMin || 1;
    // "Right now" is answered from the live counters as they stood when it was asked, so it agrees with the rail.
    const answer = question === 'live' && asked ? demoLiveAnswer(asked) : DEMO_ANSWERS[question];

    const boardMax = Math.max(0, ...board.rows.map((r) => r.value ?? 0));
    // A total only when every listed site is on screen and shares its exact number: never a sum of a part.
    const boardSum = board.rows.length === board.total && board.rows.every((r) => r.value !== null) ? board.rows.reduce((n, r) => n + (r.value ?? 0), 0) : null;
    const nextRank = board.rows.length ? Math.max(...board.rows.map((r) => r.rank)) + 1 : 1;

    const open = (next: View) => {
        setView(next);
        setMode('dash');
    };
    const ask = (next: DemoAnswerKey) => {
        if (next === 'live') setAsked(onlineRef.current);
        setQuestion(next);
    };
    const toggleSite = (id: string) => {
        setTouched(true);
        setListed((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
    };
    const reset = () => {
        setMode('dash');
        setView('overview');
        setRange('28d');
        setListed([]);
        setQuestion('lost');
        setAsked(null);
        setTouched(false);
    };

    return (
        <div className="hd" id="demo">
            <div className="hd-flip-row">
                <div className="hd-flip" data-mode={mode} role="group" aria-label="Choose what the window shows">
                    <span aria-hidden className="hd-flip-thumb" />
                    <button type="button" className="hd-flip-btn" aria-pressed={mode === 'dash'} onClick={() => setMode('dash')}>
                        <LayoutGrid aria-hidden strokeWidth={2} />
                        <span><b>Dashboard</b><small>Private to you</small></span>
                    </button>
                    <button type="button" className="hd-flip-btn" aria-pressed={mode === 'board'} onClick={() => setMode('board')}>
                        <Flame aria-hidden strokeWidth={2} className="hd-flame" />
                        <span><b>Leaderboard</b><small>Public and live</small></span>
                    </button>
                </div>
            </div>

            <div className="hd-win" data-mode={mode}>
                <div className="hd-screen">
                    <div className="hd-dash" data-view={view} inert={mode === 'board'}>
                        <aside className="hd-side" aria-label="Dashboard sections">
                            <div className="hd-side-logo"><BrandMark size={24} /><span>TrafficClaw</span></div>
                            <div className="hd-sitepick" aria-hidden>
                                <DemoLogo host={DEMO_SITE.host} size={22} />
                                <span>{DEMO_SITE.host}</span>
                                <ChevronsUpDown className="hd-i" strokeWidth={2} />
                            </div>
                            <button type="button" className="hd-navi" aria-current={view === 'overview' ? 'page' : undefined} aria-label="Overview" onClick={() => open('overview')}>
                                <LayoutGrid aria-hidden className="hd-i" strokeWidth={2} />
                                <span>Overview</span>
                            </button>
                            <div className="hd-side-label">Site</div>
                            {SITE_NAV.map((item) => (
                                <button key={item.id} type="button" className="hd-navi" aria-current={view === item.id ? 'page' : undefined} aria-label={item.label} onClick={() => open(item.id)}>
                                    <item.icon aria-hidden className="hd-i" strokeWidth={2} />
                                    <span>{item.label}</span>
                                </button>
                            ))}
                            <button type="button" className="hd-navi hd-navi-gap" aria-current={view === 'dashboards' ? 'page' : undefined} aria-label="Dashboards" onClick={() => open('dashboards')}>
                                <LayoutDashboard aria-hidden className="hd-i" strokeWidth={2} />
                                <span>Dashboards</span>
                            </button>
                            <div className="hd-side-label">Grow</div>
                            <button type="button" className="hd-navi" aria-label="Leaderboard" onClick={() => setMode('board')}>
                                <Trophy aria-hidden className="hd-i" strokeWidth={2} />
                                <span>Leaderboard</span>
                            </button>
                            <button type="button" className="hd-navi" aria-current={view === 'mcp' ? 'page' : undefined} aria-label="Connect AI" onClick={() => open('mcp')}>
                                <Plug aria-hidden className="hd-i" strokeWidth={2} />
                                <span>Connect AI</span>
                            </button>
                            <div className="hd-side-foot">
                                <span><i className="hd-ok" />{SAMPLE_SITES} sites synced</span>
                                <span>Read-only access</span>
                            </div>
                        </aside>

                        <div className="hd-main">
                            <div className="hd-mnav" role="group" aria-label="Dashboard sections">
                                {VIEWS.map((item) => (
                                    <button key={item.id} type="button" aria-current={view === item.id ? 'page' : undefined} onClick={() => open(item.id)}>{item.label}</button>
                                ))}
                            </div>

                            {view === 'overview' ? (
                                <div className="hd-view">
                                    <div className="hd-view-top">
                                        <div>
                                            <div className="hd-kicker">{SAMPLE_SITES} sites · {data.label} vs previous</div>
                                            <h2 className="hd-view-title">Overview</h2>
                                        </div>
                                        <div className="hd-seg hd-seg-light" role="group" aria-label="Date range">
                                            {RANGES.map((r) => (
                                                <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
                                            ))}
                                        </div>
                                    </div>

                                    <article className="hd-brief">
                                        <div className="hd-brief-copy">
                                            <div className="hd-eyebrow"><i className="hd-pulse" />What changed</div>
                                            <h3 className="hd-brief-h">Traffic is up <b>{data.delta}%</b>.<span>One site is falling.</span></h3>
                                            <p className="hd-brief-p">{data.grew} of {SAMPLE_SITES} sites grew. healthinsights.example is down {data.drop}% against the period before.</p>
                                            <div className="hd-brief-cta">
                                                <button type="button" className="hd-btn hd-btn-accent" onClick={() => open('traffic')}>See the traffic</button>
                                                <button type="button" className="hd-btn hd-btn-ghost" onClick={() => open('mcp')}>Ask in Claude</button>
                                            </div>
                                        </div>
                                        <div className="hd-brief-chart">
                                            <div className="hd-brief-num"><b>{demoCount(data.users)}</b><span>users</span></div>
                                            <div className="hd-chart-box" key={range}>
                                                <LineChart
                                                    current={current}
                                                    previous={previous}
                                                    height={168}
                                                    top={50}
                                                    label="Users per day, this period against the previous one"
                                                    tag={<><b>{demoCount(current[current.length - 1] * 1000)}</b> {data.lastLabel}</>}
                                                />
                                            </div>
                                        </div>
                                    </article>

                                    <div className="hd-tiles">
                                        <div className="hd-tile hd-tile-accent">
                                            <span className="hd-lab">Clicks</span>
                                            <span className="hd-num">{demoCount(data.clicks[0])}</span>
                                            <span className="hd-sub">{demoDelta(data.clicks[1])}</span>
                                            <Spark className="hd-spark" values={demoSeries(16, [9, 14, 2.4, 21])} />
                                        </div>
                                        <div className="hd-tile">
                                            <span className="hd-lab">Users</span>
                                            <span className="hd-num">{demoCount(data.users)}</span>
                                            <span className="hd-sub hd-up">{demoDelta(data.delta)}</span>
                                            <Spark className="hd-spark" values={current} />
                                        </div>
                                        <div className="hd-tile hd-tile-ink">
                                            <span className="hd-lab">AI visits</span>
                                            <span className="hd-num">{demoCount(data.ai[0])}</span>
                                            <span className="hd-sub hd-up-ink">{demoDelta(data.ai[1])}</span>
                                            <Spark className="hd-spark" values={demoSeries(16, [6, 15, 2.0, 33])} />
                                        </div>
                                        <div className="hd-tile hd-tile-plain">
                                            <span className="hd-lab">Sites growing</span>
                                            <span className="hd-num">{data.grew}<small>/{SAMPLE_SITES}</small></span>
                                            <span className="hd-sub">{data.label}</span>
                                        </div>
                                    </div>

                                    <div className="hd-card">
                                        <div className="hd-card-h">
                                            <h3 className="hd-h3">Your sites</h3>
                                            <span className="hd-muted">{DEMO_MY_SITES.length} of {SAMPLE_SITES}</span>
                                            <span className="hd-hint">Private until you flip a switch<ArrowRight aria-hidden className="hd-i" strokeWidth={2} /></span>
                                        </div>
                                        <ul className="hd-sites">
                                            {DEMO_MY_SITES.map((s, i) => {
                                                const on = listed.includes(s.id);
                                                const [users, delta] = s.users[range];
                                                return (
                                                    <li key={s.id} className={cn('hd-site', on && 'hd-is-public')}>
                                                        <DemoLogo host={s.host} size={36} />
                                                        <span className="hd-nm"><b>{s.name}</b><i>{s.host}</i></span>
                                                        <span className="hd-site-num"><b>{demoCount(users)}</b><em className={delta >= 0 ? 'hd-up' : 'hd-down'}>{demoDelta(delta)}</em></span>
                                                        <Spark className="hd-sp" values={demoSeries(14, s.spark)} />
                                                        <span className="hd-pub">
                                                            <span className="hd-pub-label">{on ? 'Public' : 'Private'}</span>
                                                            <PublicSwitch on={on} name={s.name} onToggle={() => toggleSite(s.id)} nudge={!touched && i === 0} />
                                                        </span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            ) : null}

                            {view === 'traffic' ? <TrafficView /> : null}
                            {view === 'search' ? <SearchView /> : null}
                            {view === 'pages' ? <PagesView /> : null}
                            {view === 'dashboards' ? <DashboardsView /> : null}
                            {view === 'mcp' ? <ConnectAiView answer={answer} question={question} onAsk={ask} /> : null}
                        </div>

                        {view === 'overview' ? (
                        <aside className="hd-rail" aria-label="Live visitors and public status">
                            <div className="hd-rcard">
                                <div className="hd-rcard-h"><h3 className="hd-h3">Live now</h3><span className="hd-chip-live"><i className="hd-pulse" />LIVE</span></div>
                                <div className="hd-live-num"><b><Live value={myTotal} /></b><span>visitors on your sites right now</span></div>
                                <div className="hd-bars" aria-hidden>
                                    {bars.map((v, i) => <i key={i} style={{ height: `${Math.round(22 + (78 * (v - barMin)) / barSpan)}%` }} />)}
                                </div>
                                <div className="hd-bars-x" aria-hidden><span>30 min ago</span><span>now</span></div>
                                <ul className="hd-rl">
                                    {[...DEMO_MY_SITES].sort((a, b) => b.online - a.online).map((s) => (
                                        <li key={s.id}><DemoLogo host={s.host} size={28} /><span className="hd-t">{s.name}</span><b><Live value={online[s.id]} /></b></li>
                                    ))}
                                </ul>
                            </div>
                            <div className="hd-rcard hd-rcard-ink">
                                <div className="hd-kicker-ink">Public</div>
                                <h3 className="hd-h3">On the leaderboard</h3>
                                {mine.length ? (
                                    <ul className="hd-pub-list">
                                        {mine.map((s) => (
                                            <li key={s.id} className="hd-enter-now">
                                                <DemoLogo host={s.host} size={30} />
                                                <span className="hd-bname hd-bname-ink"><b><span>{s.name}</span></b><i>Dofollow link and badge on</i></span>
                                                <span className="hd-rank-chip">Public</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="hd-pub-empty">None of your sites is public yet. Flip a switch in Your sites and it gets a rank, a dofollow link and a live badge.</p>
                                )}
                                <button type="button" className="hd-btn hd-btn-accent" onClick={() => setMode('board')}>See the leaderboard<ArrowRight aria-hidden className="hd-i" strokeWidth={2} /></button>
                            </div>
                        </aside>
                        ) : null}
                    </div>

                    <section className="hd-board" aria-label="The public leaderboard" inert={mode !== 'board'}>
                        <div className="hd-bf">
                            <div className="hd-bf-head">
                                <div>
                                    <div className="hd-bf-kick"><span className="hd-chip-live"><i className="hd-pulse" />LIVE</span><span className="hd-kicker">Top sites · last 28 days</span></div>
                                    <h3 className="hd-bf-title">The verified traffic leaderboard</h3>
                                    <p className="hd-bf-sub">Real sites and real numbers, straight from Google. Every site is verified through Google, and each owner chooses what shows.</p>
                                </div>
                                {board.rows.length ? (
                                    <dl className="hd-bf-stats">
                                        <div><dt>Sites ranked</dt><dd>{board.total.toLocaleString('en-US')}</dd></div>
                                        {boardSum !== null ? <div><dt>Visitors · 28 days</dt><dd>{demoCount(boardSum)}</dd></div> : null}
                                    </dl>
                                ) : null}
                            </div>

                            <div className="hd-table">
                                <div className="hd-cols" aria-hidden>
                                    <span>#</span><span>Site</span><span className="hd-bcat">Category</span><span className="hd-fv"><span>Visitors</span><span>Change</span></span><span className="hd-share-h">Share of #1</span>
                                </div>
                                <ol className="hd-rows">
                                    {board.rows.map((r) => <BoardRow key={r.key} row={r} max={boardMax} />)}
                                    <li className="hd-slot">
                                        <span className="hd-rank">{nextRank}</span>
                                        <span className="hd-bsite">
                                            <span aria-hidden className="hd-slot-mark"><Plus strokeWidth={2.2} /></span>
                                            <span className="hd-bname"><b><span>{board.rows.length ? 'Your site here' : 'Be the first site on the board'}</span></b><i>Connect Google, pick a site you own, flip one switch.</i></span>
                                        </span>
                                        <Link href="/leaderboard/join" className="hd-btn hd-btn-ink">Add your site, free<ArrowRight aria-hidden className="hd-i" strokeWidth={2} /></Link>
                                    </li>
                                </ol>
                            </div>

                            <div className="hd-bf-foot">
                                <span>
                                    {board.sample ? 'Test server: these rows are seed data.' : board.updatedAt ? `Numbers from Google, updated ${fmtDay(board.updatedAt)}.` : 'Numbers from Google.'}
                                    {' '}Every listing gets a dofollow link and a badge.
                                </span>
                                <Link href="/leaderboard">See the full leaderboard<ArrowRight aria-hidden className="hd-i" strokeWidth={2} /></Link>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            <p className="hd-under">
                <span>The dashboard runs on sample data: flip a switch, change the date range. The leaderboard is the real one.</span>
                <button type="button" onClick={reset}>Reset</button>
                <Link href={demoHref}>Open the full live demo</Link>
            </p>
        </div>
    );
}
