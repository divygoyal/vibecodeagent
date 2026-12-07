'use client';

import { useState } from 'react';

import { cn } from '@/lib/cn';

type Mode = 'exact' | 'range' | 'hidden';

/** The three ways an owner can show a number on the leaderboard, on one example figure. */
const MODES: ReadonlyArray<{ id: Mode; label: string; value: string; hint: string }> = [
    { id: 'exact', label: 'Exact', value: '12,480', hint: 'People see the real number.' },
    { id: 'range', label: 'A range', value: '10K–50K', hint: 'People see only the band it falls in.' },
    { id: 'hidden', label: 'Hidden', value: 'Hidden', hint: 'The number is not shown at all.' },
];

/**
 * "You choose what shows": the leaderboard's three privacy modes on an example number. Nothing is saved; it only
 * shows how each choice reads on the public page.
 */
export function PrivacyToy() {
    const [mode, setMode] = useState<Mode>('range');
    const current = MODES.find((m) => m.id === mode) ?? MODES[0];
    return (
        <div>
            <div className="rounded-[20px] border border-border-subtle bg-canvas px-5 py-4">
                <p className="eyebrow flex items-center justify-between gap-2 text-fg-muted">
                    Visitors · 28 days
                    <span className="rounded-full border border-border px-2 py-0.5 text-[9.5px] tracking-[0.08em]">Example</span>
                </p>
                <p className={cn('mt-2 text-[2.125rem] leading-none font-extrabold tracking-[-0.045em] tabular-nums', mode === 'hidden' ? 'text-fg-muted' : 'text-fg')}>{current.value}</p>
                <p className="mt-2 text-body-sm text-fg-secondary" role="status">{current.hint}</p>
            </div>
            <div role="group" aria-label="What people see" className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-subtle p-1">
                {MODES.map((m) => (
                    <button
                        key={m.id}
                        type="button"
                        aria-pressed={mode === m.id}
                        onClick={() => setMode(m.id)}
                        className={cn(
                            'h-9 rounded-full text-body-sm font-bold whitespace-nowrap transition-colors duration-120',
                            mode === m.id ? 'bg-brand text-brand-fg' : 'text-fg-secondary hover:text-fg',
                        )}
                    >
                        {m.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
