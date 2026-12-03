// A selected chip is marked by a fill, not only an ink change: the solid selection fill must win
// over every variant and the neutral tint a theme gives its resting chips.
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, test, vi } from 'vitest';
import Chip from './Chip.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

test.each(['outline', 'soft', 'solid'] as const)(
	'a selected %s chip takes the solid selection fill and no other',
	(variant) => {
		render(Chip, {
			props: {
				children: text('Travel'),
				onclick: vi.fn(),
				selected: true,
				color: 'neutral',
				variant
			}
		});
		const chip = screen.getByRole('button', { name: 'Travel' });
		const classes = chip.className.split(/\s+/);
		expect(chip).toHaveAttribute('aria-pressed', 'true');
		expect(classes).toContain('bg-selected');
		expect(classes).toContain('text-selected-contrast');
		expect(classes.filter((c) => /^bg-/.test(c) && c !== 'bg-selected')).toEqual([]);
	}
);

test('an unselected chip keeps its variant fill', () => {
	render(Chip, { props: { children: text('News'), onclick: vi.fn(), variant: 'soft' } });
	expect(screen.getByRole('button', { name: 'News' }).className).not.toContain('bg-selected');
});
