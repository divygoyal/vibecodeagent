'use client';

import { useCallback, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import useSWR, { mutate as globalMutate } from 'swr';

import { toast } from '@/components/ui';
import { useDateRange } from '@/components/shell/DateRangeControl';
import type { RangePreset } from '@/lib/dateRange';
import type { MyEntry } from '@/lib/leaderboard/types';
import { listingName, liveQuery, liveSites, type PortfolioLive, type SiteListing } from '@/lib/portfolio/live';
import type { PortfolioRange, PortfolioResponse, PortfolioSite, SitePatch } from '@/lib/portfolio/types';
import { parseFilter, parseSort, type FilterKey, type SortKey } from '@/lib/portfolio/view';
import { DIRECTORY_KEY, DIRECTORY_STORE_KEY, PAIRS_KEY } from '@/lib/sites/siteDirectory';
import { patchWorkspaceWithRetry } from '@/lib/workspaceClient';
import { PortfolioView } from './PortfolioView';

class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

/** Failures in a row before the page shows an error; before that it retries quietly and keeps showing what it has. */
const QUIET_FAILURES = 3;
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000];

/** 5xx, a dropped connection or a proxy page: likely gone in a moment. 4xx (not signed in, bad request) is not. */
function isTransient(err: unknown): boolean {
    return err instanceof HttpError ? err.status === 0 || err.status >= 500 : true;
}

async function fetcher(url: string): Promise<PortfolioResponse> {
    let res: Response;
    try {
        res = await fetch(url, { cache: 'no-store' });
    } catch {
        throw new HttpError(0, "We couldn't reach TrafficClaw. Check your connection; we'll keep trying.");
    }
    if (!res.ok) {
        // A proxy's 502 page is HTML, not our JSON: never show "HTTP 502" to a person.
        const body = await res.json().catch(() => ({}));
        const message = (body as { error?: string }).error
            || (res.status >= 500 ? 'TrafficClaw is busy for a moment. Try again shortly.' : `We couldn't load your portfolio (error ${res.status}).`);
        throw new HttpError(res.status, message);
    }
    return res.json();
}

/** The side panels' reads: a failure hides the panel, it never breaks the page. */
async function quietJson<T>(url: string): Promise<T> {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new HttpError(res.status, `Request failed (${res.status})`);
    return res.json() as Promise<T>;
}

interface ListingAnswer {
    error?: string;
    entry?: MyEntry | null;
    entryId?: number;
    verification?: { level?: string; message?: string };
}

async function sendListing(url: string, method: 'POST' | 'PATCH', body: Record<string, unknown>): Promise<{ res: Response; json: ListingAnswer }> {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as ListingAnswer;
    return { res, json };
}

const LEADERBOARD_KEY = '/api/leaderboard/me';
const LEADERBOARD_PAGE = '/dashboard/leaderboard';

const SITE_COOKIE = 'tc_site';

/** Make this site the "current" one for the per-site pages (site switcher + workspace). */
function selectSite(site: PortfolioSite) {
    try {
        document.cookie = `${SITE_COOKIE}=${encodeURIComponent(site.slug)}; path=/; max-age=31536000; samesite=lax`;
    } catch {
        /* ignore */
    }
    void patchWorkspaceWithRetry({
        ...(site.gsc ? { selected_site_url: site.gsc.siteUrl } : { clear_site: true }),
        ...(site.ga4 ? { selected_property_id: site.ga4.property } : { clear_property: true }),
        workspace_label: site.label,
    }, { maxAttempts: 2 });
}

/** Nearest portfolio range for any app range preset. */
function toPortfolioRange(preset: RangePreset, days: number): PortfolioRange {
    if (preset === '7d' || preset === '28d' || preset === '3m' || preset === '12m') return preset;
    if (days <= 10) return '7d';
    if (days <= 45) return '28d';
    if (days <= 200) return '3m';
    return '12m';
}

function sitePatchUrl(site: PortfolioSite) {
    return `/api/portfolio/assets/${encodeURIComponent(site.key)}`;
}

/** Signed-in portfolio at /dashboard: data, polling while syncing, URL state and mutations. */
export function PortfolioPage() {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    // The app-wide range (URL ?range=, saved to the workspace), mapped to what the portfolio offers.
    const dateRange = useDateRange();
    const range = toPortfolioRange(dateRange.value.preset, dateRange.resolved.days);
    const filter = parseFilter(params.get('show'));
    const sort = parseSort(params.get('sort'));
    const [syncBusy, setSyncBusy] = useState(false);

    const key = `/api/portfolio?range=${range}`;
    // Consecutive failed loads. A transient failure (a 502 while the first sync is writing, a restart) is retried
    // quietly and only shown after QUIET_FAILURES in a row; the first sync itself runs on the server.
    const [failures, setFailures] = useState(0);
    const { data, error, isLoading, isValidating, mutate } = useSWR<PortfolioResponse>(key, fetcher, {
        keepPreviousData: true,
        revalidateOnFocus: true,
        // Poll while a sync runs so cards fill in progressively.
        refreshInterval: (d) => (d?.syncing || d?.usersPending ? 2000 : 0),
        shouldRetryOnError: (err) => !(err instanceof HttpError && err.status === 401),
        onSuccess: () => setFailures(0),
        onError: () => setFailures((n) => n + 1),
        onErrorRetry: (_err, _key, _config, revalidate, { retryCount }) => {
            setTimeout(() => void revalidate({ retryCount }), RETRY_DELAYS_MS[Math.min(retryCount, RETRY_DELAYS_MS.length - 1)]);
        },
    });

    const setParam = useCallback((name: string, value: string, fallback: string) => {
        const next = new URLSearchParams(params.toString());
        if (value === fallback) next.delete(name);
        else next.set(name, value);
        const qs = next.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, [params, pathname, router]);

    const patchSite = useCallback(async (site: PortfolioSite, patch: SitePatch, optimistic?: (s: PortfolioSite) => PortfolioSite) => {
        if (optimistic) {
            await mutate((d) => (d ? { ...d, sites: d.sites.map((s) => (s.key === site.key ? optimistic(s) : s)) } : d), { revalidate: false });
        }
        const res = await fetch(sitePatchUrl(site), {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            toast.error((body as { error?: string }).error || 'Could not save the change', { duration: 8000 });
        }
        await mutate();
        // The app's site directory (switcher, setup, site pages) reads the stored pairing too.
        if (patch.ga4Property !== undefined || patch.gscSite !== undefined || patch.resetPairing) {
            void globalMutate(PAIRS_KEY);
            void globalMutate(DIRECTORY_KEY);
            void globalMutate(DIRECTORY_STORE_KEY);
        }
        return res.ok;
    }, [mutate]);

    const onToggleStar = useCallback((site: PortfolioSite) => {
        void patchSite(site, { starred: !site.starred }, (s) => ({ ...s, starred: !s.starred }));
    }, [patchSite]);

    const onToggleHidden = useCallback((site: PortfolioSite) => {
        const hide = !site.hidden;
        void patchSite(site, { hidden: hide }, (s) => ({ ...s, hidden: hide })).then((ok) => {
            if (ok && hide) {
                toast(`Hid ${site.label}`, {
                    description: 'It no longer counts in totals and alerts.',
                    duration: 8000,
                    action: { label: 'Undo', onClick: () => void patchSite(site, { hidden: false }, (s) => ({ ...s, hidden: false })) },
                });
            }
        });
    }, [patchSite]);

    const onSavePairing = useCallback(async (site: PortfolioSite, patch: SitePatch) => {
        const ok = await patchSite(site, patch);
        if (ok) toast.success('Pairing saved');
    }, [patchSite]);

    const onSyncNow = useCallback(async () => {
        setSyncBusy(true);
        try {
            const res = await fetch('/api/portfolio/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ force: true }),
            });
            if (res.status === 429) toast('Synced a moment ago', { description: 'Try again in a minute.' });
            else if (!res.ok) toast.error('Could not start a sync', { duration: 8000 });
            await mutate();
        } finally {
            setSyncBusy(false);
        }
    }, [mutate]);

    // The owner's leaderboard listings: each row's Private / Public switch and the "On the leaderboard" card.
    const ready = data?.state === 'ready';
    const listingsSwr = useSWR<{ entries: MyEntry[] }>(ready ? LEADERBOARD_KEY : null, quietJson, { revalidateOnFocus: false, shouldRetryOnError: false });
    const mutateListings = listingsSwr.mutate;
    // null while loading; undefined when they could not be read (then the page shows no switch rather than a wrong one).
    const listings = !ready ? undefined : listingsSwr.data ? listingsSwr.data.entries : listingsSwr.error ? undefined : null;

    // Who is on the sites now: the largest sites with Analytics, asked about once a minute while the tab is visible.
    const sites = data?.sites;
    const liveFor = useMemo(() => (ready && sites ? liveSites(sites) : []), [ready, sites]);
    const liveKey = liveFor.length ? `/api/portfolio/live?props=${liveQuery(liveFor)}` : null;
    const liveSwr = useSWR<PortfolioLive>(liveKey, quietJson, { refreshInterval: 60_000, keepPreviousData: true, shouldRetryOnError: false, dedupingInterval: 15_000 });

    /**
     * The switch. Public: a site without a listing gets one first (the server checks ownership in Search Console and
     * reads the first numbers), and is published only when that check passed; otherwise the draft stays private and
     * the Leaderboard page has the steps. Private: the listing is paused, nothing is deleted.
     */
    const onSetPublic = useCallback(async (site: PortfolioSite, listing: SiteListing, makePublic: boolean) => {
        const openBoard = { label: 'Open Leaderboard', onClick: () => router.push(LEADERBOARD_PAGE) };
        try {
            let entry = listing.entry;
            if (makePublic && !entry) {
                if (!site.ga4) return;
                const created = await sendListing(LEADERBOARD_KEY, 'POST', {
                    ga_property_id: site.ga4.property,
                    gsc_site_url: site.gsc?.siteUrl,
                    website_url: site.host ? `https://${site.host}` : undefined,
                    startup_name: listingName(site),
                });
                // 409: this property already has a listing (made in another tab); carry on with it.
                if (created.res.status === 409 && created.json.entryId) {
                    const fresh = await mutateListings();
                    entry = fresh?.entries.find((e) => e.id === created.json.entryId) ?? null;
                } else if (!created.res.ok || !created.json.entry) {
                    throw new Error(created.json.error || 'Could not start the listing.');
                } else {
                    entry = created.json.entry;
                    if (created.json.verification?.level !== 'owner') {
                        await mutateListings();
                        toast.message(`${site.label} is not public yet`, {
                            description: created.json.verification?.message || 'We could not confirm in Search Console that you own it. The Leaderboard page shows what to do.',
                            duration: 10000,
                            action: openBoard,
                        });
                        return;
                    }
                }
            }
            if (!entry) {
                await mutateListings();
                return;
            }
            const saved = await sendListing(`${LEADERBOARD_KEY}/${entry.id}`, 'PATCH', { is_paused: !makePublic });
            if (!saved.res.ok) throw new Error(saved.json.error || 'Could not save the change.');
            await mutateListings();
            if (makePublic) {
                const ranked = (saved.json.entry ?? entry).verification.ranked;
                toast.success(`${site.label} is public`, {
                    description: ranked ? 'It is on the leaderboard, with a dofollow link to your site.' : 'It goes live as soon as ownership is verified.',
                    duration: 8000,
                    action: { label: 'Edit listing', onClick: () => router.push(LEADERBOARD_PAGE) },
                });
            } else {
                toast(`${site.label} is private again`, { description: 'It is off the public leaderboard. Your listing is kept.', duration: 8000 });
            }
        } catch (err) {
            toast.error(err instanceof Error && err.message ? err.message : 'Could not change the listing.', { duration: 8000 });
            await mutateListings();
        }
    }, [mutateListings, router]);

    const quietRetrying = Boolean(error) && isTransient(error) && failures < QUIET_FAILURES;
    const errorText = error && !quietRetrying ? (error instanceof Error ? error.message : 'Something went wrong') : null;

    return (
        <PortfolioView
            data={data}
            loading={isLoading || (quietRetrying && !data)}
            refetching={Boolean(data && isValidating && data.range !== range)}
            error={errorText}
            range={range}
            onRangeChange={(r: PortfolioRange) => dateRange.setPreset(r)}
            filter={filter}
            onFilterChange={(f: FilterKey) => setParam('show', f, 'all')}
            sort={sort}
            onSortChange={(s: SortKey) => setParam('sort', s, 'clicks')}
            onOpenSite={selectSite}
            onToggleStar={onToggleStar}
            onToggleHidden={onToggleHidden}
            onSavePairing={onSavePairing}
            onSyncNow={onSyncNow}
            syncBusy={syncBusy}
            onConnectGoogle={() => void signIn('google', { callbackUrl: '/dashboard' }, { prompt: 'select_account consent' })}
            onRetry={() => void mutate()}
            exportHref={`/api/portfolio/export.csv?range=${range}`}
            listings={listings}
            onSetPublic={onSetPublic}
            live={liveSwr.data}
            liveLoading={liveSwr.isLoading}
            liveFor={liveFor}
        />
    );
}
