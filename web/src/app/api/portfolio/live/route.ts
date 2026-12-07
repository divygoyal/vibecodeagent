import { NextRequest, NextResponse } from 'next/server';
import { rateLimited, sessionUserId } from '@/lib/builder/server/access';
import { REALTIME_MINUTES } from '@/lib/builder/realtime';
import { evaluateRealtime, realtimeDeps } from '@/lib/builder/server/realtime';
import { ownerDeps } from '@/lib/builder/server/service';
import { loadSiteDirectory, type SiteDirectory } from '@/lib/builder/server/sources';
import type { ControlState, RealtimeWidget, SourceRef } from '@/lib/builder/types';
import { LIVE_MAX_SITES, type PortfolioLive } from '@/lib/portfolio/live';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };
/** The realtime read has no dates; the engine still wants a control state. */
const CONTROLS: ControlState = { date: { range: { kind: 'preset', id: '28d' }, compare: { mode: 'none' } }, filters: {} };

/**
 * GET /api/portfolio/live?props=123,456: who is on the signed-in owner's sites now (GA4 Realtime, last 30 minutes),
 * per site and added up, for the portfolio home's "Live now" panel.
 *
 * `props` are GA4 property numbers, at most LIVE_MAX_SITES. Each is read through the dashboard builder's realtime
 * engine (lib/builder/server/realtime): the property must be in the caller's own Google inventory (a number that is
 * not theirs answers null), reads are cached 20 s per user and property, and the Google limiter applies. A site that
 * Google does not answer for comes back as null instead of failing the whole panel.
 */
export async function GET(req: NextRequest) {
    const userId = await sessionUserId();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (rateLimited(`pf-live:${userId}`, 40)) return NextResponse.json({ error: 'Too many requests. Slow down a little.' }, { status: 429 });

    const props = [...new Set((req.nextUrl.searchParams.get('props') ?? '').split(',').map((p) => p.replace(/\D/g, '')).filter(Boolean))].slice(0, LIVE_MAX_SITES);
    const empty: PortfolioLive = { sites: [], total: null, perMinute: [], fetchedAt: null };
    if (!props.length) return NextResponse.json(empty, { headers: NO_STORE });

    // One site directory for all the reads of this request.
    let directory: Promise<SiteDirectory> | null = null;
    const deps = {
        ...realtimeDeps(ownerDeps(userId, 'owner'), 'owner'),
        loadDirectory: (token: string) => (directory ??= loadSiteDirectory(userId, token)),
    };

    const answers = await Promise.all(props.map(async (property) => {
        // Pinned to the property number: the engine drops a pin that is not in the caller's own list.
        const source: SourceRef = { type: 'site', siteId: `ga4-${property}`, ga4: `properties/${property}` };
        const widget: RealtimeWidget = { id: `live-${property}`, type: 'realtime', source, config: { breakdown: 'none', top: 5, bars: true } };
        try {
            const r = await evaluateRealtime({ widget, defaultSource: source, controlDefs: [], controls: CONTROLS }, deps);
            if (r.status === 'ok') return { property, activeUsers: r.snapshot.activeUsers, perMinute: r.snapshot.perMinute, fetchedAt: r.snapshot.fetchedAt };
        } catch (err) {
            console.error('[portfolio] live read failed:', err instanceof Error ? err.message : err);
        }
        return { property, activeUsers: null, perMinute: [] as number[], fetchedAt: null as string | null };
    }));

    const answered = answers.filter((a) => a.activeUsers !== null);
    if (!answered.length) {
        return NextResponse.json({ ...empty, sites: answers.map((a) => ({ property: a.property, activeUsers: null })) } satisfies PortfolioLive, { headers: NO_STORE });
    }
    // Bars only when every site that answered has all its minutes; a partial sum would read as a dip.
    const withBars = answered.every((a) => a.perMinute.length === REALTIME_MINUTES);
    const perMinute = new Array<number>(withBars ? REALTIME_MINUTES : 0).fill(0);
    if (withBars) for (const a of answered) a.perMinute.forEach((v, i) => { perMinute[i] += v; });
    const body: PortfolioLive = {
        sites: answers.map((a) => ({ property: a.property, activeUsers: a.activeUsers })),
        total: answered.reduce((n, a) => n + (a.activeUsers ?? 0), 0),
        perMinute,
        fetchedAt: answered.map((a) => a.fetchedAt).filter((f): f is string => Boolean(f)).sort()[0] ?? null,
    };
    return NextResponse.json(body, { headers: NO_STORE });
}
