'use client';

import { useId, type ReactNode } from 'react';
import { Switch as S } from 'radix-ui';

import { cn, cnOver } from '@/lib/cn';

export interface SwitchProps {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label?: ReactNode;
    description?: ReactNode;
    size?: 'sm' | 'md';
    disabled?: boolean;
    id?: string;
    /** Needed when there is no visible label. */
    ariaLabel?: string;
    className?: string;
}

/** Toggle switch (DESIGN 3.21): changes apply immediately. */
export function Switch({ checked, onCheckedChange, label, description, size = 'md', disabled, id, ariaLabel, className }: SwitchProps) {
    const auto = useId();
    const sid = id ?? auto;
    const control = (
        <S.Root
            id={sid}
            checked={checked}
            onCheckedChange={onCheckedChange}
            disabled={disabled}
            aria-label={label ? undefined : ariaLabel}
            aria-describedby={description ? `${sid}-desc` : undefined}
            className={cn(
                'group relative inline-flex shrink-0 items-center rounded-full bg-border p-[3px] transition-colors duration-180 ease-standard',
                // Touch: a 44px hit area around the track (no layout change).
                'pointer-coarse:after:absolute pointer-coarse:after:-inset-3',
                // On: the brand's switch, an ink track with a lime knob (lime track, ink knob on the dark theme).
                'data-[state=checked]:bg-brand disabled:cursor-not-allowed disabled:opacity-50',
                size === 'md' ? 'h-6 w-[42px]' : 'h-5 w-9',
            )}
        >
            <S.Thumb
                className={cn(
                    'block rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-[transform,background-color] duration-180 ease-enter',
                    'data-[state=checked]:bg-[var(--tc-lime-300)] dark:data-[state=checked]:bg-[var(--tc-gray-900)]',
                    size === 'md' ? 'size-[18px] data-[state=checked]:translate-x-[18px]' : 'size-3.5 data-[state=checked]:translate-x-4',
                )}
            />
        </S.Root>
    );
    if (!label) return <span className={className}>{control}</span>;
    return (
        <div className={cnOver(['flex items-start gap-3'], className)}>
            <span className="pt-0.5">{control}</span>
            <span className="min-w-0">
                <label htmlFor={sid} className={cn('block text-body font-semibold text-fg', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}>
                    {label}
                </label>
                {description ? <span id={`${sid}-desc`} className="mt-0.5 block text-body-sm text-fg-muted">{description}</span> : null}
            </span>
        </div>
    );
}
