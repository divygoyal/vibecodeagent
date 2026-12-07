/** Server-side fetchers for the public leaderboard pages (server components, OG image, embed). */
import { lbAdmin } from './admin';
import { DEFAULT_RANGE, RANGES, TABS } from './constants';
import type { BoardResponse, BoardTab, EmbedPayload, ProfilePayload, RangeKey } from './types';

const TAB_SET = new Set<string>(TABS.map((t) => t.value));
const RANGE_SET = new Set<string>(RANGES.map((r) => r.value));
const SLUG_OR_ID_RE = /^[a-z0-9-]{1,150}$/;

export function parseTab(v: string | string[] | undefined): BoardTab {
    const s = Array.isArray(v) ? v[0] : v;
    return (s && TAB_SET.has(s) ? s : 'top') as BoardTab;
}

export function parseRange(v: string | string[] | undefined): RangeKey {
    const s = Array.isArray(v) ? v[0] : v;
    return (s && RANGE_SET.has(s) ? s : DEFAULT_RANGE) as RangeKey;
}

export interface BoardQuery {
    tab: BoardTab;
    range: RangeKey;
    category?: string;
    country?: string;
    q?: string;
    open_to?: string;
    page?: number;
    page_size?: number;
}

const EMPTY_BOARD = (q: BoardQuery): BoardResponse => ({
    tab: q.tab, range: q.range, focus: q.tab === 'search' ? 'clicks' : 'visitors', rows: [], total: 0,
    page: q.page ?? 1, pageSize: q.page_size ?? 25, categories: [], sponsored: [], open_slot_total: 0, updated_at: null,
});

/**
 * Preview source for a development machine: the public board of another TrafficClaw server, by its origin
 * (LB_PREVIEW_ORIGIN, for example https://trafficclaw.com). A local database has no listings, so without it every
 * page that shows the real board is empty on a laptop. It is read only when this server's own board has no rows,
 * with a plain public GET (no key, no cookie). Leave it unset in production.
 */
const PREVIEW_ORIGIN = (process.env.LB_PREVIEW_ORIGIN || '').trim().replace(/\/+$/, '');

export async function previewBoard(q: BoardQuery): Promise<BoardResponse | null> {
    if (!/^https?:\/\//.test(PREVIEW_ORIGIN)) return null;
    const qs = new URLSearchParams({ tab: q.tab, range: q.range, page: String(q.page ?? 1), page_size: String(q.page_size ?? 25) });
    if (q.category) qs.set('category', q.category);
    if (q.country) qs.set('country', q.country);
    if (q.q) qs.set('q', q.q.slice(0, 80));
    if (q.open_to) qs.set('open_to', q.open_to);
    try {
        const res = await fetch(`${PREVIEW_ORIGIN}/api/leaderboard?${qs}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8_000), next: { revalidate: 300 } });
        if (!res.ok) return null;
        const data = (await res.json()) as BoardResponse;
        return Array.isArray(data?.rows) ? { ...data, preview_origin: PREVIEW_ORIGIN } : null;
    } catch {
        return null;
    }
}

export async function getBoard(q: BoardQuery): Promise<BoardResponse> {
    const res = await lbAdmin<BoardResponse>('/api/lb/board', {
        query: { tab: q.tab, range: q.range, category: q.category, country: q.country, q: q.q?.slice(0, 80), open_to: q.open_to, page: q.page ?? 1, page_size: q.page_size ?? 25 },
        revalidate: 60,
        timeoutMs: 8_000,
    });
    const own = res.ok && res.data ? res.data : null;
    if (own && own.rows.length > 0) return own;
    // An empty or unreachable board: the preview source if one is set (a development machine), else what we have.
    return (await previewBoard(q)) ?? own ?? EMPTY_BOARD(q);
}

export async function getProfile(idOrSlug: string, range: RangeKey): Promise<ProfilePayload | null> {
    if (!SLUG_OR_ID_RE.test(idOrSlug)) return null;
    const res = await lbAdmin<ProfilePayload>(`/api/lb/profile/${encodeURIComponent(idOrSlug)}`, { query: { range }, revalidate: 60, timeoutMs: 8_000 });
    return res.ok ? res.data : null;
}

export async function getEmbed(idOrSlug: string, range: RangeKey = DEFAULT_RANGE): Promise<EmbedPayload | null> {
    if (!SLUG_OR_ID_RE.test(idOrSlug)) return null;
    const res = await lbAdmin<EmbedPayload>(`/api/lb/embed/${encodeURIComponent(idOrSlug)}`, { query: { range }, revalidate: 60, timeoutMs: 6_000 });
    return res.ok ? res.data : null;
}
