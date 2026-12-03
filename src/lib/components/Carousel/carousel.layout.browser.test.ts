// The carousel's box in a real engine: its first slides start at the root's content top (the
// slider's shadow bleed is paid back in full by its negative margin, so a carousel under a heading
// sits where a grid would), the footer row keeps its clearance below the slides in every chrome
// combination, and the default progress track stays visible on every surface step in both schemes.
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import CarouselLayoutHarness from './CarouselLayoutHarness.test.svelte';

const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
const settle = async () => {
	await tick();
	await frame();
	await frame();
};
const rect = (element: Element) => element.getBoundingClientRect();
const query = <T extends Element = HTMLElement>(selector: string) => {
	const element = document.querySelector<T & Element>(selector);
	if (!element) throw new Error(`no ${selector}`);
	return element as T;
};
const px = (value: string) => Number.parseFloat(value) || 0;
/** `--space-*` resolved to pixels, read the same way the slider's bleed rule reads it. */
const space = (step: string) => {
	const probe = document.createElement('div');
	probe.style.paddingTop = `var(--space-${step})`;
	document.body.append(probe);
	const value = px(getComputedStyle(probe).paddingTop);
	probe.remove();
	return value;
};
const contentTop = (element: HTMLElement) => {
	const style = getComputedStyle(element);
	return rect(element).top + px(style.borderTopWidth) + px(style.paddingTop);
};
const contentBottom = (element: HTMLElement) => {
	const style = getComputedStyle(element);
	return rect(element).bottom - px(style.borderBottomWidth) - px(style.paddingBottom);
};

type HarnessProps = Record<string, unknown>;
const mount = async (props: HarnessProps = {}) => {
	const screen = render(CarouselLayoutHarness, { props });
	await settle();
	return {
		screen,
		root: query('[data-carousel]'),
		slider: query('[data-carousel-slider]'),
		firstSlide: query('[data-slide="0"]'),
		footer: document.querySelector<HTMLElement>('[data-carousel-footer]')
	};
};

afterEach(() => {
	document.body.replaceChildren();
});

// Every chrome the footer can hold, including custom snippets in either half.
const chromes: [string, HarnessProps, boolean][] = [
	['default line and arrows', {}, true],
	['dots and arrows', { pagination: { variant: 'dots' } }, true],
	['line, large', { pagination: { variant: 'line', size: 'large' } }, true],
	['arrows only', { pagination: false }, true],
	['pagination only', { navigationButton: false }, true],
	['snippet pagination', { pagination: 'snippet' }, true],
	['snippet navigation', { navigationButton: 'snippet' }, true],
	['snippets in both halves', { pagination: 'snippet', navigationButton: 'snippet' }, true],
	['no chrome', { pagination: false, navigationButton: false }, false]
];

describe('Carousel block layout', () => {
	test.each(chromes)('%s: the first slide starts at the root content top', async (_, props) => {
		const { root, firstSlide } = await mount(props);
		expect(Math.abs(rect(firstSlide).top - contentTop(root))).toBeLessThan(0.5);
	});

	test('sits under a heading exactly where a grid sits under the same heading', async () => {
		await mount();
		const carouselGap =
			rect(query('[data-slide="0"]')).top - rect(query('[data-heading="carousel"]')).bottom;
		const gridGap =
			rect(query('[data-grid-item]')).top - rect(query('[data-heading="grid"]')).bottom;
		expect(Math.abs(carouselGap - gridGap)).toBeLessThan(0.5);
	});

	test('keeps the shadow bleed above the slides, outside the root', async () => {
		const { root, slider, firstSlide } = await mount();
		const style = getComputedStyle(slider);
		// The bleed is still there: at least a ring's worth of padding above the slides...
		expect(px(style.paddingTop)).toBeGreaterThanOrEqual(space('sm'));
		// ...and the slider's clip edge sits that far above the root, not inside it.
		expect(Math.abs(rect(slider).top - (rect(root).top - px(style.paddingTop)))).toBeLessThan(0.5);
		expect(Math.abs(rect(firstSlide).top - contentTop(slider))).toBeLessThan(0.5);
		// It takes no input, so a heading or tab bar the bleed covers keeps its clicks.
		expect(style.pointerEvents).toBe('none');
	});

	test.each(chromes.filter(([, , footer]) => footer))(
		'%s: the footer keeps --space-xl of clearance below the slides',
		async (_, props) => {
			const { root, slider, firstSlide, footer } = await mount(props);
			expect(footer).not.toBeNull();
			const footerBox = rect(footer!);
			expect(footerBox.height).toBeGreaterThan(0);
			// The slides end at the slider's content bottom; the footer starts --space-xl below it.
			expect(Math.abs(rect(firstSlide).bottom - contentBottom(slider))).toBeLessThan(0.5);
			expect(footerBox.top - rect(firstSlide).bottom).toBeGreaterThanOrEqual(space('xl') - 0.5);
			expect(footerBox.top - rect(firstSlide).bottom).toBeLessThan(space('xl') + 0.5);
			// Every control in the footer sits inside the root, below the slides.
			for (const control of footer!.querySelectorAll('*')) {
				const box = rect(control);
				if (box.height === 0) continue;
				expect(box.top).toBeGreaterThanOrEqual(rect(firstSlide).bottom + space('xl') - 0.5);
				expect(box.bottom).toBeLessThanOrEqual(rect(root).bottom + 0.5);
			}
			// The footer is the root's last row: nothing trails it.
			expect(Math.abs(footerBox.bottom - contentBottom(root))).toBeLessThan(0.5);
		}
	);

	test('without a footer the root ends where the slides end', async () => {
		const { root, firstSlide, footer } = await mount({
			pagination: false,
			navigationButton: false
		});
		expect(footer).toBeNull();
		expect(Math.abs(rect(firstSlide).bottom - contentBottom(root))).toBeLessThan(0.5);
	});

	test('a footer control is still clickable where the slider bleed overlaps it', async () => {
		const { footer } = await mount();
		const next = footer!.querySelector<HTMLElement>(
			'[data-carousel-navigation] button:last-child'
		)!;
		const box = rect(next);
		const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 1);
		expect(next.contains(hit)).toBe(true);
	});
});

// The track is drawn over the band on a canvas, which composites in sRGB the way the page does,
// so a translucent track is measured as the colour the eye actually gets.
const composite = (...colors: string[]) => {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 1;
	const context = canvas.getContext('2d', { willReadFrequently: true })!;
	for (const color of colors) {
		context.fillStyle = color;
		context.fillRect(0, 0, 1, 1);
	}
	const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
	return [r!, g!, b!];
};
const luminance = ([r, g, b]: number[]) => {
	const linear = (channel: number) => {
		const c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * linear(r!) + 0.7152 * linear(g!) + 0.0722 * linear(b!);
};
const contrast = (a: number[], b: number[]) => {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (high! + 0.05) / (low! + 0.05);
};

describe('Carousel progress track', () => {
	const bands = ['surface', 'recessed', 'raised', 'inverse'] as const;
	const cases = (['light', 'dark'] as const).flatMap((scheme) =>
		bands.map((band) => [scheme, band] as const)
	);

	test.each(cases)('%s scheme, %s band: the empty track stands out', async (scheme, band) => {
		await mount({ scheme, band });
		const progress = query('[data-carousel-progress]');
		const bandColor = getComputedStyle(query('[data-band]')).backgroundColor;
		const page = getComputedStyle(query('[data-band]').parentElement!).backgroundColor;
		const under = composite(page, bandColor);
		const track = composite(page, bandColor, getComputedStyle(progress).backgroundColor);
		// At rest the fill is 0% wide, so the track is all there is to see next to the arrows.
		expect(rect(query('[data-carousel-progress-fill]')).width).toBe(0);
		expect(rect(progress).width).toBeGreaterThan(0);
		expect(contrast(track, under)).toBeGreaterThanOrEqual(1.3);
	});
});
