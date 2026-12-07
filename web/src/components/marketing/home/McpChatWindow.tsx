'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Plus } from 'lucide-react';

import { BrandMark } from '@/components/shell/BrandMark';
import { ClaudeMark } from './BrandMarks';
import { DEMO_ANSWERS, type DemoAnswer, type DemoAnswerKey } from './heroDemoData';
import './mcp-chat.css';

/**
 * Where a conversation is: `wait` is the empty chat, then the assistant thinks, calls the connector's tool,
 * writes the answer out, and is done.
 */
type Phase = 'wait' | 'think' | 'tool' | 'stream' | 'done';

const ORDER: readonly DemoAnswerKey[] = ['lost', 'chatgpt', 'week', 'live'];
const ALL = Number.MAX_SAFE_INTEGER;
const answerLength = (a: DemoAnswer) => a.text.reduce((n, part) => n + part.t.length, 0);
const answerText = (a: DemoAnswer) => a.text.map((part) => part.t).join('');

/** The answer's sentence up to `chars` characters, with its bold parts kept. */
function Streamed({ answer, chars }: { answer: DemoAnswer; chars: number }) {
    let left = chars;
    const out: React.ReactNode[] = [];
    for (const part of answer.text) {
        if (left <= 0) break;
        const t = part.t.slice(0, left);
        left -= part.t.length;
        out.push(part.strong ? <b key={part.t}>{t}</b> : t);
    }
    return <>{out}</>;
}

/**
 * A conversation in Claude with the TrafficClaw connector on: pick a question and watch the assistant call the
 * connector's tool and write the answer. The tool names are the connector's real ones; the numbers are the same
 * sample numbers as the window at the top of the page, and the window says so.
 *
 * The server renders the finished first conversation, so the section reads complete without JavaScript. In the
 * browser, when the window starts below the fold, it waits as an empty chat and plays that first question once it
 * scrolls into view. No motion when the visitor asked for less.
 */
export function McpChatWindow() {
    const [key, setKey] = useState<DemoAnswerKey>('lost');
    const [phase, setPhase] = useState<Phase>('done');
    const [chars, setChars] = useState(ALL);
    const [spoken, setSpoken] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const timers = useRef<number[]>([]);
    const started = useRef(false);

    const stop = useCallback(() => {
        for (const id of timers.current) {
            window.clearTimeout(id);
            window.clearInterval(id);
        }
        timers.current = [];
    }, []);

    const ask = useCallback((next: DemoAnswerKey) => {
        stop();
        started.current = true;
        setKey(next);
        setSpoken(true);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setChars(ALL);
            setPhase('done');
            return;
        }
        const total = answerLength(DEMO_ANSWERS[next]);
        setChars(0);
        setPhase('think');
        timers.current.push(window.setTimeout(() => setPhase('tool'), 620));
        timers.current.push(window.setTimeout(() => {
            setPhase('stream');
            let n = 0;
            const id = window.setInterval(() => {
                n += 3;
                if (n >= total) {
                    window.clearInterval(id);
                    setChars(ALL);
                    setPhase('done');
                } else {
                    setChars(n);
                }
            }, 22);
            timers.current.push(id);
        }, 1560));
    }, [stop]);

    useEffect(() => {
        const el = root.current;
        if (!el || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return stop;
        let first = true;
        const io = new IntersectionObserver(([entry]) => {
            if (!entry) return;
            if (first) {
                // The first report says where the window is at load: on screen, keep the finished conversation.
                first = false;
                if (entry.intersectionRatio > 0) io.disconnect();
                else if (!started.current) setPhase('wait');
                return;
            }
            if (entry.intersectionRatio >= 0.35 && !started.current) {
                io.disconnect();
                timers.current.push(window.setTimeout(() => { if (!started.current) ask('lost'); }, 380));
            }
        }, { threshold: [0, 0.35] });
        io.observe(el);
        return () => {
            io.disconnect();
            stop();
        };
    }, [ask, stop]);

    const answer = DEMO_ANSWERS[key];
    const waiting = phase === 'wait';
    const starters = (
        <>
            {ORDER.map((k) => (
                <button key={k} type="button" aria-pressed={!waiting && key === k} onClick={() => ask(k)}>{DEMO_ANSWERS[k].question}</button>
            ))}
        </>
    );

    return (
        <div className="mc" ref={root}>
            <div className="mc-screen" data-waiting={waiting || undefined}>
                <aside className="mc-side">
                    <div className="mc-brand"><ClaudeMark size={20} /><span>Claude</span></div>
                    <div className="mc-label">Connectors</div>
                    <div className="mc-conn">
                        <BrandMark size={24} />
                        <span><b>TrafficClaw</b><small>13 tools · read-only</small></span>
                        <i aria-hidden className="mc-toggle" />
                    </div>
                    <div className="mc-label" aria-hidden>Try asking</div>
                    <div className="mc-recents" role="group" aria-label="Try asking">{starters}</div>
                    <div className="mc-user" aria-hidden><i>Y</i><span>You</span></div>
                </aside>

                <div className="mc-main">
                    <div className="mc-top">
                        <span>{waiting ? 'New chat' : answer.question}</span>
                        <span className="mc-tag">Sample data</span>
                    </div>

                    <div className="mc-thread">
                        {waiting ? (
                            <div className="mc-hello">
                                <ClaudeMark size={30} />
                                <p>What do you want to know about your traffic?</p>
                                <div className="mc-starters" role="group" aria-label="Example questions">{starters}</div>
                            </div>
                        ) : (
                            <>
                                <p className="mc-q" key={`q-${key}`}>{answer.question}</p>
                                <div className="mc-turn" aria-hidden={phase !== 'done'}>
                                    {phase === 'think' ? (
                                        <p className="mc-think"><ClaudeMark size={18} /><span>Thinking</span></p>
                                    ) : (
                                        <div className="mc-tool" key={`t-${key}`}>
                                            {phase === 'tool' ? <i aria-hidden className="mc-spin" /> : <i aria-hidden className="mc-done"><Check strokeWidth={3.2} /></i>}
                                            <p>
                                                <span>{phase === 'tool' ? 'Calling TrafficClaw' : 'Used TrafficClaw'}</span>
                                                <code>{answer.tool}</code>
                                            </p>
                                            <small>{phase === 'tool' ? 'Reading your numbers from Google' : answer.source}</small>
                                        </div>
                                    )}
                                    {phase === 'stream' || phase === 'done' ? (
                                        <p className="mc-a">
                                            <Streamed answer={answer} chars={chars} />
                                            {phase === 'stream' ? <i aria-hidden className="mc-caret" /> : null}
                                        </p>
                                    ) : null}
                                    {phase === 'done' ? (
                                        <ul className="mc-rows" key={`r-${key}`}>
                                            {answer.rows.map((row, i) => (
                                                <li key={row.label} style={{ '--i': i } as React.CSSProperties}>
                                                    <span>{row.label}</span>
                                                    <b>{row.value}</b>
                                                    <em className={row.delta ? (row.down ? 'mc-down' : 'mc-up') : undefined}>
                                                        {row.delta ? <><span aria-hidden>{row.down ? '▼' : '▲'}</span> {row.delta}<span className="mc-sr">{row.down ? ' down' : ' up'}</span></> : null}
                                                    </em>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                </div>
                            </>
                        )}
                    </div>

                    {/* The sidebar's questions again, for a narrow window that has no sidebar. */}
                    <div className="mc-starters mc-starters-row" role="group" aria-label="Example questions">{starters}</div>

                    <div className="mc-compose" aria-hidden>
                        <div className="mc-ph">Reply to Claude</div>
                        <div className="mc-tools">
                            <span className="mc-plus"><Plus strokeWidth={2} /></span>
                            <span className="mc-chip"><BrandMark size={15} />TrafficClaw</span>
                            <span className="mc-send"><ArrowUp strokeWidth={2.4} /></span>
                        </div>
                    </div>
                </div>
            </div>
            {/* One announcement per answer, once it is whole (the letters arriving one by one are not read out). */}
            <p className="mc-sr" role="status">{spoken && phase === 'done' ? answerText(answer) : ''}</p>
        </div>
    );
}
