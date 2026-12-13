import '../../../app.css';
import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Waterfall from './Waterfall.svelte';
const series = {
	label: 'Revenue',
	locale: 'en',
	color: 'primary',
	data: [
		{ id: 1, label: 'Start', value: 40 },
		{ id: 2, label: 'Sales', value: 24 },
		{ id: 3, label: 'Upsell', value: 12, color: 'info' },
		{ id: 4, label: 'Churn', value: -16 },
		{ id: 5, label: 'Total', type: 'total' }
	]
} as const;

test('balances drive positions, connectors, step colors and signed tooltips', async () => {
	const { container, rerender } = await render(Waterfall, { props: series });
	container.style.width = '540px';
	const bars = () =>
		Array.from(container.querySelectorAll<HTMLElement>('[data-slot=waterfall-bar]'));
	const connectors = () =>
		Array.from(container.querySelectorAll<HTMLElement>('[data-slot=waterfall-connector]'));
	expect(bars().map((bar) => bar.dataset.to)).toEqual(['40', '64', '76', '60', '60']);
	expect(bars().map((bar) => bar.closest('li')?.dataset.color)).toEqual([
		'primary',
		'success',
		'info',
		'danger',
		'primary'
	]);
	expect(bars()[3].closest('li')).toHaveAttribute('title', 'Churn · -16 · 76 → 60');
	expect(bars()[0].closest('li')).not.toHaveAttribute('title');
	expect(bars()[4].closest('li')).not.toHaveAttribute('title');
	expect(connectors()).toHaveLength(4);
	expect(parseFloat(connectors()[1].style.bottom)).toBeCloseTo((64 / 76) * 100, 2);
	expect(parseFloat(bars()[3].style.bottom)).toBeCloseTo((60 / 76) * 100, 2);
	expect(bars()[3].style.bottom).toBe(connectors()[3].style.bottom);
	expect(bars()[0].getBoundingClientRect().width).toBeGreaterThan(60);
	await rerender({ ...series, showValues: false });
	expect(bars()[0].closest('li')).toHaveAttribute('title', 'Start · 40');
	expect(bars()[4].closest('li')).toHaveAttribute('title', 'Total · 60');
	await rerender({
		...series,
		variant: 'striped',
		shape: 'rounded',
		decreaseColor: 'warning',
		showValues: false,
		showConnectors: false,
		tooltip: false
	});
	expect(bars()[3].closest('li')).toHaveAttribute('data-color', 'warning');
	expect(bars()[3].closest('li')).not.toHaveAttribute('title');
	expect(getComputedStyle(bars()[0]).maskImage).toContain('repeating');
	expect(container.querySelector('[data-slot=waterfall-value]')).toBeNull();
	expect(connectors()).toHaveLength(0);
});

test('auto trades columns for rows as a parent shrinks and keeps the original steps', async () => {
	const { container, rerender } = await render(Waterfall, { props: series });
	const root = container.querySelector<HTMLElement>('[data-slot=waterfall]')!;
	const step = root.querySelector('li')!;
	container.style.width = '460px';
	await expect.poll(() => root.dataset.orientation).toBe('vertical');
	expect(step.nextElementSibling!.getBoundingClientRect().left).toBeGreaterThan(
		step.getBoundingClientRect().left
	);
	container.style.width = '160px';
	await expect.poll(() => root.dataset.orientation).toBe('horizontal');
	expect(container.scrollWidth).toBe(container.clientWidth);
	expect(root.querySelector('li')).toBe(step);
	expect(step.nextElementSibling!.getBoundingClientRect().top).toBeGreaterThan(
		step.getBoundingClientRect().top
	);
	expect(
		parseFloat(step.querySelector<HTMLElement>('[data-slot=waterfall-bar]')!.style.width)
	).toBeCloseTo((40 / 76) * 100, 2);
	container.style.width = '620px';
	await expect.poll(() => root.dataset.orientation).toBe('vertical');
	await rerender({ ...series, orientation: 'horizontal', density: 'compact', size: 'small' });
	expect(root.dataset.orientation).toBe('horizontal');
	expect(step.getBoundingClientRect().height).toBeGreaterThanOrEqual(40);
});
