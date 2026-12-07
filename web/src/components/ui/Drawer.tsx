'use client';

import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';

import { cn, cnOver } from '@/lib/cn';
import { Button } from './Button';
import { useHideChatWidget } from './useHideChatWidget';
import { useReturnFocus } from './useReturnFocus';

export interface DrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: ReactNode;
    /** A short label over the title naming the kind of sheet: "Table view", "Search query". */
    eyebrow?: ReactNode;
    /** A line under the title. */
    subtitle?: ReactNode;
    children?: ReactNode;
    /** Sticky footer. */
    footer?: ReactNode;
    /** 480 (default) or 640. Full screen below 768px. */
    width?: 'default' | 'wide';
    /** right (default) for details; left for the mobile navigation drawer. */
    side?: 'right' | 'left';
    trigger?: ReactNode;
    /** Hide the header (e.g. the nav drawer renders its own). Title is still announced. */
    bare?: boolean;
    className?: string;
}

/** Side panel for row details, "View all" lists and the Ask panel (DESIGN 3.17). */
export function Drawer({ open, onOpenChange, title, eyebrow, subtitle, children, footer, width = 'default', side = 'right', trigger, bare, className }: DrawerProps) {
    useHideChatWidget(open);
    const returnFocus = useReturnFocus();
    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-60 bg-overlay backdrop-blur-[4px] animate-fade-in" />
                <Dialog.Content
                    {...returnFocus}
                    aria-describedby={undefined}
                    className={cnOver([
                        'tc-ui fixed inset-y-0 z-60 flex w-full flex-col overflow-hidden bg-surface-raised text-body text-fg shadow-modal outline-none',
                        // From md up the sheet floats 12px clear of the screen edge with all four corners round, like a card.
                        'md:inset-y-3 md:rounded-modal md:border md:border-border-subtle',
                        side === 'right' ? 'right-0 animate-drawer-in md:right-3' : 'left-0 animate-drawer-in-left md:left-3',
                        width === 'wide' ? 'md:max-w-[640px]' : 'md:max-w-[480px]',
                    ], className)}
                >
                    {bare ? (
                        <Dialog.Title className="sr-only">{title}</Dialog.Title>
                    ) : (
                        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border-subtle bg-surface-raised px-6 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
                            <div className="min-w-0">
                                {/* The small capital line names the kind of sheet, the title what it is about. */}
                                {eyebrow ? <p className="eyebrow mb-1.5 text-fg-muted">{eyebrow}</p> : null}
                                <Dialog.Title className="font-display text-[24px] leading-[1.12] font-bold tracking-[-0.04em] text-fg [overflow-wrap:anywhere]">{title}</Dialog.Title>
                                {subtitle ? <p className="mt-1.5 text-body-sm text-pretty text-fg-secondary">{subtitle}</p> : null}
                            </div>
                            <Dialog.Close asChild>
                                <Button variant="secondary" iconOnly icon={X} aria-label="Close" className="-mr-1 bg-surface-sunken shadow-none" />
                            </Dialog.Close>
                        </div>
                    )}
                    <div className={cn('min-h-0 flex-1 overflow-y-auto', bare ? '' : 'px-6 py-5')}>{children}</div>
                    {footer ? <div className="border-t border-border-subtle px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div> : null}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
