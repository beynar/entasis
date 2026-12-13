import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RadialBar from './RadialBar.svelte';

test('rings follow their ids on reorder and keep independent bounds', async () => {
	const a = { id: 'a', label: 'Move', min: 10, max: 50, value: 20 },
		b = { id: 'b', label: 'Steps', value: 170 };
	const props = {
		label: 'Goals',
		data: [a, b],
		showIndicatorAs: 'percentage',
		locale: 'en'
	} as const;
	const view = await render(RadialBar, { props });
	const rings = () =>
		view.container.querySelectorAll<SVGCircleElement>('[data-slot=radial-bar-ring]');
	const outer = rings()[0];
	expect(outer.style.strokeDashoffset).toBe('75');
	expect(parseFloat(rings()[1].style.strokeDashoffset)).toBe(0);
	await view.rerender({ ...props, data: [b, a], showLegend: false });
	expect(rings()[1]).toBe(outer);
	expect(view.container.querySelector('[aria-label="Move"]')).toHaveAttribute(
		'aria-valuetext',
		'20 · 25% of range 10–50'
	);
	expect(view.container.querySelector('[aria-label="Steps"]')).toHaveAttribute(
		'aria-valuenow',
		'100'
	);
	expect(view.container.querySelector('[data-slot=animated-number-text]')).toHaveTextContent(
		'170%'
	);
});

test('arc lengths follow the visible sweep with optional colored tracks', async () => {
	const props = {
		label: 'Progress',
		variant: 'arc',
		trackVariant: 'flat',
		trackColor: 'info',
		thickness: 'thick',
		data: [{ id: 1, label: 'Stage', value: 50, color: 'success' }]
	} as const;
	const { container, rerender } = await render(RadialBar, { props });
	const track = '[data-slot=radial-bar-track]';
	const ring = container.querySelector<SVGCircleElement>('[data-slot=radial-bar-ring]')!;
	expect(container.querySelector(track)).toHaveAttribute('data-color', 'info');
	expect(ring).toHaveAttribute('data-color', 'success');
	expect(ring).toHaveAttribute('stroke-dasharray', '75 100');
	expect(ring).toHaveAttribute('stroke-linecap', 'butt');
	expect(parseFloat(ring.style.strokeDashoffset)).toBe(37.5);
	const width = () => Number(container.querySelector('svg')!.getAttribute('stroke-width'));
	const thick = width();
	await rerender({
		...props,
		thickness: 'thin',
		showTrack: false,
		variant: 'full',
		trackVariant: 'rounded'
	});
	expect(container.querySelector(track)).toBeNull();
	expect(width()).toBeLessThan(thick);
	expect(ring).toHaveAttribute('stroke-linecap', 'round');
	expect(parseFloat(ring.style.strokeDashoffset)).toBe(50);
});

test('each ring owns its fade, including empty and complete rings', async () => {
	const props = {
		label: 'Goals',
		data: [
			{ id: 'a', label: 'One', value: 0 },
			{ id: 'b', label: 'Two', value: 100 }
		]
	};
	const { container, rerender } = await render(RadialBar, { props });
	const rings = [...container.querySelectorAll('[data-slot=radial-bar-ring]')];
	const ids = [...container.querySelectorAll('mask')].map((mask) => mask.id);
	expect(new Set(ids).size).toBe(2);
	expect(rings.map((r) => r.getAttribute('mask'))).toEqual(ids.map((id) => 'url(#' + id + ')'));
	expect(container.querySelector('svg')!.outerHTML).not.toMatch(/NaN|Infinity/);
	expect(container.querySelector('[data-slot=radial-bar-track]')).not.toHaveAttribute('mask');
	await rerender({ ...props, indicatorStyle: 'striped', variant: 'arc' });
	expect(container.querySelectorAll('pattern')).toHaveLength(2);
	await rerender({ ...props, indicatorStyle: 'solid' });
	expect(container.querySelector('mask')).toBeNull();
});
