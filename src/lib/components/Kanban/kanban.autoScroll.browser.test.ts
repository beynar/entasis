// Kanban auto-scroll in real engines (Chromium and WebKit): a drag resting near a side of a board
// that overflows horizontally scrolls the board, standalone and inside a Tabs panel.
import { describe, expect, test } from 'vitest';
import type { Component } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import { pickUp } from '$lib/testing/drag.test-helper.js';
import ThemeProviderHarness from '../Theme/ThemeProviderHarness.test.svelte';
import KanbanAutoScrollHarness from './KanbanAutoScrollHarness.test.svelte';

const mount = async (inTabs: boolean) => {
	render(ThemeProviderHarness, {
		props: {
			component: KanbanAutoScrollHarness as unknown as Component<Record<string, unknown>>,
			inTabs
		}
	});
	await nextFrame();
	await nextFrame();
	return document.querySelector<HTMLElement>('[data-kanban]')!;
};

const sources = {
	card: (board: HTMLElement) =>
		board.querySelector<HTMLElement>('[data-dnd-list] [data-dnd-list] [data-dnd-item]')!,
	column: (board: HTMLElement) => board.querySelector<HTMLElement>('[data-dnd-handle]')!
};

describe.each([
	['standalone', false],
	['inside Tabs', true]
])('Kanban auto-scroll %s', (_label, inTabs) => {
	test.each(['card', 'column'] as const)(
		'a %s drag near the sides scrolls the board',
		async (kind) => {
			const board = await mount(inTabs);
			expect(board.scrollWidth).toBeGreaterThan(board.clientWidth);
			expect(board.scrollLeft).toBe(0);

			const drag = await pickUp(sources[kind](board));
			const rect = board.getBoundingClientRect();
			const y = rect.top + 24;

			await drag.over({ x: rect.right - 8, y }, 30);
			const afterRight = board.scrollLeft;
			expect(afterRight).toBeGreaterThan(0);

			await drag.over({ x: rect.left + 8, y }, 30);
			expect(board.scrollLeft).toBeLessThan(afterRight);

			await drag.cancel();
		}
	);
});
