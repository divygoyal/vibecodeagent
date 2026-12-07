// yieldTo: a kit component's base classes give way to the caller's className, like for like. cn() only joins, so
// without it `h-8` (base) and `h-6` (caller) both land on the element and the stylesheet's order picks one.
import './_register-alias.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const { cn, cnOver, yieldTo } = await import('../src/lib/cn.ts');

const BUTTON_SM = 'inline-flex items-center h-8 px-3.5 gap-1.5 text-[12.5px] leading-4 font-bold rounded-full text-fg-secondary hover:bg-subtle hover:text-fg';

test('no className, or one that sets nothing the base sets: the base is untouched', () => {
    assert.equal(yieldTo(BUTTON_SM, undefined), BUTTON_SM);
    assert.equal(yieldTo(BUTTON_SM, ''), BUTTON_SM);
    assert.equal(yieldTo(BUTTON_SM, 'mt-2 w-full justify-start'), BUTTON_SM);
});

test('the caller wins size, padding, radius, weight and text size', () => {
    const out = yieldTo(BUTTON_SM, 'h-6 px-2 rounded-[10px] font-medium text-meta');
    assert.equal(out, 'inline-flex items-center gap-1.5 leading-4 text-fg-secondary hover:bg-subtle hover:text-fg');
});

test('a text colour replaces the text colour, not the text size (and the other way round)', () => {
    assert.ok(!yieldTo(BUTTON_SM, 'text-down').split(' ').includes('text-fg-secondary'));
    assert.ok(yieldTo(BUTTON_SM, 'text-down').split(' ').includes('text-[12.5px]'));
    assert.ok(yieldTo(BUTTON_SM, 'text-[11px]').split(' ').includes('text-fg-secondary'));
    assert.ok(!yieldTo(BUTTON_SM, 'text-[11px]').split(' ').includes('text-[12.5px]'));
    // Alignment and wrapping are neither.
    assert.equal(yieldTo(BUTTON_SM, 'text-left text-balance'), BUTTON_SM);
});

test('only the same variant collides', () => {
    // A plain colour leaves the hover colour; a hover colour leaves the plain one.
    assert.ok(yieldTo(BUTTON_SM, 'text-down').split(' ').includes('hover:text-fg'));
    assert.ok(!yieldTo(BUTTON_SM, 'hover:text-down').split(' ').includes('hover:text-fg'));
    assert.ok(yieldTo(BUTTON_SM, 'hover:text-down').split(' ').includes('text-fg-secondary'));
    assert.equal(yieldTo('size-8 rounded-[10px] pointer-coarse:size-11', 'pointer-coarse:size-9'), 'size-8 rounded-[10px]');
    assert.equal(yieldTo('size-8 pointer-coarse:size-11', 'md:size-7'), 'size-8 pointer-coarse:size-11');
});

test('a base class goes only when the caller covers all it sets', () => {
    // size-9 sets width and height: a caller height alone leaves it (Tailwind orders h-* after size-*).
    assert.equal(yieldTo('size-9 rounded-[12px]', 'h-6'), 'size-9 rounded-[12px]');
    assert.equal(yieldTo('size-9 rounded-[12px]', 'size-7'), 'rounded-[12px]');
    assert.equal(yieldTo('h-9 w-9', 'size-7'), '');
    assert.equal(yieldTo('p-4', 'px-2'), 'p-4');
    assert.equal(yieldTo('px-4 py-2', 'p-0'), '');
    assert.equal(yieldTo('gap-2', 'gap-x-1'), 'gap-2');
    assert.equal(yieldTo('gap-x-2 gap-y-1', 'gap-0'), '');
});

test('one-sided radius stacks on the base; a whole radius replaces it', () => {
    assert.equal(yieldTo('rounded-md', 'rounded-l-full'), 'rounded-md');
    assert.equal(yieldTo('rounded-md', 'rounded-t-lg rounded-br-none'), 'rounded-md');
    for (const r of ['rounded', 'rounded-full', 'rounded-lg', 'rounded-sm', 'rounded-card', 'rounded-[22px]', 'rounded-none']) {
        assert.equal(yieldTo('rounded-md block', r), 'block', r);
    }
});

test('fills and shadows: colours replace, images and gradients stack', () => {
    const base = 'bg-surface border border-border shadow-xs hover:bg-surface-sunken';
    assert.equal(yieldTo(base, 'bg-surface-sunken shadow-none'), 'border border-border hover:bg-surface-sunken');
    assert.equal(yieldTo(base, 'bg-[linear-gradient(to_right,transparent_50%,var(--tc-brand-soft)_50%)]'), base);
    assert.equal(yieldTo(base, 'bg-cover bg-center'), base);
    assert.equal(yieldTo(base, 'bg-[var(--tc-lime-300)]'), 'border border-border shadow-xs hover:bg-surface-sunken');
    assert.equal(yieldTo(base, 'bg-white/10'), 'border border-border shadow-xs hover:bg-surface-sunken');
});

test('a base class marked important stays; an important caller class still counts', () => {
    assert.equal(yieldTo('px-0! h-auto! underline', 'px-3 h-8'), 'px-0! h-auto! underline');
    assert.equal(yieldTo('h-8 px-3.5', 'h-6! px-2!'), '');
});

test('variants with brackets and colons inside them are read whole', () => {
    const base = 'data-[state=checked]:bg-brand [&::-webkit-search-cancel-button]:hidden group-hover/day:bg-subtle';
    assert.equal(yieldTo(base, 'data-[state=checked]:bg-accent'), '[&::-webkit-search-cancel-button]:hidden group-hover/day:bg-subtle');
    assert.equal(yieldTo(base, 'group-hover/day:bg-brand-hover'), 'data-[state=checked]:bg-brand [&::-webkit-search-cancel-button]:hidden');
    assert.equal(yieldTo(base, 'bg-accent'), base);
});

test('alignment, wrapping and display', () => {
    const base = 'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap';
    assert.equal(yieldTo(base, 'justify-between'), 'inline-flex shrink-0 select-none items-center whitespace-nowrap');
    assert.equal(yieldTo(base, 'flex w-full items-start whitespace-normal'), 'shrink-0 select-none justify-center');
    assert.equal(yieldTo(base, 'hidden md:inline-flex'), 'shrink-0 select-none items-center justify-center whitespace-nowrap');
    assert.equal(yieldTo(base, 'max-md:hidden shrink'), 'inline-flex select-none items-center justify-center whitespace-nowrap');
    // justify-items / justify-self are other properties.
    assert.equal(yieldTo(base, 'justify-items-start justify-self-end'), base);
});

test('margins, size limits, overflow and stacking', () => {
    assert.equal(yieldTo('mb-3 flex items-start', 'mb-0 px-2'), 'flex items-start');
    assert.equal(yieldTo('mt-4 -mx-1.5 my-1.5', 'mx-0'), 'mt-4 my-1.5');
    assert.equal(yieldTo('m-2', 'mt-0'), 'm-2');
    assert.equal(yieldTo('mx-auto my-2', 'm-0'), '');
    assert.equal(yieldTo('min-w-0 max-w-[420px] w-full', 'min-w-40 max-w-none'), 'w-full');
    // A width is not a width limit.
    assert.equal(yieldTo('min-w-0 w-full', 'w-60'), 'min-w-0');
    assert.equal(yieldTo('relative w-full md:w-60', 'hidden shrink-0 md:block md:w-36 lg:w-44'), 'relative w-full');
    assert.equal(yieldTo('overflow-hidden z-10', 'overflow-visible z-20'), '');
    assert.equal(yieldTo('overflow-hidden', 'overflow-x-auto'), 'overflow-hidden');
});

test('cnOver is the usual call in one', () => {
    assert.equal(cnOver(['mb-3 flex', false, 'gap-3'], 'mb-0'), 'flex gap-3 mb-0');
    assert.equal(cnOver('mb-3 flex', undefined), 'mb-3 flex');
});

test('font family is not a weight', () => {
    assert.equal(yieldTo('font-bold font-display', 'font-mono'), 'font-bold font-display');
    assert.equal(yieldTo('font-bold font-display', 'font-medium'), 'font-display');
});

test('the usual call: cn(yieldTo(base, className), className) keeps the caller last and alone', () => {
    const out = cn(yieldTo('inline-flex h-[21px] items-center rounded-badge px-[7px] text-[10.5px] font-bold bg-subtle text-fg-muted', 'h-6 rounded-full px-2.5 text-[11.5px]'), 'h-6 rounded-full px-2.5 text-[11.5px]');
    assert.equal(out, 'inline-flex items-center font-bold bg-subtle text-fg-muted h-6 rounded-full px-2.5 text-[11.5px]');
});
