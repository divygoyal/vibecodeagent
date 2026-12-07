/**
 * Sample data for the dashboard side of the home page's working window (HeroDemo). Everything here is invented and
 * sits on reserved `.example` hosts, so it can never be mistaken for a real site; the window says "sample data" next
 * to it. Pure and deterministic: the server and the browser render the same first frame.
 *
 * The leaderboard side of the window is not sample data: it shows the real public board (proof.ts heroBoard).
 */

export type DemoRange = '7d' | '28d' | '3m';

/** A line that moves from `from` to `to` over n points with a little seeded wobble. */
export type SeriesSpec = readonly [from: number, to: number, wobble: number, seed: number];

export function demoSeries(n: number, [from, to, wobble, seed]: SeriesSpec): number[] {
    let s = seed;
    const out: number[] = [];
    for (let i = 0; i < n; i += 1) {
        s = (s * 9301 + 49297) % 233280;
        const t = n === 1 ? 1 : i / (n - 1);
        out.push(from + (to - from) * t + (s / 233280 - 0.5) * wobble + Math.sin(i * 0.9 + seed) * wobble * 0.3);
    }
    return out;
}

export interface DemoRangeData {
    label: string;
    /** Sites that grew, out of 11. */
    grew: number;
    /** Users, change against the previous period (percent). */
    delta: number;
    users: number;
    clicks: readonly [value: number, deltaPct: number];
    ai: readonly [value: number, deltaPct: number];
    /** How far the one falling site is down (percent). */
    drop: number;
    points: number;
    /** Users per point, in thousands. */
    current: SeriesSpec;
    previous: SeriesSpec;
    /** What the last point of the chart is. */
    lastLabel: string;
}

export const DEMO_RANGES: Record<DemoRange, DemoRangeData> = {
    '7d': { label: 'last 7 days', grew: 8, delta: 4.2, users: 127_000, clicks: [112_000, 3.1], ai: [540, 18], drop: 9.1, points: 7, current: [17.4, 19.6, 0.7, 3], previous: [17.0, 18.3, 0.6, 5], lastLabel: 'today' },
    '28d': { label: 'last 28 days', grew: 9, delta: 10.7, users: 499_000, clicks: [442_000, 5.6], ai: [2080, 27], drop: 18.4, points: 28, current: [14.6, 21.4, 1.3, 7], previous: [13.9, 17.2, 1.0, 11], lastLabel: 'today' },
    '3m': { label: 'last 3 months', grew: 10, delta: 16.3, users: 1_520_000, clicks: [1_310_000, 12.4], ai: [5410, 61], drop: 6.5, points: 13, current: [96, 133, 5, 9], previous: [91, 109, 4, 13], lastLabel: 'this week' },
};

export interface DemoSite {
    id: string;
    name: string;
    host: string;
    /** Users and change per range. */
    users: Record<DemoRange, readonly [value: number, deltaPct: number]>;
    online: number;
    low: number;
    high: number;
    spark: SeriesSpec;
}

/** The visitor's own sites in the demo. */
export const DEMO_MY_SITES: readonly DemoSite[] = [
    { id: 'acme', name: 'Acme Analytics', host: 'acmeanalytics.example', users: { '7d': [12_100, 6.0], '28d': [47_800, 13.8], '3m': [139_000, 22.0] }, online: 71, low: 48, high: 104, spark: [10, 16, 2.2, 4] },
    { id: 'health', name: 'Health Insights', host: 'healthinsights.example', users: { '7d': [9300, -9.1], '28d': [39_200, -18.4], '3m': [131_000, -6.5] }, online: 55, low: 36, high: 80, spark: [16, 9.5, 2.0, 8] },
    { id: 'search', name: 'Search Metrics', host: 'searchmetrics.example', users: { '7d': [74_200, 2.8], '28d': [294_000, 6.4], '3m': [866_000, 11.2] }, online: 418, low: 330, high: 520, spark: [12, 13.6, 2.6, 15] },
];

export type DemoAnswerKey = 'lost' | 'chatgpt' | 'week' | 'live';

export interface DemoAnswer {
    question: string;
    /** The connector's tool an AI app calls for this (components/connect-ai/toolSummaries.ts). */
    tool: string;
    /** What the tool read. */
    source: string;
    /** Sentence parts; `strong` parts are set bold. */
    text: ReadonlyArray<{ t: string; strong?: boolean }>;
    rows: ReadonlyArray<{ label: string; value: string; delta?: string; down?: boolean }>;
}

/** Questions asked through the connector (in Claude, ChatGPT or another AI app), answered from the sample numbers. */
export const DEMO_ANSWERS: Record<DemoAnswerKey, DemoAnswer> = {
    lost: {
        question: 'Which of my sites lost the most clicks?',
        tool: 'top_movers',
        source: 'Search Console, 11 sites',
        text: [{ t: 'healthinsights.example', strong: true }, { t: ' lost the most: 37,264 clicks, down from 47,616. Two more sites are down slightly.' }],
        rows: [
            { label: 'healthinsights.example', value: '37,264', delta: '21.7%', down: true },
            { label: 'datavizpro.example', value: '10,628', delta: '2.3%', down: true },
            { label: 'searchmetrics.example', value: '231,876', delta: '0.2%', down: true },
        ],
    },
    chatgpt: {
        question: 'What is ChatGPT sending me?',
        tool: 'ga4_run_report',
        source: 'Google Analytics, 11 sites',
        text: [{ t: 'ChatGPT sent ' }, { t: '1,284 sessions', strong: true }, { t: ' in the last 28 days, up 32%. Most of them land on three pages.' }],
        rows: [
            { label: '/pricing', value: '412', delta: '41%' },
            { label: '/guides/ga4-setup', value: '338', delta: '28%' },
            { label: '/blog/ai-traffic', value: '207', delta: '19%' },
        ],
    },
    week: {
        question: 'Compare this week with last week.',
        tool: 'compare_periods',
        source: 'Analytics and Search Console, 11 sites',
        text: [{ t: 'This week your 11 sites had ' }, { t: '127K users', strong: true }, { t: ', up 4.2% on last week. Search clicks and visits from AI assistants grew too.' }],
        rows: [
            { label: 'Users', value: '127K', delta: '4.2%' },
            { label: 'Search clicks', value: '112K', delta: '3.1%' },
            { label: 'Visits from AI assistants', value: '540', delta: '18%' },
        ],
    },
    // From the sample sites' starting "online now" figures; the window re-asks it with its live counters.
    live: demoLiveAnswer(demoInitialOnline()),
};

/** "How many people are on my sites right now?", answered from the given per-site figures (the demo's live counters). */
export function demoLiveAnswer(online: Record<string, number>): DemoAnswer {
    const sites = [...DEMO_MY_SITES].sort((a, b) => online[b.id] - online[a.id]);
    const total = sites.reduce((n, s) => n + online[s.id], 0);
    return {
        question: 'How many people are on my sites right now?',
        tool: 'ga4_realtime',
        source: 'Google Analytics, realtime',
        text: [{ t: `${total.toLocaleString('en-US')} people`, strong: true }, { t: ` are on your sites right now. Most of them are on ${sites[0].name}.` }],
        rows: sites.map((s) => ({ label: s.host, value: online[s.id].toLocaleString('en-US') })),
    };
}

// ───────────── one site's pages (Traffic, Search, Pages), as the app's own demo shows them ─────────────

/** The sample site the window opens for its site pages. */
export const DEMO_SITE = { name: 'Acme Analytics', host: 'acmeanalytics.example' } as const;

export interface DemoStat {
    label: string;
    value: string;
    /** "▲ 13.9%" as written; null when the figure has no comparison. */
    delta: string | null;
    down?: boolean;
}

/** The Traffic page of the sample site, last 28 days against the 28 before. */
export const DEMO_TRAFFIC = {
    eyebrow: 'Google Analytics 4 · last 28 days vs previous',
    tabs: ['Overview', 'Pages', 'Sources', 'Audience', 'Realtime', 'Events & goals', 'Funnels', 'Journeys', 'Retention'],
    online: 40,
    kpis: [
        { label: 'Users', value: '47.8K', delta: '▲ 13.9%' },
        { label: 'Sessions', value: '75.2K', delta: '▲ 12.0%' },
        { label: 'Pageviews', value: '196K', delta: '▲ 12.0%' },
        { label: 'Key events', value: '2,544', delta: '▲ 19.2%' },
        { label: 'AI traffic', value: '1,140', delta: '▲ 7.1%' },
    ] as readonly DemoStat[],
    headline: ['Users up ', '13.9%', '.'] as const,
    sub: 'Compared with the previous 28 days, led by Organic Search (+2,752 users).',
    /** Users per day, in hundreds: this period and the one before. */
    current: [14.2, 20.4, 2.6, 7] as SeriesSpec,
    previous: [13.1, 17.6, 2.2, 11] as SeriesSpec,
    small: [
        { label: 'Engagement rate', value: '65.0%', delta: '▼ 0.3 pt', down: true },
        { label: 'Avg. session duration', value: '3m 01s', delta: '▲ 1.6%' },
        { label: 'New users', value: '41.1K', delta: '▲ 14.0%' },
        { label: 'Views per session', value: '2.6', delta: null },
    ] as readonly DemoStat[],
    sources: [
        { name: 'Google', sessions: 32_252 },
        { name: 'Direct', sessions: 18_045 },
        { name: 'Newsletter', sessions: 3204 },
        { name: 'Bing', sessions: 2606 },
        { name: 'Reddit', sessions: 1938 },
    ],
    /** Sessions from AI assistants; they add up to the "AI traffic" tile. */
    ai: [
        { name: 'ChatGPT', sessions: 702 },
        { name: 'Perplexity', sessions: 221 },
        { name: 'Gemini', sessions: 124 },
        { name: 'Claude', sessions: 93 },
    ],
} as const;

/** The Search page of the sample site. */
export const DEMO_SEARCH = {
    eyebrow: 'Search Console · last 28 days vs previous',
    tabs: ['Performance', 'Opportunities', 'Cannibalization', 'Winners & losers', 'Indexing'],
    metrics: [
        { label: 'Clicks', value: '23.7K', delta: '▲ 18.9%', on: true },
        { label: 'Impressions', value: '785K', delta: '▲ 14.3%', on: true },
        { label: 'CTR', value: '3.0%', delta: '▲ 0.1 pt', on: false },
        { label: 'Avg. position', value: '17.3', delta: '▲ 0.2', on: false },
    ],
    headline: ['Clicks up ', '18.9%', '.'] as const,
    sub: 'Compared with the previous 28 days, led by the homepage (+1,767 clicks).',
    clicks: [640, 1010, 150, 5] as SeriesSpec,
    impressions: [24, 31, 3.4, 17] as SeriesSpec,
    queries: [
        { query: 'product analytics', clicks: 3412, impressions: 96_000, ctr: '3.6%', position: '6.2', delta: 21.4 },
        { query: 'cohort analysis', clicks: 2187, impressions: 44_800, ctr: '4.9%', position: '4.8', delta: 9.6 },
        { query: 'funnel analysis examples', clicks: 1541, impressions: 31_200, ctr: '4.9%', position: '5.1', delta: 17.5 },
        { query: 'north star metric', clicks: 1204, impressions: 52_300, ctr: '2.3%', position: '9.4', delta: -4.2 },
        { query: 'dau mau ratio', clicks: 986, impressions: 26_100, ctr: '3.8%', position: '7.7', delta: 12.8 },
    ],
} as const;

export interface DemoPageRow {
    title: string;
    path: string;
    views: number;
    users: number;
    time: string;
    clicks: number | null;
    impressions: number | null;
    position: string | null;
    delta: number;
    /** Relative weight of its trend bars, 0 to 1. */
    weight: number;
}

/** The Pages page of the sample site: every URL with its Analytics and Search numbers side by side. */
export const DEMO_PAGES = {
    eyebrow: 'Analytics and Search side by side · last 28 days',
    filters: [['All', 46], ['Gaining', 31], ['Declining', 4], ['Decaying', 2], ['No search clicks', 3]] as ReadonlyArray<readonly [string, number]>,
    total: 46,
    rows: [
        { title: 'Acme Analytics – Product analytics for growing teams', path: '/ (home)', views: 35_302, users: 15_701, time: '2m 41s', clicks: 7172, impressions: 96_025, position: '10.3', delta: 12.8, weight: 1 },
        { title: 'How to measure product-market fit', path: '/blog/how-to-measure-product-market-fit', views: 26_786, users: 11_913, time: '3m 07s', clicks: 549, impressions: 59_986, position: '18.9', delta: 12.8, weight: 0.78 },
        { title: 'Dashboard', path: '/app/dashboard', views: 16_941, users: 7535, time: '5m 02s', clicks: null, impressions: null, position: null, delta: 13.4, weight: 0.5 },
        { title: 'Cohort analysis for SaaS: a practical guide', path: '/blog/cohort-analysis-for-saas-a-practical-guide', views: 13_412, users: 5965, time: '3m 49s', clicks: 1541, impressions: 44_824, position: '14.3', delta: 4.9, weight: 0.4 },
        { title: 'Pricing', path: '/pricing', views: 10_289, users: 4576, time: '2m 47s', clicks: 965, impressions: 10_146, position: '21.2', delta: 4.4, weight: 0.31 },
        { title: 'Log in', path: '/login', views: 8300, users: 3691, time: '5m 02s', clicks: 1037, impressions: 4036, position: '6.0', delta: 13.7, weight: 0.25 },
        { title: 'Funnel analysis explained with examples', path: '/blog/funnel-analysis-explained-with-examples', views: 8064, users: 3586, time: '3m 15s', clicks: 210, impressions: 15_360, position: '14.1', delta: 17.5, weight: 0.24 },
        { title: 'Reports', path: '/app/reports', views: 7389, users: 3286, time: '5m 02s', clicks: null, impressions: null, position: null, delta: 12.6, weight: 0.22 },
    ] as readonly DemoPageRow[],
} as const;

/** The Dashboards page: templates to start from and the dashboards already built. */
export const DEMO_DASHBOARDS = {
    templates: [
        { title: 'Executive summary', who: 'Owners and executives', kind: 'mix' },
        { title: 'SEO opportunities', who: 'SEO specialists', kind: 'table' },
        { title: 'AI traffic', who: 'Everyone watching AI search', kind: 'donut' },
        { title: 'Client monthly SEO report', who: 'Agencies and freelancers', kind: 'line' },
    ],
    templateCount: 27,
    boards: [
        { title: 'Acme Analytics – weekly overview', site: 'acmeanalytics.example', widgets: 8, kind: 'mix' },
        { title: 'All sites at a glance', site: 'All sites', widgets: 5, kind: 'bars' },
        { title: 'Puzzle Hub – search performance', site: 'puzzlehub.example', widgets: 8, kind: 'line' },
    ],
} as const;

/** A count as the demo writes it: 4,310 · 47.8K · 442K · 1.52M. */
export function demoCount(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
    if (n >= 100_000) return `${Math.round(n / 1000)}K`;
    if (n >= 10_000) return `${(n / 1000).toFixed(1)}K`;
    return Math.round(n).toLocaleString('en-US');
}

/** "▲ 10.7%" / "▼ 3.4%": direction is in the arrow, never in colour alone. */
export function demoDelta(pct: number): string {
    const a = Math.abs(pct);
    return `${pct >= 0 ? '▲' : '▼'} ${Math.round(a) === a ? String(a) : a.toFixed(1)}%`;
}

export function demoInitialOnline(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const s of DEMO_MY_SITES) out[s.id] = s.online;
    return out;
}

/** The last 30 minutes of "visitors on your sites", oldest first. */
export function demoInitialBars(): number[] {
    return demoSeries(30, [500, 544, 46, 23]).map((v) => Math.round(v));
}

/** One step of the live simulation: a site or two drift a little, inside their own bounds. `rand` is Math.random in the browser. */
export function demoDrift(online: Record<string, number>, rand: () => number): Record<string, number> {
    const next = { ...online };
    for (let k = 0; k < 2; k += 1) {
        const s = DEMO_MY_SITES[Math.floor(rand() * DEMO_MY_SITES.length)];
        const cur = next[s.id];
        const step = Math.max(1, Math.round(cur * (0.02 + rand() * 0.06)));
        next[s.id] = Math.max(s.low, Math.min(s.high, cur + (rand() < 0.5 ? -step : step)));
    }
    return next;
}
