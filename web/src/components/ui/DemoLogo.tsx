import type { ReactNode } from 'react';

/**
 * A logo for a demo site.
 *
 * The demo's sites live on reserved `.example` hosts, so they have no favicon to fetch, and a row of grey letter
 * tiles made the demo look unfinished. Each sample site gets a small mark instead: a coloured tile with a plain
 * white glyph, drawn here (no request, the same on the server and in the browser). Known sample hosts have a mark
 * chosen for what the site is; any other reserved host gets one picked from its name, always the same one.
 *
 * Never used for a real site: real hosts show their own icon (ui/Favicon).
 */

type Glyph = 'bars' | 'cross' | 'search' | 'donut' | 'grid' | 'diamond' | 'split' | 'frame' | 'lines' | 'leaf' | 'bolt' | 'ring' | 'prompt' | 'pixel' | 'wave' | 'peak';

interface Spec {
    glyph: Glyph;
    /** Tile colour. */
    bg: string;
    /** Glyph colour (white unless the tile is light). */
    fg?: string;
}

/** The sample sites of the demo (lib/demo/catalog.ts) and of the home page's window. */
const KNOWN: Record<string, Spec> = {
    'acmeanalytics.example': { glyph: 'bars', bg: '#4f46e5' },
    'docs.acmeanalytics.example': { glyph: 'lines', bg: '#e0e7ff', fg: '#4338ca' },
    'healthinsights.example': { glyph: 'cross', bg: '#e5484d' },
    'searchmetrics.example': { glyph: 'search', bg: '#0e7c66' },
    'datavizpro.example': { glyph: 'donut', bg: '#f59e0b' },
    'puzzlehub.example': { glyph: 'grid', bg: '#7c3aed' },
    'designstudio.example': { glyph: 'diamond', bg: '#ec4899' },
    'splitexpenses.example': { glyph: 'split', bg: '#0ea5e9' },
    'creativeprints.example': { glyph: 'frame', bg: '#f97316' },
    'recipenest.example': { glyph: 'leaf', bg: '#16a34a' },
    'pixelforge.example': { glyph: 'pixel', bg: '#a21caf' },
    'bytebrief.example': { glyph: 'bolt', bg: '#fde047', fg: '#1c1917' },
    'shipfast.example': { glyph: 'bolt', bg: '#2563eb' },
    'learnloop.example': { glyph: 'ring', bg: '#0891b2' },
    'promptly.example': { glyph: 'prompt', bg: '#18181b' },
    'greengrocer.example': { glyph: 'leaf', bg: '#65a30d' },
    'quietlabs.example': { glyph: 'wave', bg: '#475569' },
};

const GLYPHS: Glyph[] = ['bars', 'ring', 'diamond', 'peak', 'wave', 'grid', 'bolt', 'leaf', 'split', 'lines', 'donut', 'prompt'];
const TILES = ['#4f46e5', '#0e7c66', '#e5484d', '#f59e0b', '#7c3aed', '#0ea5e9', '#ec4899', '#16a34a', '#f97316', '#0891b2', '#475569', '#a21caf'];

/** Reserved names (RFC 2606 / 6761): the demo generator and the dev seed use them, a real listing never does. */
const RESERVED = /\.(example|test|invalid|localhost|local)$/i;

function clean(host: string): string {
    let h = host.trim().toLowerCase();
    if (h.startsWith('sc-domain:')) h = h.slice(10);
    h = h.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split('/')[0].replace(/:\d+$/, '');
    return h.startsWith('www.') ? h.slice(4) : h;
}

/** True for a host the demo owns (so it gets a drawn logo instead of a favicon request). */
export function isDemoHost(host: string): boolean {
    return RESERVED.test(clean(host));
}

function specFor(host: string): Spec {
    const h = clean(host);
    const known = KNOWN[h];
    if (known) return known;
    let n = 0;
    for (let i = 0; i < h.length; i += 1) n = (n * 31 + h.charCodeAt(i)) >>> 0;
    return { glyph: GLYPHS[n % GLYPHS.length], bg: TILES[(n >>> 4) % TILES.length] };
}

/** The glyphs, drawn in a 32 by 32 box in `currentColor`. */
function glyph(kind: Glyph): ReactNode {
    const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
    switch (kind) {
        case 'bars':
            return <><rect x="7.5" y="17" width="4.5" height="8" rx="1.4" /><rect x="13.75" y="12" width="4.5" height="13" rx="1.4" /><rect x="20" y="7" width="4.5" height="18" rx="1.4" /></>;
        case 'cross':
            return <><rect x="13.25" y="7" width="5.5" height="18" rx="1.8" /><rect x="7" y="13.25" width="18" height="5.5" rx="1.8" /></>;
        case 'search':
            return <><circle cx="14.2" cy="14.2" r="5.8" {...stroke} /><path d="M18.9 18.9 24.6 24.6" {...stroke} /></>;
        case 'donut':
            return <><path d="M16 8.5a7.5 7.5 0 1 1-7.1 5.1" {...stroke} strokeWidth={3.6} /><path d="M9.6 12.1A7.5 7.5 0 0 1 14 8.8" {...stroke} strokeWidth={3.6} opacity="0.55" /></>;
        case 'grid':
            return <><rect x="7.5" y="7.5" width="7.4" height="7.4" rx="2" /><rect x="17.1" y="7.5" width="7.4" height="7.4" rx="2" opacity="0.6" /><rect x="7.5" y="17.1" width="7.4" height="7.4" rx="2" opacity="0.6" /><rect x="17.1" y="17.1" width="7.4" height="7.4" rx="2" /></>;
        case 'diamond':
            return <path d="M16 6.5 25.5 16 16 25.5 6.5 16Z" {...stroke} />;
        case 'split':
            return <><path d="M15 7.2a8.9 8.9 0 0 0 0 17.6Z" /><path d="M17 7.2a8.9 8.9 0 0 1 0 17.6Z" opacity="0.6" /></>;
        case 'frame':
            return <><rect x="7" y="8" width="18" height="16" rx="3" {...stroke} strokeWidth={2.6} /><path d="m10.5 20.5 4-5 2.6 3 2.4-3.4 2.4 5.4" {...stroke} strokeWidth={2.2} /></>;
        case 'lines':
            return <path d="M9 11h14M9 16h14M9 21h8.5" {...stroke} />;
        case 'leaf':
            return <path d="M8.5 23.5c0-9.6 5.6-15 15-15 0 9.6-5.6 15-15 15Zm2.4-2.4 7.4-7.4" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" fillRule="evenodd" />;
        case 'bolt':
            return <path d="M18.4 5 8.8 18h5.7l-1.7 9 9.7-13.4h-5.9Z" />;
        case 'ring':
            return <path d="M22.9 11.2A8 8 0 1 0 24 16" {...stroke} strokeWidth={3.2} />;
        case 'prompt':
            return <path d="m9 11 6 5-6 5M17.5 22H23" {...stroke} />;
        case 'pixel':
            return <><rect x="8" y="8" width="5" height="5" /><rect x="19" y="8" width="5" height="5" /><rect x="13" y="13" width="6" height="6" /><rect x="8" y="19" width="5" height="5" /><rect x="19" y="19" width="5" height="5" /></>;
        case 'wave':
            return <path d="M6.5 13.5c3.2-4 6.3-4 9.5 0s6.3 4 9.5 0M6.5 20.5c3.2-4 6.3-4 9.5 0s6.3 4 9.5 0" {...stroke} strokeWidth={2.6} />;
        case 'peak':
            return <path d="M5.5 24 13 10.5l4.4 7.4 2.6-3.9L26.5 24Z" />;
    }
}

/** The drawn logo of a demo site, as a square of `size` pixels. Decorative: the site's name is always next to it. */
export function DemoLogo({ host, size = 20, className, radius }: { host: string; size?: number; className?: string; radius?: number }) {
    const spec = specFor(host);
    // The corner follows the tile's size, like the app's favicon tiles (a little under a third).
    const r = radius ?? (size >= 48 ? 9 : 8.5);
    return (
        <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className={className} style={{ flex: 'none', display: 'block' }}>
            <rect width="32" height="32" rx={r} fill={spec.bg} />
            <g fill="currentColor" color={spec.fg ?? '#ffffff'}>{glyph(spec.glyph)}</g>
        </svg>
    );
}
