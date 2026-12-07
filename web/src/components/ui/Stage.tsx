'use client';

import { createContext, useContext, type HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';
import './stage.css';

const StageContext = createContext(false);

/** True inside a <Stage>: chart headers and findings switch to their on-ink form. */
export function useOnStage(): boolean {
    return useContext(StageContext);
}

export interface StageProps extends HTMLAttributes<HTMLElement> {
    as?: 'div' | 'section' | 'article';
    /**
     * The chart inside draws one series: it is the lime line with a glow, whatever the metric. Leave off for charts
     * with several series, which keep their metric colours.
     */
    mono?: boolean;
}

/**
 * The ink stage: the black slab a page opens on (its lead numbers and main chart), as on the home page. A dark-theme
 * island, so components inside need no second set of classes; see stage.css.
 */
export function Stage({ as = 'section', mono, className, ...rest }: StageProps) {
    const As = as as 'section';
    return (
        <StageContext.Provider value>
            <As data-theme="dark" data-mono={mono ? '' : undefined} className={cn('tc-stage', className)} {...rest} />
        </StageContext.Provider>
    );
}
