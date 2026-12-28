// `morph` (Chromium and WebKit): the reference turns into the panel and back. The first frame is
// the reference as painted, the last one the panel, nothing around it moves, the contents follow
// the side the panel opens on, and a change of mind starts from what is on screen.
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { animationsSettled, nextFrame } from '$lib/testing/browser.test-helper.js';
import { pairShadows } from './popover.morph.js';
import PopoverMorphHarness from './PopoverMorphHarness.test.svelte';

type Props = NonNullable<Parameters<typeof PopoverMorphHarness>[1]>;
const mount = (props: Partial<Props> = {}) =>
	render(PopoverMorphHarness, { props: props as Props });

const trigger = () => document.querySelector<HTMLElement>('[data-testid="trigger"]')!;
const panel = () => document.querySelector<HTMLElement>('[data-side]');
/** The surface and the ghost of the trigger, in this order, while they play. */
const layers = () =>
	[...(panel()?.parentElement?.children ?? [])].filter(
		(node): node is HTMLElement => node !== panel() && node instanceof HTMLElement
	);
/** The copied content, the part of the ghost that slides. */
const content = () => layers()[1].lastElementChild!;
const box = (element: Element) => {
	const { left, top, right, bottom } = element.getBoundingClientRect();
	return { left, top, right, bottom };
};
const near = (actual: ReturnType<typeof box>, expected: ReturnType<typeof box>, slack = 0.5) => {
	for (const side of ['left', 'top', 'right', 'bottom'] as const)
		expect(Math.abs(actual[side] - expected[side]), side).toBeLessThanOrEqual(slack);
};
const shift = (element: Element) => {
	const [x = 0, y = 0] = getComputedStyle(element).translate.split(' ').map(parseFloat);
	return { x: x || 0, y };
};

/** The red, green, blue and alpha of a colour, whatever space the engine writes it in. */
const rgba = (color: string) => {
	const context = document.createElement('canvas').getContext('2d')!;
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
	return [...context.getImageData(0, 0, 1, 1).data];
};
const background = (element: Element) => rgba(getComputedStyle(element).backgroundColor);
/** Whether two colours look the same. */
const same = (a: number[], b: number[]) => a.every((value, at) => Math.abs(value - b[at]) < 3);
const RED = [200, 30, 30, 255];
/** What a box of `color` inside the ghost covers. */
const paintOf = (color: number[]) =>
	[...layers()[1].querySelectorAll('*')].find((node) => same(background(node), color));

/** The page's own animations: everything the morph plays, but not a press or hover transition. */
const morphs = () =>
	document
		.getAnimations()
		.filter((animation) => (animation.effect?.getComputedTiming().duration as number) > 40);
/** Resolves with the morph paused in the first frame that shows it, before it can end. */
const held = () =>
	new Promise<void>((resolve) => {
		const look = () => {
			if (layers().length !== 2) return requestAnimationFrame(look);
			for (const animation of morphs()) animation.pause();
			resolve();
		};
		requestAnimationFrame(look);
	});
/** Runs `act` and holds the morph it starts at `progress` of its duration. */
const freeze = async (act: () => unknown, progress: number) => {
	const started = held();
	await act();
	await started;
	for (const animation of morphs()) {
		animation.pause();
		const { endTime } = animation.effect!.getComputedTiming();
		animation.currentTime = Math.min(progress * 200, (endTime as number) - 0.01);
	}
	await nextFrame();
};
const resume = async () => {
	for (const animation of morphs()) animation.play();
	await animationsSettled();
};
const press = () => trigger().click();
const opened = async () => {
	press();
	await expect.poll(() => panel()?.hasAttribute('data-entering') === false).toBe(true);
	await expect.poll(() => layers().length).toBe(0);
};

// The morph is fetched when a popover asks for it; these tests open one in the same breath.
beforeAll(async () => {
	mount();
	await import('./popover.morph.js');
	await nextFrame();
});

describe('the two ends', () => {
	test('it starts from the painted box of the trigger and lands on the panel', async () => {
		mount();
		// Its background stops inside its transparent border: that box is what the eye sees.
		const seen = box(trigger());
		const painted = {
			left: seen.left + 2,
			top: seen.top + 2,
			right: seen.right - 2,
			bottom: seen.bottom - 2
		};
		await freeze(press, 0);
		const [surface, ghost] = layers();
		near(box(surface), painted);
		const start = getComputedStyle(surface);
		// The copy is painted as the trigger, over a surface that has the panel's colour already.
		near(box(paintOf(RED)!), seen);
		expect(same(background(surface), RED)).toBe(false);
		// A pill keeps the radius it is drawn with, not the `9999px` it is written with.
		expect(parseFloat(start.borderTopLeftRadius)).toBeCloseTo(18, 0);
		expect(getComputedStyle(trigger()).opacity).toBe('0');
		expect(getComputedStyle(ghost).opacity).toBe('1');
		near(box(ghost.querySelector('span')!), box(document.querySelector('#label')!));

		for (const animation of morphs()) animation.currentTime = 199.99;
		await nextFrame();
		near(box(surface), box(panel()!));
		await resume();
		await expect.poll(layers).toEqual([]);
		// The panel paints itself again, with nothing left of the morph on it.
		const rest = getComputedStyle(panel()!);
		expect(rest.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
		expect(rest.clipPath).toBe('none');
		expect(rest.opacity).toBe('1');
		expect(getComputedStyle(trigger()).opacity).toBe('0');
	});

	test('closing plays them the other way and gives the trigger back', async () => {
		const onAfterClose = vi.fn();
		mount({ onAfterClose });
		await opened();
		const full = box(panel()!);
		await freeze(() => userEvent.keyboard('{Escape}'), 0);
		near(box(layers()[0]), full);
		for (const animation of morphs()) animation.currentTime = 199.99;
		await nextFrame();
		const seen = box(trigger());
		near(box(layers()[0]), {
			left: seen.left + 2,
			top: seen.top + 2,
			right: seen.right - 2,
			bottom: seen.bottom - 2
		});
		near(box(paintOf(RED)!), seen);
		expect(+getComputedStyle(layers()[1]).opacity).toBeCloseTo(1, 1);
		await resume();
		await expect.poll(panel).toBeNull();
		expect(onAfterClose).toHaveBeenCalledTimes(1);
		await animationsSettled();
		expect(getComputedStyle(trigger()).opacity).toBe('1');
		expect(trigger().style.transition).toContain('background-color');
	});

	test('the trigger is measured again on the way back', async () => {
		const { rerender } = await mount();
		await opened();
		await rerender({ width: 180, label: 'Another' });
		await freeze(() => userEvent.keyboard('{Escape}'), 0.999);
		expect(box(layers()[0]).right - box(layers()[0]).left).toBeCloseTo(176, 0);
		expect(layers()[1].textContent?.trim()).toBe('Another');
		await resume();
	});
});

describe('the colours', () => {
	const moments = [0, 0.1, 0.2, 0.35, 0.5, 0.75, 0.99];
	const seek = async (progress: number, duration: number) => {
		for (const animation of morphs()) animation.currentTime = progress * duration;
		await nextFrame();
		await nextFrame();
	};

	test('the colour of the trigger never spreads: it fades where the trigger is', async () => {
		const { rerender } = await mount();
		await opened();
		const own = background(panel()!);
		await rerender({ duration: 4000 });
		await freeze(() => userEvent.keyboard('{Escape}'), 0);
		const seen = box(trigger());
		const check = () => {
			expect(same(background(layers()[0]), own)).toBe(true);
			near(box(paintOf(RED)!), seen);
		};
		for (const moment of moments) {
			await seek(moment, 4000);
			check();
		}
		await resume();
		await expect.poll(panel).toBeNull();
		await freeze(press, 0);
		for (const moment of moments) {
			await seek(moment, 4000);
			check();
		}
		await rerender({ duration: 200 });
	});

	test('the text of a painted trigger slides no further than its paint', async () => {
		mount();
		await freeze(press, 0.44);
		const [paint, text] = [box(paintOf(RED)!), box(content().querySelector('span')!)];
		expect(shift(content()).y).toBeGreaterThan(2);
		expect(text.bottom).toBeLessThanOrEqual(paint.bottom + 0.5);
		await resume();
	});

	test('a focus ring stays around the copy of the trigger', async () => {
		mount({ ring: true });
		await freeze(press, 0);
		expect(getComputedStyle(layers()[0]).boxShadow).not.toContain('0px 0px 0px 3px');
		expect(getComputedStyle(paintOf(RED)!).boxShadow).toContain('0px 0px 0px 3px');
		// Three pixels from the border, itself two from the surface.
		expect(getComputedStyle(layers()[1]).clipPath).toMatch(/inset\(-3px/);
		await resume();
	});

	describe('behind a trigger one sees through', () => {
		test('the page is copied, and fades with it', async () => {
			mount({ bare: true, page: 'rgb(20, 90, 60)' });
			await freeze(press, 0);
			expect(background(layers()[0])[3]).toBe(255);
			const seen = box(trigger());
			near(box(paintOf([20, 90, 60, 255])!), {
				left: seen.left + 2,
				top: seen.top + 2,
				right: seen.right - 2,
				bottom: seen.bottom - 2
			});
			await resume();
		});

		// A picture beside the trigger's ancestors cannot be copied: the surface comes in early and
		// goes late, while it is about the size of the trigger.
		const filled = () => background(layers()[0])[3] / 255;
		test.each([
			[0, 0],
			[0.4, 1]
		])('a picture: filled before it spreads over its neighbours: %s in', async (at, alpha) => {
			mount({ bare: true, picture: true });
			await freeze(press, at);
			expect(filled()).toBeCloseTo(alpha, 1);
			await resume();
		});
		test.each([
			[0.5, 1],
			[1, 0]
		])('a picture: emptied once it is back to its size: %s out', async (at, alpha) => {
			mount({ bare: true, picture: true });
			await opened();
			await freeze(() => userEvent.keyboard('{Escape}'), at);
			expect(filled()).toBeCloseTo(alpha, 1);
			await resume();
		});
	});
});

describe('the page around it', () => {
	test('nothing moves while it opens, stays open and closes', async () => {
		mount();
		const parts = ['before', 'trigger', 'after'].map((id) =>
			document.querySelector(`[data-testid="${id}"]`)!
		);
		const places = () => JSON.stringify([parts.map(box), document.documentElement.scrollWidth]);
		const resting = places();
		press();
		for (let frame = 0; frame < 20; frame += 1) {
			await nextFrame();
			expect(places()).toBe(resting);
		}
		await expect.poll(() => layers().length).toBe(0);
		await userEvent.keyboard('{Escape}');
		for (let frame = 0; frame < 20; frame += 1) {
			await nextFrame();
			expect(places()).toBe(resting);
		}
		await expect.poll(panel).toBeNull();
	});

	test('the copy is out of reach: inert, hidden and without the ids it was made from', async () => {
		mount();
		await freeze(press, 0.3);
		for (const layer of layers()) {
			expect(layer.inert).toBe(true);
			expect(layer.getAttribute('aria-hidden')).toBe('true');
			expect(layer.querySelector('[id], [name], [data-testid]')).toBeNull();
		}
		await expect.element(page.getByText('Open', { exact: true }).first()).toBeInTheDocument();
		expect(document.querySelectorAll('#label')).toHaveLength(1);
		await resume();
	});
});

describe('the contents follow the side', () => {
	test.each([
		['bottom-start', 'bottom', { x: 0, y: 1 }],
		['top-start', 'top', { x: 0, y: -1 }],
		['right-start', 'right', { x: 1, y: 0 }],
		['left-start', 'left', { x: -1, y: 0 }]
	] as const)('%s', async (position, side, way) => {
		mount({ position, top: 260, left: 260 });
		await freeze(press, 0.5);
		expect(panel()!.dataset.side).toBe(side);
		// The panel comes from the trigger's side, the copy leaves toward the panel's.
		for (const [element, sign] of [
			[content(), 1],
			[panel()!, -1]
		] as const) {
			const { x, y } = shift(element);
			expect(Math.sign(Math.round(x))).toBe(way.x * sign || 0);
			expect(Math.sign(Math.round(y))).toBe(way.y * sign || 0);
		}
		await resume();
	});

	test('it opens over the trigger, from the edge its placement names', async () => {
		mount();
		await opened();
		const [open, from] = [box(panel()!), box(trigger())];
		expect(Math.abs(open.top - from.top)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(open.left - from.left)).toBeLessThanOrEqual(0.5);
	});

	test('without room below it flips, and the contents with it', async () => {
		mount({ top: window.innerHeight - 90 });
		await freeze(press, 0.5);
		expect(panel()!.dataset.side).toBe('top');
		expect(shift(content()).y).toBeLessThan(0);
		expect(shift(panel()!).y).toBeGreaterThan(0);
		await resume();
		expect(Math.abs(box(panel()!).bottom - box(trigger()).bottom)).toBeLessThanOrEqual(0.5);
	});

	test('directedTransition={false} leaves the fade alone', async () => {
		mount({ directedTransition: false });
		await freeze(press, 0.25);
		expect(shift(panel()!)).toEqual({ x: 0, y: 0 });
		expect(+getComputedStyle(layers()[1]).opacity).toBeLessThan(1);
		await resume();
	});

	test('the panel is never narrower than the trigger', async () => {
		mount({ kind: 'menu', width: 300 });
		await opened();
		expect(box(panel()!).right - box(panel()!).left).toBeCloseTo(300, 0);
	});

	test('a menu wider than its trigger keeps its own width', async () => {
		mount({ kind: 'menu', width: 60 });
		await opened();
		// `min-w-44`, the menu panel's own.
		expect(box(panel()!).right - box(panel()!).left).toBeGreaterThanOrEqual(176);
	});
});

describe('the contents stay in their box', () => {
	/** What the cut of a layer leaves of it, on screen. */
	const visible = (element: HTMLElement) => {
		const { left, top, right, bottom } = element.getBoundingClientRect();
		const inset = getComputedStyle(element).clipPath.match(/^inset\(([^)]*?)( round|\))/)![1];
		const [t, r = t, b = t, l = r] = inset.split(' ').map(parseFloat);
		return { left: left + l, top: top + t, right: right - r, bottom: bottom - b };
	};
	const within = (inner: ReturnType<typeof box>, outer: ReturnType<typeof box>) => {
		expect(inner.left).toBeGreaterThanOrEqual(outer.left - 0.5);
		expect(inner.top).toBeGreaterThanOrEqual(outer.top - 0.5);
		expect(inner.right).toBeLessThanOrEqual(outer.right + 0.5);
		expect(inner.bottom).toBeLessThanOrEqual(outer.bottom + 0.5);
	};
	const placements = ['bottom-start', 'bottom-end', 'bottom', 'top-start', 'left-end'] as const;
	const moments = [0, 0.1, 0.25, 0.4, 0.6, 0.8, 0.99];
	const seek = async (progress: number) => {
		const [clock] = layers()[0].getAnimations();
		const { duration } = clock.effect!.getComputedTiming();
		for (const animation of morphs()) animation.currentTime = progress * (duration as number);
		await nextFrame();
		await nextFrame();
	};
	const check = () => {
		const [surface, ghost] = layers();
		within(visible(panel()!), box(surface));
		within(visible(ghost), box(surface));
	};

	test.each(placements)('%s: neither is drawn outside the surface', async (position) => {
		const { rerender } = await mount({ position, top: 260, left: 260, width: 60 });
		await freeze(press, 0);
		for (const moment of moments) {
			await seek(moment);
			check();
		}
		await resume();
		// Long enough for the closing panel to stay in the page while it is looked at.
		await rerender({ duration: 4000 });
		await freeze(() => userEvent.keyboard('{Escape}'), 0);
		for (const moment of moments) {
			await seek(moment);
			check();
		}
	});

	test.each([
		['ltr', 'left'],
		['rtl', 'right']
	] as const)('%s: a smaller box never cuts the start of the lines', async (dir, start) => {
		// In place, the panel is written in the direction of what is around it.
		mount({ dir, position: 'bottom-end', left: 260, width: 60, topLayer: true });
		await freeze(press, 0);
		const gap = () => Math.abs(box(panel()!)[start] - box(layers()[0])[start]);
		for (const moment of moments) {
			await seek(moment);
			// The surface starts inside the trigger's transparent border.
			expect(gap()).toBeLessThanOrEqual(2.5);
		}
		await resume();
	});

	/** Brings an opening morph to the moment the panel's content can be read. */
	const readable = async () => {
		for (let progress = 0; progress < 1; progress += 0.02) {
			await seek(progress);
			if (+getComputedStyle(panel()!).opacity >= 0.4) return;
		}
	};

	test('once it can be read, the content still slides, in a box as wide as it needs', async () => {
		mount({ width: 60 });
		await freeze(press, 0);
		await readable();
		expect(Math.abs(shift(panel()!).y)).toBeGreaterThan(8);
		// Whatever the easing of `transition` (linear here): the curves are the morph's own.
		const [seen, full] = [box(layers()[0]), box(panel()!)];
		expect(full.right - full.left - (seen.right - seen.left)).toBeLessThan(10);
		await resume();
	});

	test('on the way back the box waits for the content to be gone', async () => {
		const { rerender } = await mount({ width: 60 });
		await opened();
		const full = box(panel()!);
		await rerender({ duration: 4000 });
		await freeze(() => userEvent.keyboard('{Escape}'), 0);
		await seek(0.1);
		expect(+getComputedStyle(panel()!).opacity).toBeLessThan(0.6);
		near(box(layers()[0]), full, 2);
		await seek(0.45);
		expect(+getComputedStyle(panel()!).opacity).toBeLessThan(0.01);
	});

	/** What moves a content, among what plays on it. */
	const slides = (layer: HTMLElement) =>
		layer
			.getAnimations()
			.filter(({ effect }) => 'translate' in ((effect as KeyframeEffect).getKeyframes()[0] ?? {}));

	test('only the surface runs on its own; the contents are brought to its time', async () => {
		mount({ duration: 1000 });
		press();
		await expect.poll(() => layers().length).toBe(2);
		await expect.poll(() => +getComputedStyle(panel()!).opacity).toBeGreaterThan(0.2);
		const [surface] = layers();
		const copy = content() as HTMLElement;
		const [clock] = surface.getAnimations();
		for (const layer of [copy, panel()!])
			expect(slides(layer).map((animation) => animation.playState)).toEqual(['paused']);
		await new Promise<void>((done) =>
			requestAnimationFrame(() => {
				// Registered after the morph's own frame: what is about to be painted.
				expect(slides(copy)[0].currentTime).toBe(clock.currentTime);
				done();
			})
		);
		await animationsSettled();
	});

	test('a badge on the corner of the trigger is not cut from its copy', async () => {
		mount({ badge: true });
		await freeze(press, 0);
		const [, ghost] = layers();
		const badge = box(ghost.querySelector('[data-badge]')!);
		const shown = visible(ghost);
		expect(badge.right).toBeGreaterThan(box(layers()[0]).right);
		within(badge, shown);
		await resume();
	});
});

describe('where it opens', () => {
	test('right to left, it starts from the right edge', async () => {
		mount({ dir: 'rtl' });
		await freeze(press, 0);
		const seen = box(trigger());
		expect(Math.abs(box(layers()[0]).right - (seen.right - 2))).toBeLessThanOrEqual(0.5);
		await resume();
		expect(Math.abs(box(panel()!).right - seen.right)).toBeLessThanOrEqual(0.5);
	});

	test('`inline-end` follows the reading direction', async () => {
		mount({ dir: 'rtl', position: 'inline-end-start', left: 200 });
		await freeze(press, 0.5);
		expect(panel()!.dataset.side).toBe('inline-end');
		expect(shift(panel()!).x).toBeGreaterThan(0);
		expect(shift(content()).x).toBeLessThan(0);
		await resume();
	});

	test('in the top layer the two ends are the same', async () => {
		mount({ topLayer: true });
		await freeze(press, 0);
		const seen = box(trigger());
		expect(panel()!.closest('[popover]')).not.toBeNull();
		near(box(layers()[0]), {
			left: seen.left + 2,
			top: seen.top + 2,
			right: seen.right - 2,
			bottom: seen.bottom - 2
		});
		await resume();
	});

	test('an open panel that moves to another trigger goes back into that one', async () => {
		mount({ second: true });
		const other = document.querySelector<HTMLElement>('[data-testid="second"]')!;
		await opened();
		other.click();
		await expect.poll(() => getComputedStyle(other).opacity).toBe('0');
		expect(getComputedStyle(trigger()).opacity).toBe('1');
		await animationsSettled();
		await freeze(() => userEvent.keyboard('{Escape}'), 0.999);
		const seen = box(other);
		near(
			box(layers()[0]),
			{ left: seen.left + 2, top: seen.top + 2, right: seen.right - 2, bottom: seen.bottom - 2 },
			1
		);
		await resume();
		await expect.poll(panel).toBeNull();
		expect(getComputedStyle(other).opacity).toBe('1');
	});

	test('a submenu of a morphing menu opens beside its row, as usual', async () => {
		mount({ kind: 'menu' });
		await opened();
		const row = page.getByRole('menuitem', { name: 'More' });
		await row.click();
		const third = page.getByRole('menuitem', { name: 'Third' });
		await expect.element(third).toBeVisible();
		expect(getComputedStyle(row.element()).opacity).toBe('1');
		await third.click();
		await expect.poll(panel).toBeNull();
		expect(getComputedStyle(trigger()).opacity).toBe('1');
	});
});

describe('changes of mind', () => {
	test('closing half-way starts from what is on screen', async () => {
		// Long enough for the time between two measures not to count.
		mount({ duration: 20_000 });
		press();
		await expect.poll(() => layers().length).toBe(2);
		// Early on: the box makes most of its way first.
		for (const animation of morphs()) animation.currentTime = 2000;
		await nextFrame();
		const before = box(layers()[0]);
		await userEvent.keyboard('{Escape}');
		const after = box(layers()[0]);
		const full = box(panel()!);
		// On its way back from there, not from the full panel.
		near(after, before, 20);
		expect(after.bottom).toBeLessThan(full.bottom - 10);
	});

	test('a second press while it opens goes to the trigger under the panel', async () => {
		mount({ kind: 'menu' });
		const at = { x: box(trigger()).left + 20, y: box(trigger()).top + 20 };
		await freeze(press, 0.5);
		expect(trigger().contains(document.elementFromPoint(at.x, at.y))).toBe(true);
		await resume();
		await expect.poll(() => layers().length).toBe(0);
		expect(panel()!.contains(document.elementFromPoint(at.x, at.y))).toBe(true);
	});

	test('a trigger that leaves the page lets the panel fade where it is', async () => {
		const onAfterClose = vi.fn();
		const { rerender } = await mount({ onAfterClose });
		await opened();
		await rerender({ mounted: false });
		await expect.poll(panel).toBeNull();
		await expect.poll(() => onAfterClose.mock.calls.length).toBe(1);
	});
});

describe('focus and fallbacks', () => {
	test('focus enters the panel and comes back to the trigger', async () => {
		mount();
		trigger().focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => !!panel()?.contains(document.activeElement)).toBe(true);
		await userEvent.keyboard('{Escape}');
		await expect.poll(panel).toBeNull();
		expect(document.activeElement).toBe(trigger());
	});

	test('reduced motion swaps them without a frame in between', async () => {
		const onAfterOpen = vi.fn();
		mount({ reduceMotion: true, onAfterOpen });
		press();
		await expect.poll(() => onAfterOpen.mock.calls.length).toBe(1);
		expect(layers()).toEqual([]);
		expect(getComputedStyle(trigger()).opacity).toBe('0');
		await userEvent.keyboard('{Escape}');
		await expect.poll(panel).toBeNull();
		expect(getComputedStyle(trigger()).opacity).toBe('1');
	});

	test('a panel anchored to a point opens as usual', async () => {
		mount({ anchor: 'point' });
		press();
		await expect.poll(panel).not.toBeNull();
		await nextFrame();
		expect(layers()).toEqual([]);
		expect(getComputedStyle(trigger()).opacity).toBe('1');
		await animationsSettled();
	});
});

describe('pairShadows', () => {
	test('lists that share nothing cross-fade', () => {
		expect(
			pairShadows('rgb(0, 0, 0) 0px 1px 2px 0px', 'rgba(0, 0, 0, 0.1) 0px 4px 8px 0px inset')
		).toEqual([
			'rgb(0, 0, 0) 0px 1px 2px 0px, transparent 0px 4px 8px 0px inset',
			'transparent 0px 1px 2px 0px, rgba(0, 0, 0, 0.1) 0px 4px 8px 0px inset'
		]);
	});

	test('a shadow both have stays as it is, and `none` adds nothing', () => {
		const ring = 'color(srgb 0 0 0 / 0.1) 0px 0px 0px 1px';
		expect(pairShadows(ring, ring)).toEqual([ring, ring]);
		expect(pairShadows('none', 'none')).toEqual(['none', 'none']);
		expect(pairShadows('none', ring)).toEqual(['transparent 0px 0px 0px 1px', ring]);
	});
});
