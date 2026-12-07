'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import { Gauge, PanelLeft, PanelLeftOpen, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';
import { FEATURES } from '@/lib/features';
import { messageBalance } from '@/lib/plans';
import { useCredits } from '@/lib/useDashboardData';
import { Tooltip } from '@/components/ui/Tooltip';
import { BrandMark, Wordmark } from './BrandMark';
import { BOTTOM_ITEMS, GROW_ITEMS, MAIN_ITEMS, PORTFOLIO_ITEM, SITE_NAV, siteHref, type NavItem } from './nav';
import { useShell } from './ShellContext';
import { isPortfolioPath, SiteSwitcher } from './SiteSwitcher';
import { useCurrentSite } from './useCurrentSite';
import { UserMenu } from './UserMenu';
import { useDemoSession } from '@/components/demo/useDemoSession';


function isActive(pathname: string, item: NavItem): boolean {
    if (item.href === '/dashboard') return pathname === '/dashboard' || pathname === '/dashboard/portfolio';
    const prefixes = [item.href, ...(item.match ?? [])];
    return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

interface NavLinkProps {
    href?: string;
    label: string;
    icon: LucideIcon;
    active?: boolean;
    collapsed?: boolean;
    badge?: number;
    disabled?: boolean;
    onClick?: () => void;
}

function NavLink({ href, label, icon: Icon, active, collapsed, badge, disabled, onClick }: NavLinkProps) {
    const cls = cn(
        'group relative flex h-10 items-center gap-3 rounded-[13px] text-[14.5px] leading-5 font-semibold transition-colors duration-120 ease-standard pointer-coarse:h-11',
        collapsed ? 'mx-auto w-10 justify-center' : 'mx-3 px-3',
        // The current page is a filled ink pill (lime on dark), like a pressed key.
        active ? 'bg-brand text-brand-fg shadow-xs' : 'text-fg-secondary hover:bg-subtle hover:text-fg',
        disabled && 'pointer-events-none opacity-50',
    );
    const inner = (
        <>
            <Icon aria-hidden size={18} strokeWidth={1.75} className={cn('shrink-0', active ? 'text-brand-fg' : 'text-fg-muted group-hover:text-fg')} />
            {collapsed ? null : <span className="min-w-0 flex-1 truncate">{label}</span>}
            {badge && badge > 0 ? (
                collapsed
                    ? <span aria-hidden className="absolute top-1 right-1 size-2 rounded-full bg-down ring-2 ring-surface" />
                    : <span className="rounded-full bg-down px-1.5 text-meta font-medium text-white tabular-nums">{badge > 99 ? '99+' : badge}</span>
            ) : null}
        </>
    );
    const el = href && !disabled ? (
        <Link href={href} aria-current={active ? 'page' : undefined} onClick={onClick} className={cls} aria-label={collapsed ? label : undefined}>
            {inner}
        </Link>
    ) : (
        <button type="button" onClick={onClick} disabled={disabled} className={cn(cls, 'w-[calc(100%-1.5rem)] text-left', collapsed && 'w-10')} aria-label={collapsed ? label : undefined}>
            {inner}
        </button>
    );
    return collapsed ? <Tooltip content={badge ? `${label} (${badge})` : label} side="right">{el}</Tooltip> : el;
}

function GroupLabel({ children, detail, collapsed }: { children: string; detail?: string | null; collapsed?: boolean }) {
    if (collapsed) return <div aria-hidden className="mx-auto my-3 h-px w-6 bg-border-subtle" />;
    return (
        <p className="mt-6 mb-1.5 flex min-w-0 items-baseline gap-1.5 px-6 text-fg-muted">
            <span className="eyebrow shrink-0">{children}</span>
            {detail ? <span className="min-w-0 truncate text-caption" title={detail}>· {detail}</span> : null}
        </p>
    );
}

function AiMeter({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
    const { credits, plan } = useCredits();
    if (credits === null || credits === undefined) return null;
    // Round 5: the denominator is the plan's allowance (lib/plans, what the backend grants), not an old
    // table (Pro 300 vs 100). Messages above it are bonus, shown apart: "300 left · 100 + 200 bonus".
    const b = messageBalance(credits, plan);
    if (collapsed) {
        return <NavLink href="/dashboard/plan" label={`AI messages: ${b.total} left`} icon={Gauge} collapsed onClick={onNavigate} />;
    }
    return (
        // A small black card with a lime meter, the app's tile language (tile scope: styles/tokens.css).
        <Link href="/dashboard/plan" onClick={onNavigate} className="tc-on-ink mx-3 block rounded-[16px] bg-ink p-3.5 transition-transform duration-120 hover:-translate-y-px motion-reduce:hover:translate-y-0">
            <span className="flex items-center justify-between gap-2">
                <span className="eyebrow text-fg-muted">AI messages</span>
                <span className="text-meta font-bold text-[var(--tc-lime-300)]">Get more</span>
            </span>
            <span className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 text-body font-bold text-fg tabular-nums">
                {b.bonus > 0 ? `${b.total} left` : `${b.total} of ${b.allowance} left`}
                {b.bonus > 0 ? <span className="text-meta font-normal text-fg-muted">{b.fromPlan} + {b.bonus} bonus</span> : null}
            </span>
            <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
                <span className={cn('block h-full rounded-full', b.level === 'out' ? 'bg-down' : b.level === 'low' ? 'bg-warn' : 'bg-[var(--tc-lime-300)]')} style={{ width: `${b.pct}%` }} />
            </span>
        </Link>
    );
}

export interface SidebarProps {
    /** Icons only (64px rail). */
    collapsed?: boolean;
    /** Inside the mobile drawer: no collapse button, closes on navigation. */
    inDrawer?: boolean;
    onNavigate?: () => void;
    /** The site switcher keeps its own open state (copies that the `g s` shortcut must not open). */
    localSwitcher?: boolean;
}

/** App sidebar (DESIGN 3.1, 4.1). */
export function Sidebar({ collapsed = false, inDrawer = false, onNavigate, localSwitcher = false }: SidebarProps) {
    const pathname = usePathname() ?? '';
    const shell = useShell();
    const { setCollapsed } = shell;
    const local = inDrawer || localSwitcher;
    const [localOpen, setLocalOpen] = useState(false);
    const setSwitcherOpen = local ? setLocalOpen : shell.setSwitcherOpen;
    const { site, section, loading: sitesLoading } = useCurrentSite();
    const { data: unread } = useSWR<{ unread: number }>(
        '/api/support/unread-count',
        (url: string) => fetch(url, { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ unread: 0 })),
        { refreshInterval: 60_000, shouldRetryOnError: false },
    );
    const supportUnread = Math.max(0, Number(unread?.unread || 0));
    const onSitePage = pathname.startsWith('/dashboard/s/');
    // The switcher reads "All sites" only on Portfolio; there the Site links go to the last site, and say so.
    const lastSite = isPortfolioPath(pathname) && site ? site.label : null;
    // Public live demo: no AI meter or Plan (nothing to buy on the shared demo account).
    const { demo } = useDemoSession();
    const bottomItems = demo ? BOTTOM_ITEMS.filter((item) => item.href !== '/dashboard/plan') : BOTTOM_ITEMS;

    return (
        <nav aria-label="Main" className={cn('flex h-full min-h-0 flex-col', inDrawer && 'overflow-y-auto overscroll-contain')}>
            <div className={cn('group/logo flex h-14 shrink-0 items-center', collapsed ? 'justify-center px-0' : 'gap-2 px-5')}>
                <Link href="/dashboard" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5 rounded-md" aria-label="Portfolio">
                    <BrandMark size={28} />
                    {collapsed ? null : <Wordmark />}
                </Link>
                {!inDrawer && !collapsed ? (
                    <button
                        type="button"
                        onClick={() => setCollapsed(true)}
                        aria-label="Collapse sidebar"
                        className="ml-auto hidden size-7 items-center justify-center rounded-md text-fg-muted opacity-0 transition-opacity duration-120 group-hover/logo:opacity-100 hover:bg-subtle hover:text-fg focus-visible:opacity-100 lg:flex"
                    >
                        <PanelLeft aria-hidden size={16} />
                    </button>
                ) : null}
            </div>
            {!inDrawer && collapsed ? (
                <div className="mb-2 hidden justify-center lg:flex">
                    <Tooltip content="Expand sidebar" side="right">
                        <button type="button" onClick={() => setCollapsed(false)} aria-label="Expand sidebar" className="flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-subtle hover:text-fg">
                            <PanelLeftOpen aria-hidden size={16} />
                        </button>
                    </Tooltip>
                </div>
            ) : null}

            <div className={cn('shrink-0', collapsed ? 'px-3' : 'mx-3')}>
                <SiteSwitcher collapsed={collapsed} onNavigate={onNavigate} {...(local ? { open: localOpen, onOpenChange: setLocalOpen } : {})} />
            </div>

            {/* Desktop: only the nav list scrolls, the switcher and the account block stay pinned.
                The phone drawer scrolls as a whole (touch-size rows leave too little room otherwise). */}
            <div className={cn('mt-3 flex-1 pb-3', !inDrawer && 'min-h-0 overflow-y-auto overscroll-contain')}>
                <NavLink {...PORTFOLIO_ITEM} active={isActive(pathname, PORTFOLIO_ITEM)} collapsed={collapsed} onClick={onNavigate} />

                {/* Everywhere but Portfolio the switcher above names the current site, so the header does not repeat it. */}
                <GroupLabel collapsed={collapsed} detail={lastSite}>{lastSite ? 'Last site' : 'Site'}</GroupLabel>
                {SITE_NAV.map((item) => (
                    <NavLink
                        key={item.section || 'overview'}
                        href={site ? siteHref(site.host, item.section) : undefined}
                        label={item.label}
                        icon={item.icon}
                        active={onSitePage && section === item.section}
                        collapsed={collapsed}
                        onClick={site ? onNavigate : () => setSwitcherOpen(true)}
                    />
                ))}
                {/* Only once the sites are known: no "Pick a site" flash that then shifts the nav (critique #13). */}
                {!site && !collapsed && !sitesLoading ? (
                    <button type="button" onClick={() => setSwitcherOpen(true)} className="mx-3 mt-1 px-2 text-meta text-fg-muted underline-offset-4 hover:text-fg hover:underline">
                        Pick a site
                    </button>
                ) : null}

                <div className="mt-4" />
                {MAIN_ITEMS.map((item) => (
                    <NavLink key={item.href} {...item} active={isActive(pathname, item)} collapsed={collapsed} onClick={onNavigate} />
                ))}

                <GroupLabel collapsed={collapsed}>Grow</GroupLabel>
                {GROW_ITEMS.map((item) => (
                    <NavLink key={item.href} {...item} active={isActive(pathname, item)} collapsed={collapsed} onClick={onNavigate} />
                ))}
            </div>

            <div className="shrink-0 border-t border-border-subtle pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {demo || !FEATURES.ask ? null : <AiMeter collapsed={collapsed} onNavigate={onNavigate} />}
                <div className={cn('flex flex-col gap-0.5', !demo && FEATURES.ask && 'mt-2')}>
                    {bottomItems.map((item) => (
                        <NavLink
                            key={item.href}
                            {...item}
                            active={isActive(pathname, item)}
                            collapsed={collapsed}
                            badge={item.href === '/dashboard/support' ? supportUnread : undefined}
                            onClick={onNavigate}
                        />
                    ))}
                </div>
                <div className={cn('mt-2', collapsed ? '' : 'mx-1')}>
                    <UserMenu collapsed={collapsed} onNavigate={onNavigate} />
                </div>
            </div>
        </nav>
    );
}
