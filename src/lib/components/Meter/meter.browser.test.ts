// Meter in real engines: the track reserves a band for the floating indicator, and
// `showIndicatorAs={false}` removes both the indicator and that band.
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import Meter from './Meter.svelte';

const box = (node: Element) => node.getBoundingClientRect();
const root = () => document.querySelector<HTMLElement>('[role="meter"]')!;
const indicators = () => root().querySelectorAll('[data-position]');
/** The track is the parent of the segment containers. */
const track = () => root().querySelector('[data-first]')!.parentElement!;
const space = (step: string) => {
	const probe = document.body.appendChild(document.createElement('div'));
	probe.style.width = `var(--space-${step})`;
	const width = box(probe).width;
	probe.remove();
	return width;
};

describe('Meter indicator', () => {
	test('by default the percentage floats above the track, in a reserved band', async () => {
		await render(Meter, { props: { value: 40 } });
		expect(indicators()).toHaveLength(1);
		expect(indicators()[0]).toHaveTextContent('40%');
		expect(parseFloat(getComputedStyle(track()).marginTop)).toBeCloseTo(space('xl'), 1);
		expect(box(indicators()[0]).bottom).toBeLessThanOrEqual(box(track()).top + 0.5);
	});

	test('showIndicatorAs false renders no indicator and no empty band', async () => {
		await render(Meter, { props: { value: 40, showIndicatorAs: false } });
		expect(indicators()).toHaveLength(0);
		expect(root()).not.toHaveTextContent('40%');
		expect(getComputedStyle(track()).marginTop).toBe('0px');
		expect(box(track()).top).toBeCloseTo(box(root()).top, 1);
		expect(box(root()).height).toBeCloseTo(box(track()).height, 1);
		// The value is still announced.
		expect(root()).toHaveAttribute('aria-valuetext', '40%');
	});

	test('showIndicatorAs false wins over an indicator snippet', async () => {
		const indicator = createRawSnippet(() => ({ render: () => '<b>custom</b>' }));
		await render(Meter, { props: { value: 40, showIndicatorAs: false, indicator } });
		expect(indicators()).toHaveLength(0);
		expect(root()).not.toHaveTextContent('custom');
		expect(getComputedStyle(track()).marginTop).toBe('0px');
	});

	test('a stacked meter with indicators on both sides drops both bands', async () => {
		const value = [
			{ value: 30, position: 'top' as const },
			{ value: 20, position: 'bottom' as const }
		];
		const shown = await render(Meter, { props: { value, label: 'Usage' } });
		const group = () => document.querySelector<HTMLElement>('[role="group"]')!;
		const bar = () => group().querySelector('[data-first]')!.parentElement!;
		expect(group().querySelectorAll('[data-position]')).toHaveLength(2);
		expect(parseFloat(getComputedStyle(bar()).marginBottom)).toBeCloseTo(space('xl'), 1);
		shown.unmount();

		await render(Meter, { props: { value, label: 'Usage', showIndicatorAs: false } });
		expect(group().querySelectorAll('[data-position]')).toHaveLength(0);
		expect(getComputedStyle(bar()).marginTop).toBe('0px');
		expect(getComputedStyle(bar()).marginBottom).toBe('0px');
	});
});
