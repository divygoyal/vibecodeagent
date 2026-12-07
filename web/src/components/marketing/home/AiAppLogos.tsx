import type { ReactNode } from 'react';
import { Plug } from 'lucide-react';

import { cn } from '@/lib/cn';
import { ChatGptMark, ClaudeMark, CopilotMark, CursorMark, GeminiMark, WindsurfMark } from './BrandMarks';

/**
 * The AI apps the TrafficClaw connector works in, as a wall of marks. Only apps whose own documentation says they
 * connect to a remote MCP server over HTTP with an OAuth sign-in (checked 2026-12-08); the last tile says the rest.
 * Marks whose brand colour is black follow the text colour, so they read on both themes.
 */
const APPS: ReadonlyArray<{ name: string; note: string; mark: (size: number) => ReactNode }> = [
    { name: 'Claude', note: 'Web, desktop and mobile', mark: (s) => <ClaudeMark size={s} /> },
    { name: 'ChatGPT', note: 'Custom MCP server', mark: (s) => <ChatGptMark size={s} className="text-fg" /> },
    { name: 'Gemini CLI', note: 'Google', mark: (s) => <GeminiMark size={s} /> },
    { name: 'GitHub Copilot', note: 'In VS Code', mark: (s) => <CopilotMark size={s} className="text-fg" /> },
    { name: 'Cursor', note: 'AI code editor', mark: (s) => <CursorMark size={s} className="text-fg" /> },
    { name: 'Windsurf', note: 'AI code editor', mark: (s) => <WindsurfMark size={s} className="text-fg" /> },
    { name: 'Claude Code', note: 'In the terminal', mark: (s) => <ClaudeMark size={s} /> },
    { name: 'Any MCP app', note: 'Remote MCP with OAuth', mark: (s) => <Plug aria-hidden size={s - 2} strokeWidth={2} className="text-accent-text" /> },
];

/**
 * `card`: a compact logo grid in a card, each mark above its name (the home page's MCP section, above the Claude
 * window). `wall`: full width, four to a row, each mark beside its name and a note (the /ai page).
 */
export function AiAppLogos({ variant = 'card', title = 'Works in the AI you already use', className }: {
    variant?: 'card' | 'wall';
    title?: string;
    className?: string;
}) {
    const wall = variant === 'wall';
    return (
        <section aria-label="AI apps the connector works in" className={cn(!wall && 'rounded-[24px] border border-border-subtle bg-canvas p-4 md:p-5', className)}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="eyebrow text-fg-muted">Works with</p>
                {!wall ? <p className="text-body-sm font-bold text-fg">{title}</p> : null}
            </div>
            {/* A phone shows the wall like the card (four to a row, mark above name); wider screens give each app a note. */}
            <ul className={cn('mt-3 grid grid-cols-4 gap-2', wall && 'sm:grid-cols-2 sm:gap-2.5 lg:grid-cols-4')}>
                {APPS.map((app) => (
                    <li
                        key={app.name}
                        className={cn(
                            'flex min-w-0 flex-col items-center gap-2 rounded-[16px] border border-border-subtle bg-surface px-1.5 pt-3.5 pb-3 text-center shadow-xs',
                            wall && 'sm:flex-row sm:gap-3.5 sm:rounded-[20px] sm:p-4 sm:text-left',
                        )}
                    >
                        <span className={cn('flex size-7 shrink-0 items-center justify-center', wall && 'sm:size-12 sm:rounded-[14px] sm:bg-canvas')}>{app.mark(wall ? 24 : 22)}</span>
                        <span className="min-w-0">
                            <span className={cn('block text-[12px] leading-[15px] font-bold text-balance text-fg', wall && 'sm:truncate sm:text-[15.5px] sm:leading-5')}>{app.name}</span>
                            {wall ? <span className="block truncate text-body-sm text-fg-muted max-sm:hidden">{app.note}</span> : null}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
