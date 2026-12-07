'use client';

import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { Card, CardHeader } from '@/components/ui/Card';

/** Revenue per session, null when there were no sessions. */
export function revenuePerSession(t: { revenue: number; sessions: number } | null | undefined): number | null {
    return t && t.sessions > 0 ? t.revenue / t.sessions : null;
}

/** A titled card for a breakdown or a list on the site pages. The overview's tiles and lead chart are overview/SiteLead. */
export function SectionCard({ title, description, actions, children, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <Card as="section" className={cn('flex min-w-0 flex-col', className)}>
            <CardHeader title={title} description={description} actions={actions} />
            {children}
        </Card>
    );
}
