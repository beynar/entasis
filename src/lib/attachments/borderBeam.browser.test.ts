// The beam lays one layer over its host's border box, moves its light with animations on that
// layer, and keeps the layer (and its place in its lap) when its options change.
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import BorderBeamHarness from './BorderBeamHarness.test.svelte';

const host = () => document.querySelector<HTMLElement>('[data-testid="host"]')!;
const beam = () => host().querySelector<HTMLElement>(':scope > [data-slot="border-beam"]');
const part = (slot: string) => beam()?.querySelector<HTMLElement>(`[data-slot="${slot}"]`) ?? null;
const rect = (element: Element) => element.getBoundingClientRect().toJSON();
// The animations moving the light, leaving out the fade.
const motion = () =>
	beam()!
		.getAnimations()
		.filter((animation) =>
			(animation.effect as KeyframeEffect)
				.getKeyframes()
				.some((frame) => Object.keys(frame).some((key) => key.startsWith('--border-beam-')))
		);
const sways = () => part('border-beam-stroke')!.getAnimations();

describe('borderBeam', () => {
	test('lays a hidden layer over the host border box and anchors a static host', async () => {
		await render(BorderBeamHarness);
		await tick();
		const layer = beam()!;
		expect(layer.getAttribute('aria-hidden')).toBe('true');
		expect(rect(layer)).toEqual(rect(host()));
		expect(getComputedStyle(layer).borderTopLeftRadius).toBe('12px');
		expect(getComputedStyle(layer).overflow).toBe('hidden');
		expect(host().style.position).toBe('relative');
		// The stroke is as wide as the host's border.
		expect(part('border-beam-stroke')!.style.padding).toBe('2px');
	});

	test('a host that clips its overflow gets the beam inside its border', async () => {
		await render(BorderBeamHarness, { clip: true });
		await tick();
		const outer = rect(host());
		const inner = rect(beam()!);
		expect(inner.left).toBeCloseTo(outer.left + 2, 1);
		expect(inner.width).toBeCloseTo(outer.width - 4, 1);
		expect(getComputedStyle(beam()!).borderTopLeftRadius).toBe('10px');
	});

	test('turns the light at the given speed; the rainbow sways through nearby hues', async () => {
		await render(BorderBeamHarness, { options: { speed: 2 } });
		await tick();
		const [turn] = motion();
		expect(motion()).toHaveLength(1);
		expect(turn.playState).toBe('running');
		await expect.poll(() => turn.playbackRate).toBe(2);
		// The angle the window through which the light shows turns by.
		await expect
			.poll(() => getComputedStyle(beam()!).getPropertyValue('--border-beam-angle'))
			.not.toBe('0deg');
		expect(sways()).toHaveLength(1);
		expect(part('border-beam-stroke')!.style.background).toContain('rgb(255, 50, 100)');
	});

	test('the light is laid out along the border by distance, so it keeps one speed on every side', async () => {
		await render(BorderBeamHarness);
		await tick();
		const { offsetWidth: width, offsetHeight: height } = beam()!;
		const [turn] = motion();
		turn.pause();
		const lap = Number(turn.effect!.getComputedTiming().duration);
		const perimeter = 2 * (width + height);
		// The angle, seen from the centre, of the point `distance` along the border, clockwise from
		// the middle of the top edge.
		const angleAt = (distance: number) => {
			const [w, h] = [width / 2, height / 2];
			let s = distance % perimeter;
			let point: [number, number];
			if (s <= w) point = [s, -h];
			else if ((s -= w) <= 2 * h) point = [w, s - h];
			else if ((s -= 2 * h) <= 2 * w) point = [w - s, h];
			else if ((s -= 2 * w) <= 2 * h) point = [-w, h - s];
			else point = [s - 2 * h - w, -h];
			return (Math.atan2(point[0], -point[1]) * 180) / Math.PI;
		};
		const degrees = (name: string) =>
			parseFloat(getComputedStyle(beam()!).getPropertyValue(`--border-beam-${name}`));
		const apart = (a: number, b: number) => Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180);
		// Through the lap, the gradients' start has run the same share of the border, and the window
		// opens 30% of the border further: on a side, around a corner, in proportion to lengths.
		for (const share of [0, 0.1, 0.24, 0.3, 0.5, 0.62, 0.77, 0.9]) {
			turn.currentTime = share * lap;
			const start = degrees('angle');
			expect(apart(start, angleAt(share * perimeter))).toBeLessThan(0.05);
			expect(apart(start + degrees('at-30'), angleAt((share + 0.3) * perimeter))).toBeLessThan(
				0.05
			);
		}
		// The window's stops read those angles.
		const computed = getComputedStyle(part('border-beam-stroke')!);
		const opens = parseFloat(computed.getPropertyValue('--border-beam-at-30'));
		const angles = [...computed.maskImage.matchAll(/([\d.]+)deg/g)].map((match) => +match[1]);
		expect(angles.some((angle) => Math.abs(angle - opens) < 0.01)).toBe(true);
	});

	test('resizing the host moves the corners without restarting the turn', async () => {
		await render(BorderBeamHarness);
		await tick();
		const [turn] = motion();
		// Half the width as a share of a quarter lap: the light reaches the corner there.
		const span = () => beam()!.style.getPropertyValue('--border-beam-span');
		const { offsetWidth: width, offsetHeight: height } = beam()!;
		expect(parseFloat(span())).toBeCloseTo((90 * width) / (width + height), 2);
		const before = span();
		host().style.width = '480px';
		await expect.poll(span).not.toBe(before);
		expect(motion()[0]).toBe(turn);
	});

	test('a colour takes a share of its side, so neighbours blend the same way on any element', async () => {
		await render(BorderBeamHarness);
		await tick();
		const background = part('border-beam-stroke')!.style.background;
		// Along the top edge, a share of the width; down the right side, a share of the height.
		expect(background).toContain('20.115% 40px at 33% -7.4%');
		expect(background).toContain('26px 34.426% at 100% 27.1%');
	});

	test('theme colours take the blobs in turn and keep their own hues', async () => {
		await render(BorderBeamHarness, { options: { colors: ['primary', 'info'] } });
		await tick();
		const background = part('border-beam-stroke')!.style.background;
		expect(background).toContain('var(--color-primary)');
		expect(background).toContain('var(--color-info)');
		expect(background).not.toContain('rgb(255, 50, 100)');
		expect(sways()).toHaveLength(0);
	});

	test('changing an option keeps the same layer and its place in the lap', async () => {
		const { rerender } = await render(BorderBeamHarness, { options: { speed: 1 } });
		await tick();
		const layer = beam();
		const [turn] = motion();
		await rerender({ options: { speed: 3, glow: 0 } });
		await tick();
		expect(beam()).toBe(layer);
		expect(motion()[0]).toBe(turn);
		await expect.poll(() => turn.playbackRate).toBe(3);
		// Without glow, only the stroke shows.
		expect(part('border-beam-inner')!.hidden).toBe(true);
		expect(part('border-beam-bloom')!.hidden).toBe(true);
	});

	test('intensity and glow scale the layers', async () => {
		const { rerender } = await render(BorderBeamHarness, {
			options: { colorScheme: 'dark', intensity: 0.25, glow: 1 }
		});
		await tick();
		// A quarter is the original's level: its stroke at 0.26, its glow doubled by `glow: 1`.
		expect(part('border-beam-stroke')!.style.opacity).toBe('0.26');
		expect(part('border-beam-inner')!.style.opacity).toBe('0.84');
		expect(part('border-beam-bloom')!.style.filter).toContain('blur(12px)');
		// The default is twice that, and full intensity four times, kept to 1.
		await rerender({ options: { colorScheme: 'dark' } });
		await tick();
		expect(part('border-beam-stroke')!.style.opacity).toBe('0.52');
		await rerender({ options: { colorScheme: 'dark', intensity: 1 } });
		await tick();
		expect(part('border-beam-stroke')!.style.opacity).toBe('1');
	});

	test('reads a dark surface from light text, and takes an explicit scheme', async () => {
		const { rerender } = await render(BorderBeamHarness);
		await tick();
		expect(part('border-beam-stroke')!.style.background).toContain('rgba(255, 255, 255, 0.75)');
		await rerender({ options: { colorScheme: 'light' } });
		await tick();
		expect(part('border-beam-stroke')!.style.background).toContain('rgba(0, 0, 0, 0.55)');
	});

	test('a host under 48px tall gets the light at a button scale', async () => {
		await render(BorderBeamHarness, { height: 36 });
		await tick();
		expect(part('border-beam-stroke')!.style.background).toContain('59px 9px');
	});

	test('the line variant slides the light along the bottom edge', async () => {
		await render(BorderBeamHarness, { options: { variant: 'line' } });
		await tick();
		const properties = motion().flatMap((animation) =>
			Object.keys((animation.effect as KeyframeEffect).getKeyframes()[0])
		);
		for (const name of ['x', 'w', 'edge', 'h', 'spike', 'spike2']) {
			expect(properties).toContain(`--border-beam-${name}`);
		}
		expect(part('border-beam-stroke')!.style.opacity).toContain('var(--border-beam-edge)');
	});

	test('active false fades the beam out, then removes it and gives the host its position back', async () => {
		const { rerender } = await render(BorderBeamHarness);
		await tick();
		expect(beam()).not.toBeNull();
		await rerender({ options: { active: false } });
		await expect.poll(() => beam(), { timeout: 2000 }).toBeNull();
		expect(host().style.position).toBe('');
	});

	test('reduced motion holds the beam still', async () => {
		await render(BorderBeamHarness, { reduceMotion: true });
		await tick();
		expect(motion()[0].playState).toBe('paused');
		expect(sways()[0].playState).toBe('paused');
	});

	test('unmounting removes the layer', async () => {
		const { unmount } = await render(BorderBeamHarness);
		await tick();
		const element = host();
		unmount();
		await Promise.resolve();
		expect(element.querySelector('[data-slot="border-beam"]')).toBeNull();
	});
});
