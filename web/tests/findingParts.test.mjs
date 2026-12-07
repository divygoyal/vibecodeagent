// A finding as a headline and its caption (the ink stage of the site pages): the split must keep the words of the
// finding, mark the right figure and never leave half a sentence in the headline.
import './_register-alias.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const { findingParts, trendFinding, rateFinding, updateImpactFinding } = await import('../src/components/site/lib/findings.ts');

const headline = (p) => `${p.before}${p.figure}${p.after}`;

test('a trend with a driver: the percent is the figure, the comparison and the driver are the caption', () => {
    const f = trendFinding({ metric: 'Users', driverUnit: 'users', cur: 47_800, prev: 42_150, compareText: 'previous 28 days', drivers: [{ label: 'Organic Search', cur: 20_000, prev: 17_259 }] });
    const p = findingParts(f.text);
    assert.equal(p.before, 'Users up ');
    assert.match(p.figure, /^\d+(\.\d+)?%$/);
    assert.equal(p.after, '.');
    assert.match(p.rest, /^Compared with the previous 28 days, led by Organic Search \(\+[\d.,K]+ users\)\.$/);
    // Nothing is lost: the headline and the caption hold every word of the finding.
    assert.ok(f.text.startsWith(headline(p).slice(0, -1)));
});

test('a fall, a steady number and a first period', () => {
    const down = findingParts(trendFinding({ metric: 'Clicks', cur: 800, prev: 1000, compareText: 'previous period' }).text);
    assert.equal(headline(down), 'Clicks down 20.0%.');
    assert.equal(down.rest, 'Compared with the previous period.');

    const steady = findingParts(trendFinding({ metric: 'Sessions', cur: 1005, prev: 1000, compareText: 'same period last year' }).text);
    assert.equal(steady.figure, '');
    assert.equal(steady.before, 'Sessions steady.');
    assert.match(steady.rest, /^Compared with the same period last year \(\+0\.5%\)\.$/);

    const fresh = findingParts(trendFinding({ metric: 'Users', cur: 1204, prev: 0, compareText: 'previous 28 days' }).text);
    assert.equal(fresh.figure, '');
    assert.equal(fresh.before, 'Users: 1,204, up from none.');
    assert.equal(fresh.rest, 'Compared with the previous 28 days.');
});

test('CTR in points and position: the new value or the change is marked', () => {
    const ctr = findingParts(rateFinding({ metric: 'ctr', cur: 0.032, prev: 0.034, compareText: 'previous 28 days' }).text);
    assert.equal(headline(ctr), 'CTR down 0.2 pt to 3.2%.');
    assert.equal(ctr.figure, '0.2 pt');

    const pos = findingParts(rateFinding({ metric: 'position', cur: 14.2, prev: 14.4, compareText: 'previous 28 days' }).text);
    assert.equal(headline(pos), 'Average position improved from 14.4 to 14.2.');
    assert.equal(pos.figure, '14.2');
    assert.equal(pos.rest, 'Compared with the previous 28 days.');

    const alone = findingParts(rateFinding({ metric: 'ctr', cur: 0.03 }).text);
    assert.equal(headline(alone), 'CTR is 3.0% in this period.');
    assert.equal(alone.rest, '');
});

test('a Google update finding is cut at "since"; unknown text stays whole', () => {
    const series = Array.from({ length: 30 }, (_, i) => ({ date: `2026-05-${String(i + 1).padStart(2, '0')}`, value: i < 20 ? 100 : 60 }));
    const f = updateImpactFinding(series, [{ name: 'May 2026 core update', start: '2026-05-21' }], 'Clicks');
    const p = findingParts(f.text);
    assert.match(headline(p), /^Clicks down \d+(\.\d+)?% a day on average\.$/);
    assert.match(p.rest, /^Since the May 2026 core update began \(May 21\)\.$/);

    const odd = findingParts('Busiest day: Nov 25, 2,655 users (1.3× the average day).');
    assert.deepEqual(odd, { before: 'Busiest day: Nov 25, 2,655 users (1.3× the average day).', figure: '', after: '', rest: '' });
});
