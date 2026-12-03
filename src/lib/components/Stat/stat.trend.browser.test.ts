// The trend text and its direction arrow, measured in real engines: the arrow keeps the row gap
// beside the text and stays level with it, also when a narrow card wraps the trend.
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Stat from './Stat.svelte';

const box = (node: Element) => node.getBoundingClientRect();
const stat = () => document.querySelector<HTMLElement>('[data-slot="stat"]')!;
const trendText = () => stat().querySelector<HTMLElement>('[data-slot="stat-trend-text"]')!;
const arrow = () => trendText().querySelector('svg')!;
const center = (rect: DOMRect) => rect.top + rect.height / 2;
/** One rect per line of the trend text itself, without the arrow. */
const textLines = () => {
	const range = document.createRange();
	range.setStartBefore(trendText().firstChild!);
	range.setEndBefore(trendText().querySelector('[data-slot="stat-trend-arrow"]')!);
	return [...range.getClientRects()].filter((rect) => rect.width > 0);
};
/** `--space-xs` in pixels: the gap the trend row has always kept between text and arrow. */
const gap = () => {
	const probe = document.body.appendChild(document.createElement('div'));
	probe.style.width = 'var(--space-xs)';
	const width = box(probe).width;
	probe.remove();
	return width;
};

describe('Stat trend', () => {
	test('a one-line trend sets its arrow one gap after the text, centred on the line', async () => {
		for (const size of ['small', 'normal', 'large'] as const) {
			for (const trendDirection of ['up', 'down'] as const) {
				const view = await render(Stat, {
					props: { size, label: 'Revenue', value: '1,284', trend: '+12 pts', trendDirection }
				});
				const lines = textLines();
				expect(lines, `${size} ${trendDirection}`).toHaveLength(1);
				const text = box(trendText());
				const icon = box(arrow());
				// One line box, ended by the arrow, as the old flex row drew it.
				expect(text.height).toBeLessThan(lines[0].height * 1.5);
				expect(icon.right).toBeCloseTo(text.right, 1);
				expect(icon.left - lines[0].right).toBeCloseTo(gap(), 1);
				expect(center(icon)).toBeCloseTo(center(text), 0);
				view.unmount();
			}
		}
	});

	test('a wrapped trend keeps its arrow beside the last word, not at the card edge', async () => {
		await render(Stat, {
			props: { label: 'Retention', value: '84%', trend: '+12 pts this year', trendDirection: 'up' }
		});
		stat().style.width = '110px';
		const lines = textLines();
		expect(lines.length).toBeGreaterThan(1);
		const last = lines.at(-1)!;
		const text = box(trendText());
		const icon = box(arrow());
		const lineHeight = text.height / lines.length;
		expect(icon.left - last.right).toBeCloseTo(gap(), 1);
		// Centred on the last line box, as a one-line trend centres it on its only line.
		expect(center(icon)).toBeCloseTo(text.bottom - lineHeight / 2, 0);
		// Before the fix the wrapped text filled the row and the arrow sat at its far end.
		expect(text.right - icon.right).toBeGreaterThan(gap());
	});
});
