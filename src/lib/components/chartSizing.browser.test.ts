import '../../app.css';
import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { flushSync, mount, unmount } from 'svelte';
import { userEvent } from 'vitest/browser';
import { tab } from '$lib/testing/browser.test-helper.js';
import Funnel from './Funnel/Funnel.svelte';
import HeatMap from './HeatMap/HeatMap.svelte';
import RadialBar from './RadialBar/RadialBar.svelte';
import BulletChart from './BulletChart/BulletChart.svelte';
import Harness from './ChartHintsHarness.test.svelte';

const week = {
	label: 'Activity',
	data: [
		[0, 1, 2, 3, 4, 5, 6],
		[1, 2, 3, 4, 5, 6, null]
	],
	rowLabels: ['AM', 'PM'],
	columnLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
} as const;

test('HeatMap keeps the first layout when the browser reports the container width', async () => {
	const shifts = {
		...week,
		rowLabels: ['06:00', '10:00', '14:00', '18:00', '22:00'],
		data: Array.from({ length: 5 }, () => week.data[0])
	};
	for (const [width, props] of [
		[512, shifts],
		[168, shifts],
		[108, { ...week, rowLabels: ['Morning shift', 'Evening shift'] }],
		[168, { ...shifts, wrap: false }],
		[480, { label: 'Steps', data: [[1, 2, 3, 4, 5]], size: 'normal' }],
		[168, { label: 'Steps', data: [[1, 2, 3, 4, 5, 6, 7, 8, 9]] }]
	] as const) {
		// Mount off-document to read the same unmeasured layout as the server HTML,
		// then measure synchronously on insertion, before ResizeObserver can run.
		const host = document.createElement('div');
		host.style.width = `${width}px`;
		if (width === 108) host.dir = 'rtl';
		const component = mount(HeatMap, { target: host, props });
		flushSync();
		document.body.append(host);
		const layout = () => {
			const root = host.getBoundingClientRect();
			const tiles = Array.from(host.querySelectorAll('tbody td'), (cell) => {
				const box = cell.querySelector('svg')!.getBoundingClientRect();
				return [
					`${cell.getAttribute('data-row')}:${cell.getAttribute('data-col')}`,
					[box.left - root.left, box.top - root.top, box.width, box.height]
				];
			});
			return { height: root.height, tiles: Object.fromEntries(tiles) };
		};
		try {
			const initial = layout();
			expect(initial.height).toBeGreaterThan(0);
			for (let i = 0; i < 4; i++) {
				await new Promise(requestAnimationFrame);
				expect(layout(), `${props.label} at ${width}px, frame ${i + 1}`).toEqual(initial);
			}
			if (width === 108) expect(host.querySelectorAll('table').length).toBeGreaterThan(1);
		} finally {
			await unmount(component);
			host.remove();
		}
	}
});

test('a standalone HeatMap uses its native hover title without adding a second detail row', async () => {
	const { container } = await render(HeatMap, { props: week });
	container.style.width = '108px';
	const grid = container.querySelector<HTMLElement>('[data-slot=heat-map]')!;
	await expect.poll(() => grid.querySelectorAll('table').length).toBeGreaterThan(1);
	const cell = grid.querySelector<HTMLElement>('td[data-row="0"][data-col="0"]')!;
	const height = grid.offsetHeight;
	await userEvent.hover(cell);
	expect(cell).toHaveAttribute('title', 'AM · Mon · 0');
	expect(cell).toHaveAttribute('data-active');
	expect(grid.querySelector('[data-slot=chart-detail]')).toBeNull();
	expect(grid.offsetHeight).toBe(height);
	await userEvent.unhover(cell);
	cell.focus();
	await userEvent.keyboard('{ArrowRight}');
	expect(grid.querySelector('[data-slot=chart-detail]')).toHaveTextContent('AM · Tue · 1');
});

test('HeatMap fills the host, balances consecutive columns and grows back with the same scale', async () => {
	const { container, rerender } = await render(HeatMap, { props: week });
	const viewport = container.querySelector<HTMLElement>('[data-slot=heat-map-viewport]')!;
	const tables = () => Array.from(viewport.querySelectorAll('table'));
	const counts = () => tables().map((t) => t.querySelectorAll('th[scope=col]').length);
	const tile = () => viewport.querySelector('tbody svg')!.getBoundingClientRect();
	container.style.width = '480px';
	await expect.poll(() => tile().width).toBeGreaterThan(50);
	expect(tile().height).toBeCloseTo(tile().width, 1);
	expect(counts()).toEqual([7]);
	const shade = () =>
		viewport.querySelector('td[data-row="0"][data-col="5"] rect')?.getAttribute('fill-opacity');
	const shadeBefore = shade();
	container.style.width = '168px';
	await expect.poll(counts).toEqual([4, 3]);
	expect(viewport.scrollWidth).toBe(viewport.clientWidth);
	expect(tables().map((t) => t.getAttribute('aria-label'))).toEqual([
		'Activity · Mon–Thu',
		'Activity · Fri–Sun'
	]);
	expect(container.querySelectorAll('[data-slot=heat-map-legend]')).toHaveLength(1);
	expect(shade()).toBe(shadeBefore);
	for (const table of tables()) {
		expect(
			Array.from(table.querySelectorAll('th[scope=row]'), (th) => th.textContent?.trim())
		).toEqual(week.rowLabels);
		expect(table.querySelector('tbody svg')!.getBoundingClientRect().width).toBeCloseTo(
			tile().width,
			0
		);
	}
	expect(
		Array.from(viewport.querySelectorAll('th[scope=col]'), (th) => th.textContent?.trim())
	).toEqual(week.columnLabels);
	expect(viewport.querySelector('td[title="PM · Sun · —"]')).not.toBeNull();
	await rerender({ ...week, wrap: false });
	await expect.poll(counts).toEqual([7]);
	expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth);
	expect(container.scrollWidth).toBe(container.clientWidth);
	await rerender({ ...week, wrap: true });
	container.style.width = '640px';
	await expect.poll(counts).toEqual([7]);
	expect(tile().width).toBeGreaterThan(75);
});

test('explicit HeatMap sizes cap unlabeled cells and density changes recompute the groups', async () => {
	const props = { label: 'Steps', data: [[1, 2, 3, 4, 5, 6]] };
	const { container, rerender } = await render(HeatMap, { props });
	container.style.width = '440px';
	for (const [size, px] of [
		['small', 16],
		['normal', 24],
		['large', 32]
	] as const) {
		await rerender({ ...props, size });
		await expect
			.poll(() => container.querySelector('tbody svg')!.getBoundingClientRect().width)
			.toBeCloseTo(px, 0);
	}
	container.style.width = '166px';
	await rerender({ ...props, size: 'normal', density: 'compact' });
	await expect.poll(() => container.querySelectorAll('table').length).toBe(1);
	await rerender({ ...props, size: 'normal', density: 'comfortable' });
	await expect.poll(() => container.querySelectorAll('table').length).toBe(2);
	expect(container.querySelectorAll('tbody td')).toHaveLength(6);
	expect(Array.from(container.querySelectorAll('th'), (th) => th.textContent?.trim())).toEqual([
		'1',
		'2',
		'3',
		'4',
		'5',
		'6'
	]);
	await rerender({ ...props, data: [] });
	expect(container.querySelectorAll('table')).toHaveLength(1);
	expect(container.querySelectorAll('tbody td')).toHaveLength(0);
});

test('HeatMap keeps the active cell through regrouping and navigates across groups', async () => {
	const { container } = await render(Harness);
	const grid = container.querySelector<HTMLElement>('[data-slot=heat-map]')!;
	const host = grid.parentElement!;
	const focused = () => document.activeElement?.getAttribute('data-col');
	container.querySelector('button')!.focus();
	await tab();
	expect(focused()).toBe('0');
	await userEvent.keyboard('{End}');
	expect(focused()).toBe('1');
	host.style.width = '108px';
	await expect.poll(() => grid.querySelectorAll('table').length).toBe(2);
	await expect.poll(focused).toBe('1');
	expect(grid.querySelectorAll('td[tabindex="0"]')).toHaveLength(1);
	await userEvent.keyboard('{ArrowLeft}');
	expect(focused()).toBe('0');
	grid.dir = 'rtl';
	await userEvent.keyboard('{ArrowLeft}');
	expect(focused()).toBe('1');
	host.style.width = '400px';
	await expect.poll(() => grid.querySelectorAll('table').length).toBe(1);
	await expect.poll(focused).toBe('1');
	const outside = container.querySelector('button')!;
	outside.focus();
	host.style.width = '108px';
	await expect.poll(() => grid.querySelectorAll('table').length).toBe(2);
	expect(document.activeElement).toBe(outside);
});

test('RadialBar uses the whole width, shares it with the legend, then stacks in a narrow parent', async () => {
	const props = { label: 'Goals', data: [{ id: 'a', label: 'Daily activity', value: 42 }] };
	const { container, rerender } = await render(RadialBar, { props });
	const dial = () =>
		container.querySelector('[data-slot=radial-bar-dial]')!.getBoundingClientRect();
	const legend = () =>
		container.querySelector('[data-slot=radial-bar-legend]')!.getBoundingClientRect();
	container.style.width = '550px';
	expect(dial().width).toBeGreaterThan(320);
	expect(legend().left).toBeGreaterThan(dial().right);
	container.style.width = '260px';
	expect(dial().width).toBe(260);
	expect(legend().top).toBeGreaterThan(dial().bottom);
	container.style.width = '520px';
	await rerender({ ...props, showLegend: false });
	expect(dial().width).toBe(520);
	for (const [size, px] of [
		['small', 128],
		['normal', 192],
		['large', 256]
	] as const) {
		await rerender({ ...props, showLegend: false, size });
		expect(dial().width).toBe(px);
	}
});

test('RadialBar leaves room for a label beside a large reading', async () => {
	const { container } = await render(RadialBar, {
		props: {
			label: 'Goals',
			data: [{ id: 'a', label: 'Revenue', value: 123456789012, max: 200000000000 }]
		}
	});
	container.style.width = '132px';
	const meter = container.querySelector<HTMLElement>('[role=meter]')!;
	const label = meter.children[1];
	const number = meter.children[2];
	expect(label.getBoundingClientRect().width).toBeGreaterThan(40);
	expect(label.getBoundingClientRect().right).toBeLessThan(number.getBoundingClientRect().left);
	await expect.poll(() => number.hasAttribute('data-fitted')).toBe(true);
	expect(container.scrollWidth).toBe(container.clientWidth);
});

test('BulletChart wraps the header before a long reading squeezes its label', async () => {
	const { container } = await render(BulletChart, {
		props: { label: 'Revenue this quarter', value: 2500000, target: 3000000, max: 5000000 }
	});
	container.style.width = '140px';
	const root = container.querySelector<HTMLElement>('[data-slot=bullet-chart]')!;
	const label = root.querySelector('span')!.getBoundingClientRect();
	const number = root.querySelector('[data-slot=animated-number]')!.getBoundingClientRect();
	expect(number.top).toBeGreaterThanOrEqual(label.bottom);
	expect(root.clientWidth).toBe(140);
	expect(container.scrollWidth).toBe(140);
});

test('Funnel follows its named container when a theme introduces another size container', async () => {
	const { container } = await render(Funnel, {
		props: {
			label: 'Signup',
			data: [{ id: 'opened', label: 'Opened', value: 42 }],
			theme: { list: { base: '@container w-64' } }
		}
	});
	const root = container.querySelector<HTMLElement>('[data-slot=funnel]')!;
	const stage = root.querySelector('[data-slot=funnel-stage]')!;
	const tracks = () => getComputedStyle(stage).gridTemplateColumns.split(' ').length;
	root.style.width = '560px';
	expect(tracks()).toBe(2);
	root.style.width = '280px';
	expect(tracks()).toBe(1);
});
