/**
 * Button looks, without React: safe to import from server components (Button.tsx is a client module, so calling
 * buttonClasses() through it from the server throws). Button.tsx re-exports all of this.
 *
 * The brand's two button shapes: the filled action is a rounded rectangle (ink, or lime on dark surfaces), the
 * second-rank action is a pill (white with a hairline, or bare). Both are bold.
 */
import { cn, yieldTo } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'subtle' | 'danger' | 'link' | 'google';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

const VARIANT: Record<ButtonVariant, string> = {
    primary: 'bg-brand text-brand-fg hover:bg-brand-hover',
    // Lime fill: the one loud action on a page (marketing calls to action, actions on ink surfaces).
    accent: 'bg-accent text-accent-fg hover:bg-accent-hover',
    secondary: 'bg-surface border border-border text-fg shadow-xs hover:border-border-strong hover:bg-surface-sunken',
    ghost: 'text-fg-secondary hover:bg-subtle hover:text-fg',
    subtle: 'bg-subtle text-fg hover:bg-subtle-strong',
    danger: 'bg-down text-white hover:brightness-[0.92]',
    // A text link: ink and bold on the thick lime underline (styles/tokens.css, link-brand).
    link: 'relative text-fg underline decoration-[var(--tc-accent-deep)] decoration-2 underline-offset-4 hover:decoration-[var(--tc-fg)] px-0! h-auto! rounded-none! shadow-none pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3',
    google: 'bg-white border border-[#dadce0] text-[#1f1f1f] shadow-xs hover:bg-[#f8f9fa]',
};

/** Second-rank actions are pills; filled ones keep the rounded rectangle of their size. */
const PILL: Partial<Record<ButtonVariant, true>> = { secondary: true, ghost: true, subtle: true };

const SIZE: Record<ButtonSize, string> = {
    sm: 'h-8 px-3.5 gap-1.5 text-[12.5px] leading-4 font-bold',
    md: 'h-9 px-4 gap-2 text-body-sm font-bold',
    lg: 'h-11 px-5 gap-2 text-[14.5px] leading-5 font-extrabold',
    xl: 'h-12 px-5 gap-2.5 text-[14.5px] leading-5 font-extrabold',
};

const RADIUS: Record<ButtonSize, string> = { sm: 'rounded-[10px]', md: 'rounded-[11px]', lg: 'rounded-[14px]', xl: 'rounded-[14px]' };

/** Icon buttons are rounded squares in every variant (a third of their size at the corner). */
const ICON_ONLY: Record<ButtonSize, string> = {
    sm: 'size-8 rounded-[10px] pointer-coarse:size-11',
    md: 'size-9 rounded-[12px] pointer-coarse:size-11',
    lg: 'size-11 rounded-[14px]',
    xl: 'size-12 rounded-[15px]',
};

export const BUTTON_ICON_SIZE: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18, xl: 18 };

export interface ButtonStyleOptions {
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** Square icon button (needs aria-label). */
    iconOnly?: boolean;
    className?: string;
}

/** Classes for anything that should look like a Button (e.g. a next/link). */
export function buttonClasses({ variant = 'secondary', size = 'md', iconOnly = false, className }: ButtonStyleOptions = {}): string {
    const base = cn(
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap',
        'transition-[background-color,border-color,color,box-shadow,filter,transform] duration-120 ease-standard',
        'active:translate-y-[0.5px] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
        // The filled actions lift a pixel under the pointer, as on the home page.
        (variant === 'primary' || variant === 'accent') && 'hover:-translate-y-px motion-reduce:hover:translate-y-0',
        variant !== 'link' && 'tap-area', // touch: 44px hit area (link has its own)
        VARIANT[variant],
        iconOnly
            ? cn(ICON_ONLY[size], variant === 'link' ? '' : 'p-0')
            : cn(SIZE[size], PILL[variant] ? 'rounded-full' : RADIUS[size]),
    );
    // The caller's height, padding, corner, colour or weight replaces the button's own (cn() does not merge).
    return cn(yieldTo(base, className), className);
}
