/**
 * The portfolio home's two extras: who is on the owner's sites now, and which sites are on the public leaderboard.
 * Client-safe: types and pure helpers only.
 */
import type { MyEntry } from '@/lib/leaderboard/types';
import type { PortfolioSite } from './types';

/** Sites one "live now" request adds up (two small Google reads each, cached per user and property). */
export const LIVE_MAX_SITES = 8;

/** GET /api/portfolio/live */
export interface PortfolioLive {
    /** One row per property asked for; `activeUsers` is null when Google did not answer for it. */
    sites: Array<{ property: string; activeUsers: number | null }>;
    /** Sum over the sites that answered (a visitor of two sites counts twice); null when none answered. */
    total: number | null;
    /** Active users per minute over the last 30, oldest first; empty when a site has no per-minute numbers. */
    perMinute: number[];
    /** ISO time of the oldest read that went into the numbers. */
    fetchedAt: string | null;
}

const digits = (s: string | null | undefined): string => (s ?? '').replace(/\D/g, '');

/** The sites whose live visitors the home page adds up: visible, with Analytics, most users first. */
export function liveSites(sites: readonly PortfolioSite[], max: number = LIVE_MAX_SITES): PortfolioSite[] {
    return sites
        .filter((s) => !s.hidden && s.ga4 && !s.ga4.missing && s.status !== 'no_access')
        .sort((a, b) => (b.traffic?.cur.users ?? -1) - (a.traffic?.cur.users ?? -1))
        .slice(0, max);
}

/** The query string of the live request for these sites (stable order, so the cache key does not change with sorting). */
export function liveQuery(sites: readonly PortfolioSite[]): string {
    return sites.map((s) => digits(s.ga4?.propertyId || s.ga4?.property)).filter(Boolean).sort().join(',');
}

/**
 * Where a site stands on the public leaderboard:
 *   unavailable  no Analytics property, so it cannot be listed (visitor numbers come from GA4)
 *   private      not listed
 *   draft        a listing exists but is not published (new, or paused by the owner)
 *   pending      published, waiting for the ownership check
 *   public       published and ranked
 */
export type PublicState = 'unavailable' | 'private' | 'draft' | 'pending' | 'public';

export interface SiteListing {
    state: PublicState;
    entry: MyEntry | null;
}

/** A site's listing, matched to the owner's leaderboard entries by GA4 property. */
export function listingOf(site: PortfolioSite, entries: readonly MyEntry[]): SiteListing {
    if (!site.ga4) return { state: 'unavailable', entry: null };
    const id = digits(site.ga4.propertyId || site.ga4.property);
    const entry = (id && entries.find((e) => digits(e.ga_property_id) === id)) || null;
    if (!entry) return { state: 'private', entry: null };
    if (entry.is_paused || !entry.is_active) return { state: 'draft', entry };
    return { state: entry.verification.ranked ? 'public' : 'pending', entry };
}

/** True when the switch shows "on". */
export function isListed(state: PublicState): boolean {
    return state === 'public' || state === 'pending';
}

/** The name a new listing starts with: the Analytics property's name when it has a real one, else the host. */
export function listingName(site: PortfolioSite): string {
    const name = site.ga4?.displayName ?? '';
    return name && !/^properties\//.test(name) ? name.split(/\s[–-]\s/)[0] : site.host || site.label;
}
