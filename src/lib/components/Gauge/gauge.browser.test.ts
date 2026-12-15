import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Gauge from './Gauge.svelte';

const meter = () => document.querySelector<HTMLElement>('[role="meter"]')!;
const pointer = () => meter().querySelector<SVGGElement>('[data-slot="gauge-pointer"]');
const indicator = () => meter().querySelector<SVGPathElement>('[data-slot="gauge-indicator"]')!;

test('the fill switches colors at inclusive thresholds and follows the clamped reading', async () => {
	const props = {
		label: 'Capacity',
		animatedNumber: false,
		min: 10,
		max: 90,
		color: 'success',
		thresholds: [{ value: 50, color: 'warning' }]
	} as const;
	const view = await render(Gauge, { props: { ...props, value: 49 } });
	expect(indicator().dataset.color).toBe('success');
	await view.rerender({ ...props, value: 50 });
	expect(indicator().dataset.color).toBe('warning');
	expect(pointer()?.dataset.color).toBe('warning');
	expect(indicator().style.strokeDashoffset).toBe('50');
	expect(pointer()?.style.transform).toBe('rotate(90deg)');
	await view.rerender({ ...props, value: -10, showPointer: false, showLimits: false });
	expect(meter()).toHaveAttribute('aria-valuenow', '10');
	expect(pointer()).toBeNull();
	expect(meter()).toHaveAttribute('aria-valuetext', '-10 · below 10');
	expect(meter().querySelector('[data-slot=gauge-value]')).toHaveTextContent('-10');
	expect(meter().querySelector('[data-slot=gauge-status]')).toHaveTextContent('below 10');
});

test('bands are ordered and colored, with a marker even when fill pointers are disabled', async () => {
	const thresholds = [
		{ value: 60, color: 'success' },
		{ value: 30, color: 'info' },
		{ value: 30, color: 'warning' },
		{ value: 120, color: 'neutral' }
	] as const;
	await render(Gauge, {
		props: { value: 26, thresholds, color: 'danger', variant: 'bands', showPointer: false }
	});
	const bands = [...meter().querySelectorAll<SVGPathElement>('[data-slot="gauge-band"]')];
	expect(bands.map((b) => b.dataset.color)).toEqual(['danger', 'warning', 'success']);
	expect(bands.map((b) => b.getAttribute('stroke-dasharray'))).toEqual([
		'0 0 30 100',
		'0 30 30 100',
		'0 60 40 100'
	]);
	expect(new Set(bands.map((b) => getComputedStyle(b).stroke)).size).toBe(3);
	expect(pointer()?.dataset.color).toBe('danger');
	expect(thresholds[0].value).toBe(60);
});

test('the arc and endpoint marker fit a narrow parent', async () => {
	await render(Gauge, { props: { value: 100, size: 'large', label: 'Score', tickCount: 5 } });
	const root = meter();
	root.parentElement!.style.width = '140px';
	const dial = root.querySelector('svg')!.getBoundingClientRect();
	const marker = pointer()!.getBoundingClientRect();
	expect(dial.width).toBeCloseTo(140);
	expect(marker.right).toBeLessThan(dial.right);
	expect(marker.left).toBeGreaterThan(dial.left + dial.width / 2);
	expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
});

test('the default tracks parent width and explicit sizes cap it', async () => {
	const view = await render(Gauge, { props: { value: 40 } });
	const root = meter();
	const parent = root.parentElement!;
	const width = () => root.getBoundingClientRect().width;
	parent.style.width = '360px';
	expect(width()).toBeCloseTo(360);
	parent.style.width = '410px';
	expect(width()).toBeCloseTo(410);
	const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
	for (const [size, limit] of [
		['small', 10],
		['normal', 15],
		['large', 20]
	] as const) {
		await view.rerender({ value: 40, size });
		expect(width()).toBeCloseTo(limit * rem);
	}
});

test('marker shape and track profile change independently of the scale', async () => {
	const view = await render(Gauge, {
		props: { value: 50, trackVariant: 'soft', pointerType: 'pill' }
	});
	const svg = meter().querySelector('svg')!;
	expect(svg.getAttribute('stroke-width')).toBe('18');
	expect(svg.querySelector('clipPath')).not.toBeNull();
	expect(pointer()?.lastElementChild?.getAttribute('stroke-width')).toBe('8');
	await view.rerender({ value: 50, trackVariant: 'flat', pointerType: 'line' });
	expect(svg.querySelector('clipPath')).toBeNull();
	expect(indicator().getAttribute('stroke-linecap')).toBe('butt');
	expect(pointer()?.lastElementChild?.getAttribute('stroke-width')).toBe('4');
	expect(pointer()?.style.transform).toBe('rotate(90deg)');
});

test('large readings compact only when necessary and retain the full accessible reading', async () => {
	const view = await render(Gauge, {
		props: { locale: 'en-US', value: 1234567890, max: 2000000000, label: 'Requests' }
	});
	const root = meter();
	const value = root.querySelector<HTMLElement>('[data-slot="gauge-value"]')!;
	const text = () => value.querySelector('[data-slot="animated-number-text"]')?.textContent;
	root.style.width = '140px';
	await expect.poll(text).toBe('1.23B');
	expect(root).toHaveAttribute('aria-valuenow', '1234567890');
	expect(root).toHaveAttribute('aria-valuetext', '1,234,567,890');
	expect(value.title).toBe('1,234,567,890');
	expect(root.innerText).toContain('2B');
	expect(root.querySelector('[title="2,000,000,000"]')).not.toBeNull();
	expect(root.querySelector('[title="0"]')).toBeNull();
	root.style.width = '420px';
	await expect.poll(text).toBe('1,234,567,890');
	expect(value).not.toHaveAttribute('title');
	root.style.width = '140px';
	await view.rerender({
		value: 1234567890,
		max: 2000000000,
		locale: 'fr-FR',
		format: { style: 'currency', currency: 'EUR' }
	});
	await expect
		.poll(text)
		.toBe(
			new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(1234567890)
		);
	expect(root.querySelector('[title]')).toBeNull();
	await expect
		.poll(
			() =>
				value.querySelector('[data-slot="animated-number-visual"]')!.getBoundingClientRect().width
		)
		.toBeCloseTo(value.getBoundingClientRect().width, 0);
});

test('only abbreviated static readings have a native title', async () => {
	const props = { locale: 'en', value: 1234567890, max: 2000000000, animatedNumber: false };
	const view = await render(Gauge, { props });
	const root = meter();
	root.style.width = '140px';
	const full = () => root.querySelector('[title="1,234,567,890"]');
	await expect.poll(full).not.toBeNull();
	root.style.width = '520px';
	await expect.poll(full).toBeNull();
	await view.rerender({ ...props, format: { notation: 'compact' } });
	expect(full()).not.toBeNull();
	await view.rerender({ ...props, value: 42, max: 100 });
	expect(root.querySelector('[title]')).toBeNull();
});

test('only the center animates across digit boundaries, with percentage based on the range', async () => {
	const props = {
		label: 'Capacity',
		min: 10,
		max: 110,
		locale: 'en',
		showIndicatorAs: 'percentage'
	} as const;
	const view = await render(Gauge, { props: { ...props, value: 19 } });
	const root = meter();
	const number = root.querySelector<HTMLElement>('[data-slot="animated-number"]')!;
	expect(root.querySelectorAll('[data-slot="animated-number"]')).toHaveLength(1);
	expect(number.querySelector('[data-slot="animated-number-text"]')).toHaveTextContent('9%');
	await view.rerender({ ...props, value: 20 });
	expect(number.dataset.animating).toBe('');
	expect(root).toHaveAttribute('aria-valuetext', '10%');
	await expect.poll(() => number.dataset.animating, { timeout: 4000 }).toBeUndefined();
	expect(number.querySelector('[data-slot="animated-number-visual"]')).toHaveTextContent('10%');
	await view.rerender({ ...props, value: 21, animatedNumber: false });
	expect(root.querySelector('[data-slot="animated-number"]')).toBeNull();
	expect(root.querySelector('[data-slot="gauge-value"]')).toHaveTextContent('11%');
});

test('progress paint changes without moving the gauge or masking the pointer', async () => {
	const props = { value: 64, trackVariant: 'soft' } as const;
	const view = await render(Gauge, { props });
	expect(indicator()).toHaveClass(
		'text-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]'
	);
	expect(indicator()).not.toHaveAttribute('mask');
	expect(meter().querySelector('linearGradient')).toBeNull();
	expect(meter().querySelector('mask')).toBeNull();
	await view.rerender({ ...props, indicatorStyle: 'striped' });
	const mask = meter().querySelector('mask')!;
	expect(indicator()).toHaveAttribute('mask', 'url(#' + mask.id + ')');
	expect(indicator()).toHaveClass('text-color');
	expect(meter().querySelector('pattern')).not.toBeNull();
	expect(pointer()?.closest('[mask]')).toBeNull();
	await view.rerender({ ...props, indicatorStyle: 'solid' });
	expect(indicator()).toHaveClass('text-color');
	expect(indicator()).not.toHaveAttribute('mask');
	expect(meter().querySelector('mask')).toBeNull();
	expect(indicator().style.strokeDashoffset).toBe('36');
});
