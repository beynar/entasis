// What the review of charts, maps and display components found, each in the state it broke in.
import '../../app.css';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { MapLibreMap } from '$lib/components/Map/maplibre-types.js';
import Harness from './DisplayReviewHarness.test.svelte';
import { downloadRaster } from './QRCode/qrCode.utils.js';

const cobe = vi.hoisted(() => ({
	updates: [] as Record<string, unknown>[],
	options: undefined as Record<string, unknown> | undefined
}));
vi.mock('cobe', () => ({
	default: (_canvas: HTMLCanvasElement, options: Record<string, unknown>) => {
		cobe.options = options;
		return {
			update: (state: Record<string, unknown>) => cobe.updates.push(state),
			destroy: () => {}
		};
	}
}));
beforeEach(() => {
	cobe.updates.length = 0;
	cobe.options = undefined;
});
afterEach(() => vi.restoreAllMocks());

describe('Meter', () => {
	test('takes a segment added after it is on screen, with its label below', async () => {
		const { container, rerender } = await render(Harness, {
			props: { scenario: 'meter', steps: [20] }
		});
		await rerender({ steps: [20, 30] });
		const meters = container.querySelectorAll('[role="meter"]');
		expect(meters).toHaveLength(2);
		expect(meters[1]).toHaveStyle({ width: '30%' });
		const track = meters[0].parentElement!;
		expect(parseFloat(getComputedStyle(track).marginBottom)).toBeGreaterThan(0);
		expect(getComputedStyle(track).marginTop).toBe('0px');
	});
});

describe('Card with a link', () => {
	beforeEach(() => history.replaceState(null, '', location.pathname + location.search));

	test('the controls inside keep their own action, and the card its link', async () => {
		await render(Harness, { props: { scenario: 'card' } });
		const card = document.querySelector<HTMLAnchorElement>('[data-slot="card"]')!;
		await userEvent.click(page.getByRole('checkbox'));
		await expect.element(page.getByText('true 0')).toBeVisible();
		await userEvent.click(page.getByText('Pick'));
		await expect.element(page.getByText('false 0')).toBeVisible();
		await userEvent.click(page.getByRole('button', { name: 'Send' }));
		await expect.element(page.getByText('false 1')).toBeVisible();
		expect(location.hash).toBe('');
		await expect.poll(() => card.getAttribute('href')).toBe('#card');
		await userEvent.click(page.getByText('Text', { exact: true }));
		await expect.poll(() => location.hash).toBe('#card');
	});
});

test('Alert: a disabled one cannot be closed', async () => {
	await render(Harness, { props: { scenario: 'alert' } });
	await expect.element(page.getByRole('button')).toBeDisabled();
});

test('Marquee: read right to left, it never leaves a gap', async () => {
	const { container } = await render(Harness, { props: { scenario: 'marquee' } });
	const root = container.querySelector<HTMLElement>('[data-slot="marquee"]')!;
	const box = root.getBoundingClientRect();
	const copies = [...root.querySelectorAll<HTMLElement>('[data-slot="marquee-copy"]')];
	const gap = parseFloat(getComputedStyle(root).columnGap) || 0;
	for (const progress of [0, 0.5, 0.99]) {
		for (const copy of copies) {
			for (const animation of copy.getAnimations()) {
				animation.pause();
				animation.currentTime = 20_000 * progress;
			}
		}
		const edges = copies.map((copy) => copy.getBoundingClientRect());
		expect(Math.min(...edges.map(({ left }) => left))).toBeLessThanOrEqual(box.left + gap + 1);
		expect(Math.max(...edges.map(({ right }) => right))).toBeGreaterThanOrEqual(
			box.right - gap - 1
		);
	}
});

describe('Chart', () => {
	test('its own words follow the language', async () => {
		const { container } = await render(Harness, { props: { scenario: 'chart' } });
		await expect
			.poll(() => container.querySelector('[data-chart-brush]')?.outerHTML ?? '')
			.toContain('Plage de zoom du graphique');
	});

	test('marks that lose their color per group take the legend with them', async () => {
		const { rerender } = await render(Harness, { props: { scenario: 'chart' } });
		const entry = page.getByRole('button', { name: 'First' });
		await expect.element(entry).toBeVisible();
		await rerender({ colored: false });
		await expect.poll(() => entry.elements().length).toBe(0);
		await rerender({ colored: true });
		await expect.element(entry).toBeVisible();
	});

	test('a legend taken away, or left without rows, leaves no buttons behind', async () => {
		const { rerender } = await render(Harness, { props: { scenario: 'chart' } });
		const first = page.getByRole('button', { name: 'First' });
		await expect.element(first).toBeVisible();
		await rerender({ legend: false });
		await expect.element(first).not.toBeInTheDocument();
		await rerender({ legend: true });
		await expect.element(first).toBeVisible();
		await rerender({ rows: [] });
		await expect.element(first).not.toBeInTheDocument();
	});
});

describe('QRCode', () => {
	const logo =
		'data:image/svg+xml,' +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="red"/></svg>'
		);

	test('a JPEG keeps a white ground, and the logo where the code shows it', async () => {
		let saved = '';
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement
		) {
			saved = this.href;
		});
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svg.setAttribute('viewBox', '0 0 20 20');
		downloadRaster({
			svg,
			fileSize: 200,
			fileName: 'code',
			fileFormat: 'jpeg',
			imageSettings: { src: logo, width: 40, height: 20 },
			calculatedImageSettings: { x: 0, y: 0, w: 4, h: 2, opacity: 1, excavation: null },
			numCells: 20,
			margin: 2
		} as Parameters<typeof downloadRaster>[0]);
		await expect.poll(() => saved).toMatch(/^data:image\/jpeg/);

		const picture = new Image();
		picture.src = saved;
		await picture.decode();
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 200;
		const context = canvas.getContext('2d')!;
		context.drawImage(picture, 0, 0);
		const at = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data.slice(0, 3)];
		const isRed = ([red, green]: number[]) => red > 200 && green < 80;
		expect(at(100, 100).every((channel) => channel > 250)).toBe(true);
		expect(isRed(at(40, 30))).toBe(true);
		expect(isRed(at(40, 50))).toBe(false);
	});
});

describe('Globe', () => {
	const last = (key: string) => cobe.updates.findLast((update) => key in update)?.[key] as number;

	test('takes the props that change, and its size', async () => {
		const { rerender, container } = await render(Harness, {
			props: { scenario: 'globe', globe: { scale: 1, class: 'size-[200px]' } }
		});
		await expect.poll(() => cobe.options?.width).toBe(200);
		const markers = [{ location: [1, 2] as [number, number], size: 0.1 }];
		await rerender({ globe: { scale: 1.4, markers, class: 'size-[320px]' } });
		await expect.poll(() => last('scale')).toBe(1.4);
		await expect.poll(() => last('width')).toBe(320);
		expect(last('markers')).toEqual(markers);
		expect(container.querySelector('canvas')).not.toBeNull();
	});

	test('says nothing once it is gone', async () => {
		const onReady = vi.fn();
		const { unmount } = await render(Harness, {
			props: { scenario: 'globe', globe: { onReady, class: 'size-[200px]' } }
		});
		await unmount();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(onReady).not.toHaveBeenCalled();
	});

	test('draws while it turns, not at rest nor out of view', async () => {
		const pause = () => new Promise((resolve) => setTimeout(resolve, 200));
		const drawn = async () => {
			const before = cobe.updates.length;
			await pause();
			return cobe.updates.length - before;
		};
		const { rerender, container } = await render(Harness, {
			props: { scenario: 'globe', globe: { class: 'size-[200px]' } }
		});
		await expect.poll(drawn).toBeGreaterThan(2);
		const canvas = container.querySelector('canvas')!;
		canvas.style.marginTop = '300vh';
		await expect.poll(drawn).toBe(0);
		canvas.style.marginTop = '';
		await expect.poll(drawn).toBeGreaterThan(2);
		await rerender({ globe: { autoRotate: 0, class: 'size-[200px]' } });
		await expect.poll(drawn).toBe(0);
	});

	test('faces the coordinate asked for, also after it was dragged', async () => {
		const { container } = await render(Harness, {
			props: { scenario: 'globe', globe: { autoRotate: 0, class: 'size-[200px]' } }
		});
		const canvas = container.querySelector('canvas')!;
		const send = (type: string, x: number, y: number, target: EventTarget = canvas) =>
			target.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					isPrimary: true,
					button: 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX: x,
					clientY: y
				})
			);
		send('pointerdown', 50, 50);
		send('pointermove', 120, 90);
		await expect.poll(() => Math.abs(last('phi'))).toBeGreaterThan(0.5);
		send('pointerup', 120, 90);
		await userEvent.click(page.getByRole('button', { name: 'Go' }));
		const turn = Math.PI * 2;
		// Longitude 90° faces the viewer at φ = π.
		await expect
			.poll(() => Math.abs((((last('phi') - Math.PI) % turn) + turn) % turn), { timeout: 5000 })
			.toSatisfy((distance: number) => Math.min(distance, turn - distance) < 0.02);
		await expect.poll(() => Math.abs(last('theta'))).toBeLessThan(0.02);
	});
});

describe('Map viewport', () => {
	const fakeMap = () => {
		const calls: [string, unknown][] = [];
		const map = new Proxy(
			{},
			{ get: (_, name: string) => (value: unknown) => void calls.push([name, value]) }
		) as MapLibreMap;
		return { map, calls };
	};

	test('the zoom limits apply also when the map follows bounds', async () => {
		const { map, calls } = fakeMap();
		const bounds: [number, number, number, number] = [0, 0, 1, 1];
		const { rerender } = await render(Harness, {
			props: { scenario: 'viewport', viewport: { map, center: [0, 0], bounds } }
		});
		await rerender({ viewport: { map, center: [0, 0], bounds, minZoom: 4 } });
		expect(calls).toContainEqual(['setMinZoom', 4]);
	});

	test('the view the markers set stays until the center changes', async () => {
		const { map, calls } = fakeMap();
		const markerBounds: [number, number, number, number] = [0, 0, 1, 1];
		const { rerender } = await render(Harness, {
			props: { scenario: 'viewport', viewport: { map, center: [0, 0], markerBounds } }
		});
		expect(calls.map(([name]) => name)).toEqual(['fitBounds']);
		await rerender({ viewport: { map, center: [0, 0], markerBounds } });
		expect(calls.map(([name]) => name)).toEqual(['fitBounds']);
		await rerender({ viewport: { map, center: [5, 5], markerBounds } });
		expect(calls.slice(1)).toEqual([['setCenter', [5, 5]]]);
	});
});
