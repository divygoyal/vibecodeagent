/**
 * The home page's theme. Light by default, for everyone (Divy, 2026-12-08: "make the light theme by default"): the
 * page turns dark only when the visitor picked Dark in the header's theme menu, or picked System while their OS is
 * dark. The OS setting alone no longer makes it dark. The rest of the marketing site is always light (DESIGN 2.1).
 * The marketing layout's wrapper carries data-theme="light"; this flips it, and HomeThemeSync puts it back when the
 * visitor leaves the home page.
 *
 * Server-safe (no 'use client'): the page inlines HOME_THEME_SCRIPT so the first paint is already right.
 */
import { THEME_STORAGE_KEY } from '@/lib/themeScript';

export const HOME_THEME_SCRIPT = `(function(){try{var v=null;try{v=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}var m=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');var t=v==='dark'||(v==='system'&&m&&m.matches)?'dark':'light';var w=document.querySelector('.tc-root[data-theme]');if(w)w.setAttribute('data-theme',t);var d=document.documentElement;d.setAttribute('data-theme',t);d.style.colorScheme=t}catch(e){}})();`;

export type HomeTheme = 'light' | 'dark';

/** Same rule as the script, for the client component: dark only by the visitor's own choice. */
export function resolveHomeTheme(saved: string | null, prefersDark: boolean): HomeTheme {
    return saved === 'dark' || (saved === 'system' && prefersDark) ? 'dark' : 'light';
}
