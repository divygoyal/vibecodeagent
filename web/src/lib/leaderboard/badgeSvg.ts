/**
 * SVG for the embeddable verified badge. Colours are the design tokens' raw values
 * (an <img> cannot read CSS variables). Everything shown follows the owner's
 * privacy settings because the data comes from the admin API's embed payload.
 */
import { compact, deltaText, metricText } from './format';
import type { EmbedPayload } from './types';

export type BadgeVariant = 'minimal' | 'rank' | 'stats' | 'live';
export type BadgeTheme = 'light' | 'dark';

/** `brand` is text (the verified line, the number); `tick` on `tickBg` is the verified disc; `tile` is the mark's tile. */
export type Palette = Record<'bg' | 'border' | 'fg' | 'muted' | 'brand' | 'tickBg' | 'tick' | 'tile' | 'up' | 'down' | 'spark' | 'live', string>;

export const PALETTE: Record<'light' | 'dark', Palette> = {
    light: { bg: '#ffffff', border: '#d8dbd3', fg: '#0f1012', muted: '#5c6168', brand: '#4a7300', tickBg: '#0f1012', tick: '#c8f169', tile: '#0f1012', up: '#4a7300', down: '#c92a2a', spark: '#0f1012', live: '#7ab317' },
    dark: { bg: '#131417', border: '#30343a', fg: '#f2f3ef', muted: '#8b9098', brand: '#c8f169', tickBg: '#c8f169', tick: '#0f1408', tile: '#262930', up: '#b6e65a', down: '#ff7b7b', spark: '#c8f169', live: '#c8f169' },
};

export const FONT = '-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif';

export function escapeXml(s: string): string {
    return s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c] || c));
}

function sparkPath(values: Array<number | null>, x: number, y: number, w: number, h: number): string {
    const pts = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
    if (pts.length < 2) return '';
    const lo = Math.min(...pts.map((p) => p.v));
    const hi = Math.max(...pts.map((p) => p.v));
    const span = hi - lo || 1;
    const last = values.length - 1 || 1;
    return pts
        .map((p, k) => `${k === 0 ? 'M' : 'L'}${(x + (p.i / last) * w).toFixed(1)} ${(y + h - ((p.v - lo) / span) * h).toFixed(1)}`)
        .join(' ');
}

function check(c: Palette, cx: number, cy: number): string {
    return `<circle cx="${cx}" cy="${cy}" r="12" fill="${c.tickBg}"/><path d="M${cx - 5} ${cy} l3.6 3.6 l6.4 -7" fill="none" stroke="${c.tick}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function badgeSvg(opts: {
    data: EmbedPayload | null;
    variant: BadgeVariant;
    theme: BadgeTheme;
    liveUsers?: number | null;
    brand?: string;
}): string {
    const c = PALETTE[opts.theme];
    const brand = escapeXml(opts.brand || 'TrafficClaw');
    const d = opts.data;
    const name = escapeXml((d?.name || 'Unknown site').slice(0, 34));

    if (!d) {
        return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="240" height="48" viewBox="0 0 240 48" role="img" aria-label="Not listed"><rect x=".5" y=".5" width="239" height="47" rx="10" fill="${c.bg}" stroke="${c.border}"/><text x="16" y="29" font-family="${FONT}" font-size="13" fill="${c.muted}">Not listed on ${brand}</text></svg>\n`;
    }

    const verified = d.verification.label;
    const visitors = metricText(d.visitors);
    const rangeLabel = d.range === '3m' ? '3 mo' : d.range;

    if (opts.variant === 'minimal' || opts.variant === 'rank') {
        const rank = opts.variant === 'rank' && d.rank_category && d.category ? `#${d.rank_category} in ${escapeXml(d.category)}` : null;
        const line1 = rank ? `${rank} on ${brand}` : `Verified on ${brand}`;
        const line2 = visitors ? `${escapeXml(visitors)} visitors / ${rangeLabel}` : escapeXml(verified);
        return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="48" viewBox="0 0 240 48" role="img" aria-label="${name}: ${escapeXml(line1)}">
  <rect x=".5" y=".5" width="239" height="47" rx="10" fill="${c.bg}" stroke="${c.border}"/>
  ${check(c, 26, 24)}
  <text x="48" y="21" font-family="${FONT}" font-size="13" font-weight="600" fill="${c.fg}">${line1}</text>
  <text x="48" y="37" font-family="${FONT}" font-size="11" fill="${c.muted}">${line2}</text>
</svg>
`;
    }

    // stats / live: 300 x 76 card with sparkline. Shows visitors, else search clicks, else
    // says the owner does not share numbers (never a dash that implies "zero").
    const w = 300;
    const h = 76;
    const primary = d.visitors ?? d.clicks;
    const primaryText = metricText(primary);
    const primaryLabel = d.visitors ? 'visitors' : 'search clicks';
    const primaryDelta = deltaText(primary?.delta_pct ?? null);
    const spark = d.spark ? sparkPath(d.spark.values, 176, 28, 108, 28) : '';
    const live = opts.variant === 'live' && d.live_enabled && opts.liveUsers !== null && opts.liveUsers !== undefined;
    const liveLine = live ? `<circle cx="22" cy="63" r="3.5" fill="${c.live}"/><text x="31" y="67" font-family="${FONT}" font-size="11" fill="${c.muted}">${compact(opts.liveUsers as number)} online now</text>` : '';
    const deltaColor = (primary?.delta_pct ?? 0) >= 0 ? c.up : c.down;
    const numY = live ? 56 : 62;
    const numSize = live ? 18 : 20;
    const body = primaryText
        ? `<text x="16" y="${numY}" font-family="${FONT}" font-size="${numSize}" font-weight="650" fill="${c.fg}">${escapeXml(primaryText)}</text>
  <text x="${16 + Math.min(primaryText.length, 9) * (live ? 10.5 : 11.5) + 6}" y="${numY}" font-family="${FONT}" font-size="10.5" fill="${c.muted}">${primaryLabel} / ${rangeLabel}</text>`
        : `<text x="16" y="${numY}" font-family="${FONT}" font-size="12" fill="${c.muted}">Numbers not shared by the owner</text>`;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name} on ${brand}: ${primaryText ? escapeXml(primaryText) + ' ' + primaryLabel : escapeXml(verified)}">
  <rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="12" fill="${c.bg}" stroke="${c.border}"/>
  ${check(c, 26, 24)}
  <text x="46" y="21" font-family="${FONT}" font-size="12" font-weight="600" fill="${c.fg}">${name}</text>
  <text x="46" y="35" font-family="${FONT}" font-size="10.5" fill="${c.brand}">${escapeXml(verified)}</text>
  ${body}
  ${primaryDelta ? `<text x="${w - 16}" y="20" text-anchor="end" font-family="${FONT}" font-size="11" font-weight="600" fill="${deltaColor}">${escapeXml(primaryDelta)}</text>` : ''}
  ${spark ? `<path d="${spark}" fill="none" stroke="${c.spark}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
  ${liveLine}
  <text x="${w - 16}" y="${h - 9}" text-anchor="end" font-family="${FONT}" font-size="9" fill="${c.muted}">${brand}</text>
</svg>
`;
}
