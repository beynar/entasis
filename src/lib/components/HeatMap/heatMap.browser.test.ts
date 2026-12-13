import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import HeatMap from './HeatMap.svelte';

test('distinguishes gaps from zero and updates the scale and cell shape', async () => {
	const props = {
		label: 'Activity',
		data: [[0, null, 5], [10]],
		columnLabels: ['Mon', 'Tue', 'Wed'],
		rowLabels: ['AM', 'PM']
	} as const;
	const view = await render(HeatMap, { props });
	const grid = view.container.querySelector('table')!;
	expect(grid).toHaveAttribute('aria-label', 'Activity');
	expect(grid.querySelectorAll('tbody td')).toHaveLength(6);
	const cells = () => [...grid.querySelectorAll('rect')];
	expect(cells().map((c) => c.getAttribute('fill-opacity'))).toEqual(['0.12', '0.56', '1']);
	expect(grid.querySelector('td[title="AM · Tue · —"]')).not.toBeNull();
	await view.rerender({ ...props, min: 0, max: 20, variant: 'circle' });
	expect(cells()[2]).toHaveAttribute('rx', '12');
	expect(cells()[2]).toHaveAttribute('fill-opacity', '0.56');
});

test('stepped colors and legend agree at boundaries and revert to continuous intensity', async () => {
	const props = {
		label: 'Issues',
		min: 0,
		max: 10,
		data: [[-1, 5, 11, null]],
		color: 'info',
		variant: 'diamond',
		density: 'compact',
		thresholds: [
			{ value: 10, color: 'danger' },
			{ value: 5, color: 'neutral' },
			{ value: 5, color: 'warning' }
		]
	} as const;
	const { container, rerender } = await render(HeatMap, { props });
	const colors = (selector: string) =>
		[...container.querySelectorAll(selector)].map((e) => e.getAttribute('data-color'));
	expect(colors('rect')).toEqual(['info', 'warning', 'danger']);
	expect(colors('span[data-color]')).toEqual(colors('rect'));
	const tile = container.querySelector('rect')!;
	expect(tile.getAttribute('transform')).toContain('rotate(45)');
	expect(tile).toHaveAttribute('fill-opacity', '1');
	await rerender({ ...props, thresholds: [], variant: 'flat' });
	expect(tile).not.toHaveAttribute('transform');
	expect(tile).toHaveAttribute('rx', '0');
	expect(tile).toHaveAttribute('fill-opacity', '0.12');
});

test('matches a collapsed legend to out-of-domain samples in both directions', async () => {
	const props = { label: 'Budget', data: [[10, 20, 30]] };
	const { container, rerender } = await render(HeatMap, { props: { ...props, min: 80 } });
	const legend = container.querySelector('[data-slot=heat-map-legend]')!;
	expect(legend).toHaveTextContent('< 80');
	expect(legend.querySelector<HTMLElement>('[data-color]')!.style.opacity).toBe('0.12');
	expect(container.querySelector('rect')).toHaveAttribute('fill-opacity', '0.12');
	await rerender({ ...props, min: undefined, max: 5 });
	expect(legend).toHaveTextContent('> 5');
	expect(legend.querySelector<HTMLElement>('[data-color]')!.style.opacity).toBe('1');
	expect(container.querySelector('td')).toHaveAttribute('aria-label', '10');
});
test('a diverging palette has equal intensities at either extreme and names threshold states', async () => {
	const props = {
		label: 'Variance',
		data: [[-2, -1, 0, 10, 20]],
		center: 0,
		belowColor: 'warning',
		color: 'info'
	} as const;
	const { container, rerender } = await render(HeatMap, { props });
	const tiles = Array.from(container.querySelectorAll('rect'));
	expect(tiles.map((el) => el.getAttribute('data-color'))).toEqual([
		'warning',
		'warning',
		'neutral',
		'info',
		'info'
	]);
	expect(tiles.map((el) => el.getAttribute('fill-opacity'))).toEqual([
		'1',
		'0.56',
		'0.12',
		'0.56',
		'1'
	]);
	const legend = container.querySelector('[data-slot=heat-map-legend]')!;
	expect(legend).toHaveTextContent('-2 0 20');
	await rerender({ ...props, thresholds: [{ value: 0, color: 'success', label: 'On track' }] });
	expect(legend.textContent).toContain('On track');
	expect(container.querySelector('td[data-col="2"]')).toHaveAttribute('aria-label', '0 · On track');
});

test('the bound itself shares the low shade when all measurements fall at or under a fixed minimum', async () => {
	const view = await render(HeatMap, { props: { label: 'Low', min: 10, data: [[4, 10]] } });
	expect(view.container.querySelector('[data-slot=heat-map-legend]')?.textContent?.trim()).toBe(
		'≤ 10'
	);
	expect(
		Array.from(view.container.querySelectorAll('rect'), (rect) => rect.getAttribute('fill-opacity'))
	).toEqual(['0.12', '0.12']);
});
