import '../../app.css';
import { test, expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import Harness from './ChartReviewHarness.test.svelte';

async function tap(node: Element, action: 'tap' | 'drag' | 'cancel' = 'tap') {
	const send = (type: string, x: number) =>
		node.dispatchEvent(
			new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 5, clientX: x })
		);
	send('pointerdown', 10);
	send(action === 'cancel' ? 'pointercancel' : 'pointerup', action === 'drag' ? 60 : 10);
	await tick();
}

test('inspection follows the same ring through focus, hover, touch and reset', async () => {
	const { container } = await render(Harness);
	const dial = container.querySelector<HTMLElement>('[data-slot=radial-bar-dial]')!;
	const entries = container.querySelectorAll('[data-slot=radial-bar-legend] [role=meter]');
	const center = () => dial.querySelector('[data-slot=animated-number-text]')?.textContent;
	dial.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(entries[1]).toHaveAttribute('aria-valuetext', '60 · 50\u00a0% de la plage de 20 à 100');
	expect(entries[1]).toHaveAttribute('data-highlighted');
	expect(center()).toBe('60');
	await userEvent.keyboard('{End}');
	expect(entries[2]).toHaveAttribute('aria-valuetext', '0 · 50\u00a0% de la plage de -40 à 40');
	expect(center()).toBe('0');
	dial.blur();
	await expect.poll(center).toBe('25');
	await userEvent.hover(entries[1]);
	expect(center()).toBe('60');
	expect(dial.querySelectorAll('g[data-highlighted]')).toHaveLength(1);
	await tap(entries[2]);
	expect(center()).toBe('0');
	await tap(entries[2]);
	expect(center()).toBe('25');
});

test('touch shows a persistent detail without hijacking a scroll, and tracks a cell across wrapping', async () => {
	const { container, rerender } = await render(Harness);
	const map = container.querySelector('[data-slot=heat-map]')!;
	const cell = () => map.querySelector('td[data-row="1"][data-col="2"]')!;
	const detail = () => map.querySelector('[data-slot=chart-detail]');
	await tap(cell(), 'cancel');
	await tap(cell(), 'drag');
	expect(detail()).toBeNull();
	await tap(cell());
	expect(detail()).toHaveTextContent('App · Mer · 3 · Actif');
	expect(cell()).toHaveAttribute('data-active');
	expect(map.querySelector('td[data-row="0"][data-col="2"]')).toHaveAttribute('data-highlighted');
	expect(map.querySelector('td[data-row="1"][data-col="0"]')).toHaveAttribute('data-highlighted');
	expect(map.querySelector('td[data-row="0"][data-col="1"]')).not.toHaveAttribute(
		'data-highlighted'
	);
	await rerender({ width: 112 });
	await expect.poll(() => map.querySelectorAll('table').length).toBeGreaterThan(1);
	expect(cell()).toHaveAttribute('data-active');
	await tap(cell());
	expect(detail()).toBeNull();
	for (const name of ['number-ticker', 'waterfall-step', 'funnel-stage']) {
		await tap(container.querySelector(`[data-slot="${name}"]`)!);
		expect(container.querySelector('[data-slot=chart-detail]')).toBeNull();
	}
	for (const name of ['waterfall-step', 'funnel-stage']) {
		const el = container.querySelector(`[data-slot="${name}"]:nth-child(2)`)!;
		await tap(el);
		expect(container.querySelector('[data-slot=chart-detail]')).not.toBeNull();
		await tap(el);
		expect(container.querySelector('[data-slot=chart-detail]')).toBeNull();
		await tap(el);
		await rerender({ enabled: false });
		expect(container.querySelector('[data-slot=chart-detail]')).toBeNull();
		await rerender({ enabled: true });
		expect(container.querySelector('[data-slot=chart-detail]')).toBeNull();
	}
	await rerender({ enabled: false });
	await tap(cell());
	expect(detail()).toBeNull();
	expect(cell()).toHaveAttribute('aria-label', '3 · Actif');
});

test('soft waterfall bars and funnel stages use one flat theme tint in both schemes', async () => {
	const { container, rerender } = await render(Harness);
	for (const dark of [false, true]) {
		await rerender({ dark });
		for (const slot of ['waterfall-bar', 'funnel-segment']) {
			const marks = container.querySelectorAll(`[data-slot=${slot}]`);
			expect(marks.length).toBeGreaterThan(0);
			for (const mark of marks) {
				const style = getComputedStyle(mark);
				expect(mark).toHaveClass(
					'bg-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]'
				);
				expect(style.maskImage).toBe('none');
				expect(style.opacity).toBe('1');
			}
		}
	}
});

test('long readings, gaps and balances fit narrow and wide layouts in either direction', async () => {
	const { container, rerender } = await render(Harness);
	const host = container.querySelector<HTMLElement>('[data-testid=review]')!;
	for (const width of [240, 360, 720]) {
		for (const dark of [true, false]) {
			await rerender({ width, dark });
			await expect.poll(() => host.scrollWidth).toBeLessThanOrEqual(width + 1);
			expect(host.querySelector('[data-slot=gauge]')).toHaveAttribute(
				'aria-label',
				'Retard · Indisponible'
			);
			expect(host.querySelector('[data-slot=bullet-chart-status]')?.textContent).toContain(
				'au-dessus de'
			);
			const goal = host.querySelector<HTMLElement>('[data-slot=bullet-chart-goal]')!;
			expect(goal.getBoundingClientRect().width).toBeGreaterThan(width * 0.4);
			expect(parseFloat(getComputedStyle(goal).fontSize)).toBeGreaterThanOrEqual(12);
			expect(host.querySelector('[data-slot=waterfall-balance]')?.textContent).toContain('Solde');
			expect(host.querySelector('[data-animating]')).toBeNull();
		}
	}
});
