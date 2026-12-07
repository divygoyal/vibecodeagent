import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn, cnOver } from '@/lib/cn';

export interface EmptyStateProps {
    icon?: LucideIcon;
    title: ReactNode;
    /** Say what happened and what to do. */
    description?: ReactNode;
    /** Primary button + secondary link. */
    actions?: ReactNode;
    /** page: centered py-16 · card: py-10 · inline: py-6 inside charts and tables. */
    variant?: 'page' | 'card' | 'inline';
    className?: string;
    children?: ReactNode;
}

const PAD = { page: 'py-16', card: 'py-10', inline: 'py-6' };

export function EmptyState({ icon: Icon, title, description, actions, variant = 'card', className, children }: EmptyStateProps) {
    return (
        <div className={cnOver(['flex flex-col items-center px-4 text-center', PAD[variant]], className)}>
            {Icon ? (
                // The brand's mark for "nothing here": a black disc with the lime icon.
                <span className={cn('mb-3.5 flex items-center justify-center rounded-full bg-ink text-[var(--tc-lime-300)]', variant === 'inline' ? 'size-9' : 'size-11')}>
                    <Icon aria-hidden size={variant === 'inline' ? 17 : 20} strokeWidth={1.9} />
                </span>
            ) : null}
            <p className={cn('text-balance text-fg', variant === 'page' ? 'text-heading' : variant === 'card' ? 'text-title' : 'text-title-sm')}>{title}</p>
            {description ? <p className="mt-1.5 max-w-[400px] text-body text-pretty text-fg-muted">{description}</p> : null}
            {actions ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
            {children}
        </div>
    );
}
