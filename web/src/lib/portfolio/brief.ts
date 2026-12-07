/**
 * The portfolio home's "what changed" card in words: a headline, a second line and one or two sentences, all from the
 * numbers already on the page (totals vs the previous period, how many sites grew, the alerts). Pure, client-safe.
 */
import { fmtMetric } from '@/lib/metrics';
import { RANGE_LABEL } from './ranges';
import type { PortfolioAlert, PortfolioResponse } from './types';

export interface PortfolioBrief {
    /** First headline line: `before` + `figure` (drawn in the accent colour) + `after`. */
    lead: { before: string; figure: string | null; after: string };
    /** Second headline line. */
    follow: string;
    /** One or two sentences under the headline. */
    text: string;
    /** The alert the buttons point at (worst first), if any. */
    alert: PortfolioAlert | null;
    direction: 'up' | 'down' | 'flat' | 'none';
}

/** Changes smaller than this read as "steady". */
const STEADY_PCT = 0.5;

function pct(cur: number, prev: number | null | undefined): number | null {
    return typeof prev === 'number' && prev > 0 ? ((cur - prev) / prev) * 100 : null;
}

function lowerFirst(s: string): string {
    return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function plural(n: number, one: string, many: string): string {
    return n === 1 ? one : many;
}

export function buildBrief(data: PortfolioResponse): PortfolioBrief {
    const t = data.totals.traffic;
    const s = data.totals.search;
    // Visitors lead when the account has Analytics; a Search Console only account talks about clicks.
    const change = t ? pct(t.cur.users, t.prev?.users) : s ? pct(s.cur.clicks, s.prev?.clicks) : null;
    const subject = t ? 'Traffic is' : 'Search clicks are';

    let lead: PortfolioBrief['lead'];
    let direction: PortfolioBrief['direction'];
    if (change === null) {
        const amount = t ? `${fmtMetric('users', t.cur.users, { compact: true })} users` : s ? `${fmtMetric('clicks', s.cur.clicks, { compact: true })} clicks` : 'No numbers yet';
        lead = { before: '', figure: t || s ? amount : null, after: t || s ? ` in the ${RANGE_LABEL[data.range]}.` : 'No numbers yet.' };
        direction = 'none';
    } else if (Math.abs(change) < STEADY_PCT) {
        lead = { before: `${subject} steady.`, figure: null, after: '' };
        direction = 'flat';
    } else {
        lead = { before: `${subject} ${change > 0 ? 'up' : 'down'} `, figure: `${Math.abs(change).toFixed(1)}%`, after: '.' };
        direction = change > 0 ? 'up' : 'down';
    }

    // Alerts arrive worst first (lib/portfolio/build). Several alerts of one site count once.
    const alert = data.alerts[0] ?? null;
    const flagged = new Set(data.alerts.map((a) => a.siteKey)).size;
    // `total` counts the visible sites only (hidden ones are left out of every total).
    const { up, down, total: counted } = data.totals.sites;
    const follow = flagged > 0
        ? `${flagged === 1 ? 'One site needs' : `${flagged} sites need`} a look.`
        : counted > 0 && down === 0 ? 'No site is falling.' : 'No site needs attention.';

    const parts: string[] = [];
    if (counted > 0) {
        parts.push(`${up} of ${counted} ${plural(counted, 'site', 'sites')} grew${down > 0 ? `, ${down} fell` : ''}.`);
    }
    if (alert) parts.push(`${alert.host}: ${lowerFirst(alert.message)}.`);
    return { lead, follow, text: parts.join(' '), alert, direction };
}
