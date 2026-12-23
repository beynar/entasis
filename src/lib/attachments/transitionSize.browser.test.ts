// A travel is judged without a clock: the box must be back at its old size in the microtasks after a
// change, before anything can be painted, and its animation is then moved by hand.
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

/** Lets the change reach the page and the attachment, but no frame. */
const beforePaint = async () => {
	for (let turn = 0; turn < 20; turn++) await Promise.resolve();
};
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Reads a value after each of the next paints that follow `act`. */
const film = async <T>(act: () => unknown, read: () => T, count = 8) => {
	const frames: T[] = [];
	act();
	for (let frame = 0; frame < count; frame++) {
		await nextFrame();
		await wait(0);
		frames.push(read());
	}
	return frames;
};

const mount = async (props: Props = {}) => {
	const view = await render(TransitionSizeHarness, props);
	await wait(60);
	return view;
};

/** Plays `act` and holds the box at the start of its travel. */
const holdTravel = async (act: () => unknown) => {
	act();
	await beforePaint();
	const [animation] = box().getAnimations();
	expect(animation).toBeDefined();
	animation.pause();
	return animation;
};
/** Ends the travel; the event comes with the next frame, after the attachment has heard it. */
const finish = (animation: Animation) =>
	new Promise((resolve) => {
		animation.addEventListener('finish', resolve);
		animation.finish();
	});

/** Plays `act` and follows the box from `from` to `to`; `during` runs with the box half-way. */
const expectTravel = async (
	act: () => unknown,
	from: number,
	to: number,
	{ read = height, during }: { read?: () => number; during?: () => void } = {}
) => {
	const animation = await holdTravel(act);
	const duration = Number(animation.effect!.getComputedTiming().duration);
	animation.currentTime = 0;
	expect(Math.abs(read() - from)).toBeLessThan(1);
	// The standard easing is about half-way at half-time.
	animation.currentTime = duration / 2;
	expect(Math.abs(read() - (from + to) / 2)).toBeLessThan(Math.abs(to - from) * 0.05);
	during?.();
	await finish(animation);
	expect(read()).toBeCloseTo(to, 0);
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
		await expectTravel(switchContent, 80, 240);
		await expectTravel(switchContent, 240, 80);
	});

	test('a change made while a frame is being prepared is caught before it is painted', async () => {
		await mount();
		const grow = () => {
			const added = document.createElement('div');
			added.style.height = '160px';
			box().append(added);
		};
		await nextFrame();
		await expectTravel(grow, 80, 240);
	});

	test('steps swapped with the hidden attribute travel too', async () => {
		await mount({ mode: 'hidden' });
		await expectTravel(switchContent, 80, 240);
	});

	test('honours content-box sizing', async () => {
		await mount({ style: 'box-sizing: content-box; padding: 20px' });
		await expectTravel(switchContent, 120, 280);
	});

	test('is not misled by a transform on an ancestor', async () => {
		await mount({ outer: 'transform: scale(0.5)' });
		await expectTravel(switchContent, 40, 120);
	});

	test('a change half-way starts from the size on screen', async () => {
		await mount({ options: { duration: 400 } });
		(await holdTravel(switchContent)).currentTime = 200;
		await expectTravel(switchContent, height(), 80);
	});

	test('a change that keeps the target does not restart the travel', async () => {
		await mount({ options: { duration: 400 } });
		(await holdTravel(switchContent)).currentTime = 200;
		document.querySelector('[data-testid="note"]')!.setAttribute('class', 'changed');
		await beforePaint();
		expect(Number(box().getAnimations()[0].currentTime)).toBeGreaterThanOrEqual(200);
	});

	test('an option that changes with the content does not lose the travel', async () => {
		const view = await mount({ options: { duration: 150 } });
		const both = () => {
			switchContent();
			void view.rerender({ options: { duration: 250 } });
		};
		await expectTravel(both, 80, 240);
	});

	test('a size that changes on its own is followed at once', async () => {
		await mount({ mode: 'style' });
		const frames = await film(switchContent, height);
		expect(frames.every((value) => value === 240)).toBe(true);
		expect(box().getAnimations()).toHaveLength(0);
	});

	test('cuts the content only while it moves, and only at the edges that move', async () => {
		await mount();
		const animation = await holdTravel(switchContent);
		expect(getComputedStyle(box()).overflowY).toBe('clip');
		expect(getComputedStyle(box()).overflowX).toBe('visible');
		await finish(animation);
		expect(getComputedStyle(box()).overflowY).toBe('visible');
		expect(box().style.overflowY).toBe('');
		expect(height()).toBe(240);
	});

	test('a box that scrolls keeps its scroll position', async () => {
		await mount({ style: 'overflow: auto; max-height: 200px', startSecond: true });
		box().scrollTop = 30;
		const note = document.createElement('p');
		note.textContent = 'More';
		box().append(note);
		await nextFrame();
		expect(box().scrollTop).toBe(30);
		const animation = await holdTravel(switchContent);
		expect(getComputedStyle(box()).overflowY).toBe('hidden');
		await finish(animation);
		expect(getComputedStyle(box()).overflowY).toBe('auto');
	});

	test("axis 'both' animates the width and holds the content at its final width", async () => {
		await mount({
			options: { duration: 400, axis: 'both' },
			style: 'display: inline-block'
		});
		await expectTravel(switchContent, 120, 300, {
			read: () => box().getBoundingClientRect().width,
			during: () => expect(content().getBoundingClientRect().width).toBe(300)
		});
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
		const animation = await holdTravel(switchContent);
		for (const time of [0, 60, 100, 140]) {
			animation.currentTime = time;
			expect(cut()).toBeLessThanOrEqual(0.5);
		}
		await finish(animation);
		expect(box().getAttribute('style')).not.toContain('safe');
	});

	test.each([
		['reduced motion', { reduceMotion: true }],
		['a duration of 0', { options: { duration: 0 } }],
		['enabled: false', { options: { enabled: () => false } }]
	] as [string, Props][])('%s takes the new size at once', async (_, props) => {
		await mount(props);
		const frames = await film(switchContent, height);
		expect(frames.every((value) => value === 240)).toBe(true);
	});

	test('a box shown after its content changed does not grow from nothing', async () => {
		await mount({ outer: 'display: none' });
		switchContent();
		await wait(30);
		const show = () => box().parentElement!.removeAttribute('style');
		const frames = await film(show, height);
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
