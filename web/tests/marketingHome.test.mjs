// The home page: social-proof thresholds, the demo's rules and links, and the real leaderboard rows it shows.
// Run: cd web && node --test tests/
import './_register-alias.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const { PROOF_MIN, proofItems } = await import('../src/components/marketing/home/proof.ts');
const { buildMarketingDemoActions } = await import('../src/components/marketing/demo/data.ts');
const { RELEASES, HOME_HIGHLIGHTS } = await import('../src/components/marketing/changelog/entries.ts');

test('social proof is hidden below the thresholds and never invented', () => {
    assert.deepEqual(proofItems(null), []);
    assert.deepEqual(proofItems(undefined), []);
    // Live board on 2026-10-27: 6 listed, 0 owner-verified -> nothing.
    assert.deepEqual(proofItems({ listed: 6, verified: 0 }), []);
    assert.deepEqual(proofItems({ listed: PROOF_MIN.listed - 1, verified: PROOF_MIN.verified - 1 }), []);
});

test('each figure shows on its own once it clears its threshold', () => {
    const onlyListed = proofItems({ listed: PROOF_MIN.listed, verified: 3 });
    assert.deepEqual(onlyListed.map((p) => [p.key, p.value]), [['listed', PROOF_MIN.listed]]);
    const both = proofItems({ listed: 240, verified: 80 });
    assert.deepEqual(both.map((p) => [p.key, p.value]), [['listed', 240], ['verified', 80]]);
    assert.deepEqual(proofItems({ listed: Number.NaN, verified: 50 }).map((p) => p.key), ['verified']);
});

test('the Actions preview uses the app rules on sample data, ranked by gain', () => {
    const now = Date.UTC(2026, 9, 27, 12);
    const data = buildMarketingDemoActions('acme', 3, now);
    assert.ok(data, 'acme has Search Console data');
    assert.equal(data.site.slug, 'acme');
    assert.equal(data.actions.length, 3);
    for (const a of data.actions) {
        assert.ok(a.gain >= 3, 'tasks below 3 clicks a month are dropped, like the app');
        assert.ok(['striking', 'low_ctr'].includes(a.type));
        if (a.type === 'striking') {
            // Page-one queries (position under 10.5) move into the top 5; the rest reach the first page.
            if (a.position < 10.5) assert.match(a.title, /^Move “.+” up into the top 5$/);
            else assert.match(a.title, /^Push “.+” onto the first page$/);
            assert.ok(a.position >= 8 && a.position <= 20, 'striking distance is position 8-20');
        }
    }
    const rank = { high: 3, medium: 2, low: 1 };
    for (let i = 1; i < data.actions.length; i++) {
        assert.ok(rank[data.actions[i - 1].impact] >= rank[data.actions[i].impact], 'impact first');
    }
    // Deterministic for the same day.
    assert.deepEqual(buildMarketingDemoActions('acme', 3, now), data);
});

test('a site without Search Console has no preview', () => {
    assert.equal(buildMarketingDemoActions('creativeprints', 3, Date.UTC(2026, 9, 27, 12)), null);
    assert.equal(buildMarketingDemoActions('no-such-site'), null);
});

test('changelog entries are dated, anchored and non-empty', () => {
    const ids = new Set();
    for (const r of RELEASES) {
        assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(!ids.has(r.id), `unique id ${r.id}`);
        ids.add(r.id);
        assert.ok(r.groups.length > 0 && r.groups.every((g) => g.items.length > 0));
    }
    assert.equal(HOME_HIGHLIGHTS.length, 3);
    for (const h of HOME_HIGHLIGHTS) assert.ok(ids.has(h.href.split('#')[1]), `${h.href} points at a release`);
});

// Round 3 home page: demo deep links, the theme rule, and the server data built from the demo generator.
const { demoHref } = await import('../src/components/marketing/home/demoLinks.ts');
const { resolveHomeTheme } = await import('../src/components/marketing/home/homeTheme.ts');
const { buildHomeData, HOME_RANGES } = await import('../src/components/marketing/home/homeData.ts');
const { getDemoSites } = await import('../src/lib/demo/catalog.ts');

test('demo deep links follow the /demo?to=<path> contract and stay readable', () => {
    assert.equal(demoHref(), '/demo?to=/dashboard');
    assert.equal(demoHref('/dashboard/s/acmeanalytics.example/actions'), '/demo?to=/dashboard/s/acmeanalytics.example/actions');
    // A query inside the target is encoded so it stays part of `to`.
    const href = demoHref('/dashboard/s/x/traffic?tab=realtime&r=1');
    assert.equal(new URL(href, 'https://t.example').searchParams.get('to'), '/dashboard/s/x/traffic?tab=realtime&r=1');
});

test('the home page theme: light by default, dark only by the visitor\'s own choice', () => {
    assert.equal(resolveHomeTheme('dark', false), 'dark');
    assert.equal(resolveHomeTheme('light', true), 'light');
    // Nothing chosen: light, even on a device set to dark.
    assert.equal(resolveHomeTheme(null, true), 'light');
    assert.equal(resolveHomeTheme(null, false), 'light');
    // "System" is a choice: then the device decides.
    assert.equal(resolveHomeTheme('system', true), 'dark');
    assert.equal(resolveHomeTheme('system', false), 'light');
    assert.equal(resolveHomeTheme('bogus', true), 'light');
});

test('the inline home theme script follows the same rule as resolveHomeTheme', async () => {
    const { HOME_THEME_SCRIPT } = await import('../src/components/marketing/home/homeTheme.ts');
    const run = (saved, prefersDark) => {
        const attrs = {};
        const root = { setAttribute: (k, v) => { attrs[k] = v; }, style: {} };
        const sandbox = {
            localStorage: { getItem: () => saved },
            window: { matchMedia: () => ({ matches: prefersDark }) },
            document: { documentElement: root, querySelector: () => null },
        };
        sandbox.window.localStorage = sandbox.localStorage;
        new Function('localStorage', 'window', 'document', HOME_THEME_SCRIPT)(sandbox.localStorage, sandbox.window, sandbox.document);
        return attrs['data-theme'];
    };
    for (const saved of [null, 'light', 'dark', 'system', 'bogus']) {
        for (const dark of [true, false]) assert.equal(run(saved, dark), resolveHomeTheme(saved, dark), `${saved} / OS dark ${dark}`);
    }
});

test('home data: every range, a story with real numbers, tour links into the demo on catalogue hosts', () => {
    const now = Date.UTC(2026, 9, 27, 12);
    const { byRange, story, tour } = buildHomeData(now);
    assert.deepEqual(Object.keys(byRange).sort(), [...HOME_RANGES].sort());
    for (const r of HOME_RANGES) assert.ok(byRange[r].sites.length >= 8, `${r} has the sample sites`);

    assert.equal(story.sites.length, 4);
    for (let i = 1; i < story.sites.length; i++) assert.ok(story.sites[i - 1].clicks >= story.sites[i].clicks, 'sites by clicks');
    assert.ok(story.drop && story.drop.changePct < 0, 'a drop is flagged');
    assert.ok(story.fix && story.fix.gain > 0 && story.fix.title.length > 0, 'the drop comes with a fix');
    assert.match(story.fixHref, /^\/demo\?to=\/dashboard\/s\/[^/]+\/actions$/);

    const hosts = new Set(getDemoSites().map((s) => s.host.replace(/^www\./, '')));
    assert.ok(hosts.has(tour.host), 'tour host comes from the catalogue');
    assert.ok(byRange['28d'].sites.some((s) => s.slug === tour.slug), 'tour slug is a real app slug');
    for (const k of ['portfolio', 'site', 'fixes', 'traffic', 'dashboards', 'ask']) {
        assert.match(tour[k], /^\/demo\?to=\/dashboard(\/|$)/, `${k} deep-links into the demo`);
    }
    // Deterministic for the same day.
    assert.deepEqual(buildHomeData(now).story, story);
});

test('the home leaderboard never shows test-domain rows on a real server', async () => {
    const { boardRowsFor, isSampleHost, isTestServer } = await import('../src/components/marketing/home/proof.ts');
    assert.ok(isSampleHost('searchmetrics.example') && isSampleHost('a.test') && isSampleHost('x.example.'));
    assert.ok(!isSampleHost('trafficclaw.com') && !isSampleHost('example.com') && !isSampleHost(null));
    assert.ok(isTestServer('localhost') && isTestServer('127.0.0.1') && !isTestServer('trafficclaw.com'));
    const rows = [{ host: 'real.com' }, { host: 'seed.example' }, { host: null }];
    assert.deepEqual(boardRowsFor(rows, false), { rows: [{ host: 'real.com' }, { host: null }], sample: false });
    assert.deepEqual(boardRowsFor(rows, true), { rows, sample: true });
    assert.deepEqual(boardRowsFor([{ host: 'real.com' }], true).sample, false);
});

// The shape of /api/lb/board (tab=top, range=28d): the admin API has applied each owner's privacy already.
const HOME_BOARD = { range: '28d', total: 6, updated_at: '2026-12-06T03:00:00Z', rows: [
    { id: 9, rank: 1, slug: 'pixelforge', name: 'PixelForge Games', website_url: 'https://pixelforge.example', category: 'Games', visitors: { mode: 'exact', value: 109_400, delta_pct: 4.2 }, verification: { level: 'owner', label: 'Verified owner (Search Console)', ranked: true }, spark: { metric: 'visitors', mode: 'exact', values: [3, null, 5, 8, 13] }, is_new: true },
    { id: 10, rank: 2, slug: 'bytebrief', name: 'ByteBrief Newsletter', website_url: 'https://bytebrief.example', category: 'Newsletter', visitors: { mode: 'range', label: '50K–100K', delta_pct: null }, verification: { level: 'owner', label: 'Verified owner (Search Console)', ranked: true }, spark: { metric: 'visitors', mode: 'range', values: [10, 20] } },
    { id: 2, rank: 3, slug: 'health', name: 'Health Insights', website_url: 'https://www.healthinsights.example', category: 'Other', visitors: { mode: 'range', label: '10K–50K', delta_pct: 2.5 }, verification: { level: 'ga4', label: 'GA4 connected', ranked: true } },
    { id: 1, rank: 4, slug: 'acme', name: 'Acme Analytics', website_url: 'acmeanalytics.example', visitors: { mode: 'exact', value: 46_800, delta_pct: 8.2 } },
    { id: 5, rank: 5, slug: 'x', name: 'X', website_url: null, visitors: null, verification: { level: 'ga4', label: 'GA4 connected', ranked: true } },
    { id: 6, rank: 6, slug: null, name: 'Y', website_url: null, visitors: null },
] };

test('the home window\'s leaderboard is the board\'s own rows: ranks, privacy ranges and order as /leaderboard', async () => {
    const { heroBoard } = await import('../src/components/marketing/home/proof.ts');
    const hero = heroBoard(HOME_BOARD, true);
    assert.deepEqual(hero.rows.map((r) => [r.rank, r.name, r.visitors, r.value]), [
        [1, 'PixelForge Games', '109K', 109_400], [2, 'ByteBrief Newsletter', '50K–100K', null], [3, 'Health Insights', '10K–50K', null],
        [4, 'Acme Analytics', '46.8K', 46_800], [5, 'X', null, null], [6, 'Y', null, null],
    ]);
    assert.equal(hero.total, 6);
    assert.equal(hero.updatedAt, '2026-12-06T03:00:00Z');
    assert.equal(hero.sample, true, 'a test server says its rows are seed data');
    assert.equal(hero.rows[2].host, 'healthinsights.example');
    assert.equal(hero.rows[0].href, '/leaderboard/pixelforge');
    assert.equal(hero.rows[5].href, '/leaderboard/6', 'no slug: the id');
    assert.deepEqual(hero.rows.map((r) => r.level), ['owner', 'owner', 'ga4', 'none', 'ga4', 'none']);
    assert.deepEqual(hero.rows.map((r) => r.category), ['Games', 'Newsletter', null, null, null, null], '"Other" is not shown as a category');
    assert.deepEqual(hero.rows[0].spark, [3, 5, 8, 13], 'gaps in the trend are left out');
    assert.equal(hero.rows[1].spark, null, 'two points are not a trend');
    assert.equal(hero.rows[0].isNew, true);
    // An owner who shows a range never gets an exact number (and so no bar sized by it) on the home page.
    for (const r of hero.rows) {
        const v = HOME_BOARD.rows.find((b) => b.name === r.name).visitors;
        if (v?.mode === 'range') assert.deepEqual([r.visitors, r.value], [v.label, null]);
    }
    // A cut list keeps the board's count.
    assert.deepEqual([heroBoard(HOME_BOARD, true, 3).rows.length, heroBoard(HOME_BOARD, true, 3).total], [3, 6]);
    // A real server never shows a row on a reserved test domain, and does not count it.
    const real = heroBoard(HOME_BOARD, false);
    assert.deepEqual(real.rows.map((r) => r.name), ['X', 'Y']);
    assert.deepEqual([real.total, real.sample], [2, false]);
    // Rows read from another server's public board (a development machine) link to that server.
    assert.equal(heroBoard({ ...HOME_BOARD, preview_origin: 'https://trafficclaw.com' }, true).rows[0].href, 'https://trafficclaw.com/leaderboard/pixelforge');
    // Nothing invented when there is no board.
    for (const empty of [null, {}, { entries: [{ startup_name: 'old' }] }]) assert.deepEqual(heroBoard(empty, false), { rows: [], total: 0, updatedAt: null, sample: false });
});

test('the "go public" example is the board\'s first listing, and its badge draws only the public row', async () => {
    const { topListing } = await import('../src/components/marketing/home/proof.ts');
    const { badgeSvg } = await import('../src/lib/leaderboard/badgeSvg.ts');
    const top = topListing(HOME_BOARD, true);
    assert.equal(top.row.name, 'PixelForge Games');
    assert.deepEqual([top.total, top.sample], [6, true]);
    assert.deepEqual(
        { id: top.badge.id, slug: top.badge.slug, name: top.badge.name, range: top.badge.range, visitors: top.badge.visitors, rank_overall: top.badge.rank_overall, rank_category: top.badge.rank_category, live_enabled: top.badge.live_enabled },
        { id: 9, slug: 'pixelforge', name: 'PixelForge Games', range: '28d', visitors: { mode: 'exact', value: 109_400, delta_pct: 4.2 }, rank_overall: 1, rank_category: null, live_enabled: false },
    );
    const svg = badgeSvg({ data: top.badge, variant: 'stats', theme: 'light' });
    assert.match(svg, /PixelForge Games/);
    assert.match(svg, /Verified owner \(Search Console\)/);
    // On a real server the example is the first real listing, with what its owner shares (here: no number).
    const real = topListing(HOME_BOARD, false);
    assert.deepEqual([real.row.name, real.badge.visitors, real.sample, real.total], ['X', null, false, 2]);
    // The range is the one field the badge writes as it is: only a known one gets through.
    assert.equal(topListing({ ...HOME_BOARD, range: '<svg onload=alert(1)>' }, true).badge.range, '28d');
    assert.equal(topListing({ ...HOME_BOARD, range: '3m' }, true).badge.range, '3m');
    // No listing, or a row without its verification: no example (the page then shows a labelled sample).
    assert.equal(topListing(null, false), null);
    assert.equal(topListing({ rows: [] }, false), null);
    assert.equal(topListing({ rows: [HOME_BOARD.rows[5]] }, false), null);
});

test('every tool the home page shows in a conversation is one of the connector\'s tools', async () => {
    const { DEMO_ANSWERS, DEMO_MY_SITES } = await import('../src/components/marketing/home/heroDemoData.ts');
    const { TOOL_SUMMARIES } = await import('../src/components/connect-ai/toolSummaries.ts');
    const names = new Set(TOOL_SUMMARIES.map((t) => t.name));
    for (const [key, answer] of Object.entries(DEMO_ANSWERS)) {
        assert.ok(names.has(answer.tool), `${key}: ${answer.tool}`);
        assert.ok(answer.question.length > 0 && answer.rows.length > 0 && answer.text.some((part) => part.strong));
    }
    // The "right now" answer adds up to the sample sites' own starting figures.
    const online = DEMO_MY_SITES.reduce((n, s) => n + s.online, 0);
    assert.equal(DEMO_ANSWERS.live.text[0].t, `${online} people`);
    assert.equal(DEMO_ANSWERS.live.rows.reduce((n, r) => n + Number(r.value), 0), online);
});
