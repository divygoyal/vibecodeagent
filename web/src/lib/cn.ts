/**
 * Join class names, skipping falsy values (a tiny clsx). No tailwind-merge:
 * when a caller passes `className`, put it LAST and avoid conflicting
 * utilities in the base classes you want callers to override. A component
 * whose base cannot avoid them (a button has a height) runs the base through
 * `yieldTo` below.
 */
export type ClassValue = string | number | null | undefined | false | ClassValue[] | Record<string, unknown>;

export function cn(...inputs: ClassValue[]): string {
    const out: string[] = [];
    const walk = (v: ClassValue) => {
        if (!v && v !== 0) return;
        if (typeof v === 'string' || typeof v === 'number') {
            out.push(String(v));
        } else if (Array.isArray(v)) {
            v.forEach(walk);
        } else if (typeof v === 'object') {
            for (const [k, on] of Object.entries(v)) if (on) out.push(k);
        }
    };
    inputs.forEach(walk);
    return out.join(' ');
}

// ─── yieldTo: a caller's className replaces the matching base classes ────────

/** The app's text sizes (styles/tokens.css) and Tailwind's own; every other `text-*` is a colour. */
const TEXT_SIZE = /^(?:xs|sm|base|lg|xl|\d+xl|caption|meta|body(?:-sm|-lg)?|lead|title(?:-sm)?|heading(?:-lg)?|display(?:-sm|-lg)?|stat(?:-sm|-md|-lg|-xl)?|\[[\d.]+(?:px|rem|em)\])$/;
const TEXT_OTHER = /^(?:left|center|right|justify|start|end|balance|pretty|wrap|nowrap|ellipsis|clip)$/;
const FONT_WEIGHT = /^(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])$/;
/** `bg-*` that is not a fill colour: images, gradients, size, position, clipping. */
const BG_OTHER = /^(?:none|cover|contain|auto|fixed|local|scroll|center|top|bottom|left|right|repeat.*|no-repeat|clip-.+|origin-.+|blend-.+|linear.*|radial.*|conic.*|gradient-.+|\[(?:url|image|linear|radial|conic|length|size|position).*)$/;
/** Whole-word display utilities (`flex` on a base of `inline-flex`). */
const DISPLAY = /^(?:block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|flow-root|list-item|table|hidden)$/;
const PAD: Record<string, string[]> = { p: ['pt', 'pr', 'pb', 'pl'], px: ['pl', 'pr'], py: ['pt', 'pb'], pt: ['pt'], pr: ['pr'], pb: ['pb'], pl: ['pl'] };
const MARGIN: Record<string, string[]> = { m: ['mt', 'mr', 'mb', 'ml'], mx: ['ml', 'mr'], my: ['mt', 'mb'], mt: ['mt'], mr: ['mr'], mb: ['mb'], ml: ['ml'] };
/** `min-w-0`, `max-h-[70vh]`: the limit is the group (the head before the first dash would only be "min"). */
const LIMIT = /^(min|max)-(w|h)-/;

/** `hover:md:bg-x!` → ['hover:md:', 'bg-x', important]. A colon inside [..] or (..) belongs to the value. */
function splitClass(cls: string): [prefix: string, utility: string, important: boolean] {
    let depth = 0;
    let cut = -1;
    for (let i = 0; i < cls.length; i++) {
        const ch = cls[i];
        if (ch === '[' || ch === '(') depth++;
        else if (ch === ']' || ch === ')') depth--;
        else if (ch === ':' && depth === 0) cut = i;
    }
    let utility = cls.slice(cut + 1);
    const important = utility.endsWith('!') || utility.startsWith('!');
    utility = utility.replace(/^!|!$/g, '').replace(/^-/, '');
    return [cls.slice(0, cut + 1), utility, important];
}

/** What one utility sets, in the few groups a component's base and a caller's className collide on. */
function groupsOf(utility: string): string[] {
    if (DISPLAY.test(utility)) return ['display'];
    const limit = LIMIT.exec(utility);
    if (limit) return [`${limit[1]}-${limit[2]}`];
    const dash = utility.indexOf('-');
    const head = dash < 0 ? utility : utility.slice(0, dash);
    const rest = dash < 0 ? '' : utility.slice(dash + 1);
    switch (head) {
        case 'h': return ['h'];
        case 'w': return ['w'];
        case 'size': return ['h', 'w'];
        case 'p': case 'px': case 'py': case 'pt': case 'pr': case 'pb': case 'pl': return PAD[head];
        case 'm': case 'mx': case 'my': case 'mt': case 'mr': case 'mb': case 'ml': return MARGIN[head];
        case 'gap': return rest.startsWith('x-') ? ['gap-x'] : rest.startsWith('y-') ? ['gap-y'] : ['gap-x', 'gap-y'];
        // Whole-box radius only: `rounded-t-lg`, `rounded-l-full` shape one side and stack on the base.
        case 'rounded': return /^(?:[trblse]{1,2})(?:-|$)/.test(rest) ? [] : ['rounded'];
        case 'font': return FONT_WEIGHT.test(rest) ? ['weight'] : [];
        case 'leading': return ['leading'];
        case 'tracking': return ['tracking'];
        case 'text': return TEXT_SIZE.test(rest) ? ['text-size'] : TEXT_OTHER.test(rest) ? [] : ['color'];
        case 'bg': return BG_OTHER.test(rest) ? [] : ['bg'];
        case 'shadow': return ['shadow'];
        case 'opacity': return ['opacity'];
        case 'whitespace': return ['whitespace'];
        case 'justify': return /^(?:items|self)-/.test(rest) ? [] : ['justify'];
        case 'items': return ['items'];
        case 'shrink': return ['shrink'];
        case 'select': return ['select'];
        case 'overflow': return rest.startsWith('x-') ? ['overflow-x'] : rest.startsWith('y-') ? ['overflow-y'] : ['overflow-x', 'overflow-y'];
        case 'z': return ['z'];
        default: return [];
    }
}

/**
 * A component's own classes, minus the ones the caller's `className` replaces.
 *
 * cn() only joins. When a caller passes `h-6` to a component whose base has `h-8`, both classes land on the element
 * and the order of the stylesheet picks one (the later rule, which is not the caller's by any promise). Kit
 * components that take a `className` and cannot keep such utilities out of their base run the base through this:
 *
 *     cn(yieldTo(base, className), className)
 *
 * (or `cnOver(base, className)`, the same thing in one call).
 *
 * The caller wins like for like only: same variant prefix (`md:`, `hover:`), same thing (display, height, width and
 * their limits, padding and margin sides, gap, alignment, wrapping, overflow, stacking, whole-box radius, weight,
 * line height, tracking, text size, text colour, fill, shadow, opacity). A base class goes only when the caller
 * covers everything it sets (`size-9` stays next to a caller's `h-6`, and Tailwind orders `h-*` after `size-*`).
 * A base class marked `!` always stays. Anything else is left alone.
 */
export function yieldTo(base: string, className: string | null | undefined | false): string {
    if (!className) return base;
    const taken = new Set<string>();
    for (const cls of className.split(/\s+/)) {
        if (!cls) continue;
        const [prefix, utility] = splitClass(cls);
        for (const g of groupsOf(utility)) taken.add(prefix + g);
    }
    if (taken.size === 0) return base;
    return base
        .split(/\s+/)
        .filter((cls) => {
            if (!cls) return false;
            const [prefix, utility, important] = splitClass(cls);
            if (important) return true;
            const groups = groupsOf(utility);
            return groups.length === 0 || !groups.every((g) => taken.has(prefix + g));
        })
        .join(' ');
}

/** A kit component's own classes with the caller's `className` on top of them: `cn(yieldTo(base, className), className)`. */
export function cnOver(base: ClassValue, className: string | null | undefined | false): string {
    return cn(yieldTo(cn(base), className), className);
}
