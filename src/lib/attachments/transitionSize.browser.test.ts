// The box is read once per painted frame, so a jump that lasts a single frame shows up here.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { ComponentProps } from 'svelte';
import TransitionSizeHarness from './TransitionSizeHarness.test.svelte';

type Props = ComponentProps<typeof TransitionSizeHarness>;

const box = () => document.querySelector<HTMLElement>('[data-testid="box"]')!;
const content = () => document.querySelector<HTMLElement>('[data-testid="content"]')!;
const height = () => box().getBoundingClientRect().height;
const switchContent = () => document.querySelector('button')!.click();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reads a value after each paint for `ms`, from the first paint that follows `act`. */
const film = <T>(act: () => unknown, read: () => T, ms = 320, inFrame = false) =>
	new Promise<T[]>((resolve) => {
		const frames: T[] = [];
		const painted = new MessageChannel();
		const start = performance.now();
		const next = () => painted.port2.postMessage(null);
		painted.port1.onmessage = () => {
			frames.push(read());
			if (performance.now() - start > ms) resolve(frames);
			else requestAnimationFrame(next);
		};
		if (inFrame) {
			requestAnimationFrame(() => {
				act();
				next();
			});
		} else {
			requestAnimationFrame(next);
			act();
		}
	});

const mount = async (props: Props = {}) => {
	const view = await render(TransitionSizeHarness, props);
	await wait(60);
	return view;
};

/** Every frame lies between the two sizes, never goes back, and the last ones are at the end. */
const expectTravel = (frames: number[], from: number, to: number) => {
	const sign = Math.sign(to - from);
	expect(Math.abs(frames[0] - from)).toBeLessThan(Math.abs(to - from) * 0.25);
	frames.forEach((value, index) => {
		if (index > 0) expect((value - frames[index - 1]) * sign).toBeGreaterThanOrEqual(-0.1);
	});
	expect(frames.some((value) => (value - from) * sign > 5 && (to - value) * sign > 5)).toBe(true);
	expect(frames.at(-1)).toBeCloseTo(to, 0);
};

describe('transitionSize', () => {
	const errors: string[] = [];
	const onError = (event: ErrorEvent) => errors.push(event.message);
	beforeEach(() => {
		errors.length = 0;
		window.addEventListener('error', onError);
	});
	afterEach(() => {
		window.removeEventListener('error', onError);
		// "ResizeObserver loop completed with undelivered notifications" would reach the app's logs.
		expect(errors).toEqual([]);
	});

	test('travels from one content to the next and back, without a frame at the wrong size', async () => {
		await mount();
		expect(height()).toBe(80);
		expectTravel(await film(switchContent, height), 80, 240);
		expectTravel(await film(switchContent, height), 240, 80);
	});

	test('a change made while a frame is being prepared is caught before it is painted', async () => {
		await mount();
		const grow = () => {
			const added = document.createElement('div');
			added.style.height = '160px';
			box().append(added);
		};
		expectTravel(await film(grow, height, 320, true), 80, 240);
	});

	test('steps swapped with the hidden attribute travel too', async () => {
		await mount({ mode: 'hidden' });
		expectTravel(await film(switchContent, height), 80, 240);
	});

	test('honours content-box sizing', async () => {
		await mount({ style: 'box-sizing: content-box; padding: 20px' });
		expectTravel(await film(switchContent, height), 120, 280);
	});

	test('is not misled by a transform on an ancestor', async () => {
		await mount({ outer: 'transform: scale(0.5)' });
		expectTravel(await film(switchContent, height), 40, 120);
	});

	test('a change half-way starts from the size on screen', async () => {
		await mount({ options: { duration: 400 } });
		switchContent();
		await wait(200);
		const before = height();
		expect(before).toBeGreaterThan(90);
		const frames = await film(switchContent, height, 520);
		expect(Math.abs(frames[0] - before)).toBeLessThan(40);
		expect(Math.max(...frames)).toBeLessThan(240);
		expect(frames.at(-1)).toBeCloseTo(80, 0);
	});

	test('a change that keeps the target does not restart the travel', async () => {
		await mount({ options: { duration: 400 } });
		const animation = () => box().getAnimations()[0];
		switchContent();
		await expect.poll(() => Number(animation()?.currentTime ?? 0)).toBeGreaterThan(120);
		document.querySelector('[data-testid="note"]')!.setAttribute('class', 'changed');
		await Promise.resolve();
		expect(Number(animation().currentTime)).toBeGreaterThan(120);
	});

	test('an option that changes with the content does not lose the travel', async () => {
		const view = await mount({ options: { duration: 150 } });
		const both = () => {
			switchContent();
			void view.rerender({ options: { duration: 250 } });
		};
		expectTravel(await film(both, height, 420), 80, 240);
	});

	test('a size that changes on its own is followed at once', async () => {
		await mount({ mode: 'style' });
		const frames = await film(switchContent, height, 100);
		expect(frames.every((value) => value === 240)).toBe(true);
		expect(box().getAnimations()).toHaveLength(0);
	});

	test('cuts the content only while it moves, and only at the edges that move', async () => {
		await mount({ options: { duration: 5000 } });
		switchContent();
		await expect.poll(() => box().getAnimations().length).toBe(1);
		expect(getComputedStyle(box()).overflowY).toBe('clip');
		expect(getComputedStyle(box()).overflowX).toBe('visible');
		box().getAnimations()[0].finish();
		await expect.poll(() => getComputedStyle(box()).overflowY).toBe('visible');
		expect(box().style.overflowY).toBe('');
		expect(height()).toBe(240);
	});

	test('a box that scrolls keeps its scroll position', async () => {
		await mount({
			options: { duration: 100 },
			style: 'overflow: auto; max-height: 200px',
			startSecond: true
		});
		box().scrollTop = 30;
		const added = document.createElement('p');
		added.textContent = 'More';
		box().append(added);
		await wait(160);
		expect(box().scrollTop).toBe(30);
		switchContent();
		await wait(30);
		expect(getComputedStyle(box()).overflowY).toBe('hidden');
		await expect.poll(() => getComputedStyle(box()).overflowY).toBe('auto');
	});

	test("axis 'both' animates the width and holds the content at its final width", async () => {
		await mount({
			options: { duration: 400, axis: 'both' },
			style: 'display: inline-block'
		});
		const width = () => box().getBoundingClientRect().width;
		const widths: number[] = [];
		const frames = await film(
			switchContent,
			() => {
				widths.push(content().getBoundingClientRect().width);
				return width();
			},
			520
		);
		expectTravel(frames, 120, 300);
		expect(new Set(widths)).toEqual(new Set([300]));
		expect(content().style.flexShrink).toBe('');
	});

	test.each([
		['a centred row', 'display: inline-flex; justify-content: center; align-items: center'],
		['a centred column', 'display: inline-flex; flex-direction: column; place-items: center'],
		['a centred grid', 'display: inline-grid; place-items: center; place-content: center']
	])('%s keeps the start of its content in the box as it grows', async (_, style) => {
		await mount({ options: { axis: 'both' }, style });
		const cut = () => {
			const [outer, inner] = [box(), content()].map((node) => node.getBoundingClientRect());
			return Math.max(outer.left - inner.left, outer.top - inner.top);
		};
		const frames = await film(switchContent, cut);
		expect(Math.max(...frames)).toBeLessThanOrEqual(0.5);
		expect(box().getAttribute('style')).not.toContain('safe');
	});

	test.each([
		['reduced motion', { reduceMotion: true }],
		['a duration of 0', { options: { duration: 0 } }],
		['enabled: false', { options: { enabled: () => false } }]
	] as [string, Props][])('%s takes the new size at once', async (_, props) => {
		await mount(props);
		const frames = await film(switchContent, height, 100);
		expect(frames.every((value) => value === 240)).toBe(true);
	});

	test('a box shown after its content changed does not grow from nothing', async () => {
		await mount({ outer: 'display: none' });
		switchContent();
		await wait(30);
		const show = () => box().parentElement!.removeAttribute('style');
		const frames = await film(show, height, 100);
		expect(frames.every((value) => value === 240)).toBe(true);
	});

	test('removing it mid-way leaves the element as it was', async () => {
		const view = await mount({ options: { duration: 5000, axis: 'both' } });
		switchContent();
		await expect.poll(() => box().getAnimations().length).toBe(1);
		const [node, child] = [box(), content()];
		await view.unmount();
		expect(node.getAnimations()).toHaveLength(0);
		expect(node.style.overflow).toBe('');
		expect(child.style.width).toBe('300px');
		expect(child.style.flexShrink).toBe('');
	});
});
