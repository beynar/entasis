// Defects found by reading the components moved by arrows, or laid out by a direction (December
// 2026). They need a real layout and the default action of a key.
import '../../app.css';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import NavigationReviewHarness from './NavigationReviewHarness.test.svelte';

type Props = Parameters<typeof NavigationReviewHarness>[1];
const mount = (scenario: Props['scenario'], props: Partial<Props> = {}) =>
	render(NavigationReviewHarness, { props: { scenario, ...props } });

/** Whether the page keeps the key: it scrolls, or goes back in the history. */
const leaves = (node: Element, key: string, init: KeyboardEventInit = {}) =>
	node.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
	);
const separator = () => page.getByRole('separator').first().element() as HTMLElement;

describe('An arrow across a list', () => {
	test('scrolls the page beside a horizontal one', async () => {
		await mount('segments');
		const day = page.getByRole('radio', { name: 'Day' }).element() as HTMLElement;
		day.focus();
		expect(leaves(day, 'ArrowDown')).toBe(true);
		expect(leaves(day, 'ArrowUp')).toBe(true);
		expect(leaves(day, 'ArrowRight')).toBe(false);
	});

	test('scrolls the page beside a vertical one', async () => {
		await mount('timeline');
		const first = page.getByRole('button', { name: 'First' }).element() as HTMLElement;
		first.focus();
		expect(leaves(first, 'ArrowRight')).toBe(true);
		expect(leaves(first, 'ArrowDown')).toBe(false);
	});
});

describe('Pagination', () => {
	test('shows its pages again as soon as a padded container has the room', async () => {
		const pages = () => document.querySelectorAll('nav li').length;
		// A page that leaves stays in the list while it fades.
		const settle = () => new Promise((resolve) => setTimeout(resolve, 250));
		const wide = await mount('pages', { width: 460 });
		const all = pages();
		let width = 460;
		while (pages() === all && width > 400) {
			width -= 10;
			await wide.rerender({ width });
			await settle();
		}
		expect(pages()).toBeLessThan(all);
		await wide.unmount();

		const narrow = await mount('pages', { width });
		await expect.poll(pages).toBeLessThan(all);
		await settle();
		await narrow.rerender({ width: width + 10 });
		await expect.poll(pages).toBe(all);
	});
});

describe('A direction that changes on screen', () => {
	test('has a Stepper slide from the step on screen', async () => {
		const { rerender } = await mount('steps');
		const left = () => page.getByText('Panel one').element().getBoundingClientRect().left;
		const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
		await settle();
		await rerender({ dir: 'rtl' });
		await settle();
		await rerender({ step: 1 });
		expect(Math.abs(left())).toBeLessThan(300);
	});

	test('turns the arrows of a Resizable with it', async () => {
		const { rerender } = await mount('panels');
		const size = () => Number(separator().getAttribute('aria-valuenow'));
		leaves(separator(), 'ArrowRight');
		await expect.poll(size).toBeGreaterThan(50);
		await rerender({ dir: 'rtl' });
		const before = size();
		leaves(separator(), 'ArrowRight');
		await expect.poll(size).toBeLessThan(before);
	});
});

describe('A separator', () => {
	for (const scenario of ['panels', 'sidebar'] as const) {
		test(`leaves the shortcuts of the browser alone (${scenario})`, async () => {
			await mount(scenario);
			const size = () => separator().getAttribute('aria-valuenow');
			const before = size();
			expect(leaves(separator(), 'ArrowLeft', { altKey: true })).toBe(true);
			expect(size()).toBe(before);
			expect(leaves(separator(), 'ArrowLeft')).toBe(false);
		});
	}
});
