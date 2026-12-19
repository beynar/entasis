import '../../app.css';
import { test, expect } from 'vitest';
import { userEvent, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tab } from '$lib/testing/browser.test-helper.js';
import Harness from './ChartHintsHarness.test.svelte';
const hint = () => document.querySelector('[role=tooltip]')?.textContent?.trim();
test('only charts with additional detail take a tab stop, support arrow navigation and Escape', async () => {
	const view = await render(Harness);
	const start = page.getByRole('button', { name: 'Before' });
	const meter = view.container.querySelector('[data-slot=bullet-chart]')!;
	// A pointer left over a cell at mount can open the shared tooltip. Let that
	// surface finish exiting before testing the meter's own hover behavior.
	await userEvent.hover(page.getByTestId('charts'), { position: { x: 4, y: 4 } });
	await expect.poll(hint).toBeUndefined();
	await userEvent.hover(meter);
	expect(hint()).toBeUndefined();
	expect(meter).not.toHaveAttribute('tabindex');
	expect(meter).not.toHaveAttribute('title');
	expect(meter).toHaveAttribute('aria-valuetext', '72, Target 85');
	await view.rerender({ amount: 74 });
	expect(meter).toHaveAttribute('aria-valuetext', '74, Target 85');
	// Park the pointer in the gutter so scrolling to a newly focused chart
	// doesn't trigger a second tooltip under the pointer.
	await userEvent.hover(page.getByTestId('charts'), { position: { x: 4, y: 4 } });
	(start.element() as HTMLElement).focus();
	await tab();
	await expect.poll(hint).toBe('API · Mon · 3');
	expect(getComputedStyle(view.container.querySelector('td:focus-visible')!).outlineStyle).toBe(
		'solid'
	);
	await userEvent.keyboard('{ArrowRight}{ArrowDown}');
	await expect.poll(hint).toBe('Web · Tue · —');
	await tab();
	await expect.poll(hint).toBe('Design · 45 / 50 · 90%');
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(hint).toBe('Build · 25 / 100 · 25%');
	await userEvent.keyboard('{Escape}');
	await expect.poll(hint).toBeUndefined();
});
test('hover identifies cells and rings, and disabling removes the tooltip', async () => {
	const view = await render(Harness);
	await userEvent.hover(page.getByTestId('charts'), { position: { x: 4, y: 4 } });
	await userEvent.hover(page.getByRole('cell', { name: '5', exact: true }));
	await expect.poll(hint).toBe('API · Tue · 5');
	const highlighted = view.container.querySelectorAll('td[data-highlighted]');
	expect(highlighted).toHaveLength(3);
	for (const cell of highlighted) {
		const style = getComputedStyle(cell);
		expect(style.outlineStyle).toBe('none');
		expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
	}
	const dial = view.container.querySelector('[data-slot=radial-bar] svg')!;
	const width = dial.getBoundingClientRect().width;
	await userEvent.hover(dial, { position: { x: width / 2, y: width * 0.13 } });
	await expect.poll(hint).toBe('Build · 25 / 100 · 25%');
	await view.rerender({ enabled: false });
	await expect.poll(hint).toBeUndefined();
	expect(view.container.querySelector('[tabindex="0"]')).toBeNull();
	await userEvent.hover(page.getByTestId('charts'), { position: { x: 4, y: 4 } });
});
test('the track and the reading have matching profiles in both modes', async () => {
	const view = await render(Harness);
	const bar = view.container.querySelector<HTMLElement>('[data-slot=bullet-chart-bar]')!;
	const radius = () => parseFloat(getComputedStyle(bar).borderTopRightRadius);
	for (const variant of ['bands', 'fill'] as const) {
		await view.rerender({ variant, shape: 'rounded', amount: 72 });
		expect(radius()).toBeGreaterThanOrEqual(bar.offsetHeight / 2);
		await view.rerender({ variant, shape: 'soft' });
		expect(radius()).toBeGreaterThan(0);
		expect(radius()).toBeLessThan(bar.offsetHeight / 2);
		await view.rerender({ variant, shape: 'flat' });
		expect(radius()).toBe(0);
		await view.rerender({ variant, shape: 'rounded', amount: 1 });
		const width = bar.parentElement!.getBoundingClientRect().width;
		await expect.poll(() => bar.getBoundingClientRect().width / width).toBeCloseTo(0.01, 3);
		await view.rerender({ variant, shape: 'rounded', amount: 0 });
		await expect.poll(() => bar.getBoundingClientRect().width).toBe(0);
	}
});

test('soft, striped and solid tracks keep the same scale', async () => {
	const { container, rerender } = await render(Harness);
	const track = container.querySelector('[data-slot=bullet-chart] svg')!;
	const band = track.querySelector('rect')!;
	const bar = container.querySelector<HTMLElement>('[data-slot=bullet-chart-bar]')!;
	const dividers = () => [...track.querySelectorAll('line')].map((line) => line.getAttribute('x1'));
	expect(dividers()).toEqual(['40', '80']);
	expect(getComputedStyle(band).opacity).toBe('0.05');
	expect(bar).toHaveClass('bg-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]');
	expect(getComputedStyle(bar).maskImage).toBe('none');
	await rerender({ trackStyle: 'striped' });
	expect(getComputedStyle(track).maskImage).toContain('repeating-linear-gradient');
	expect(dividers()).toEqual(['40', '80']);
	await rerender({ trackStyle: 'solid' });
	expect(getComputedStyle(track).maskImage).toBe('none');
	expect(bar).toHaveClass('bg-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]');
	expect(getComputedStyle(bar).maskImage).toBe('none');
	await rerender({ trackStyle: 'solid', indicatorStyle: 'striped' });
	expect(getComputedStyle(bar).maskImage).toContain('repeating-linear-gradient');
	await rerender({ trackStyle: 'solid', indicatorStyle: 'solid' });
	expect(bar).toHaveClass('bg-color');
	expect(getComputedStyle(bar).maskImage).toBe('none');
	expect(getComputedStyle(band).opacity).toBe('0.2');
	expect(dividers()).toEqual([]);
	expect(bar.style.width).toBe('72%');
});
