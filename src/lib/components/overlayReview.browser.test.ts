// Defects found by reading the overlays and the navigation (December 2026), each kept from coming
// back. They need a real engine: layout, focus, hit testing or the default action of a key.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { animationsSettled, nextFrame } from '$lib/testing/browser.test-helper.js';
import OverlayReviewHarness from './OverlayReviewHarness.test.svelte';
import { toast } from './Toast/index.js';

type Props = Parameters<typeof OverlayReviewHarness>[1];
const mount = (scenario: Props['scenario'], props: Partial<Props> = {}) =>
	render(OverlayReviewHarness, { props: { scenario, ...props } });
const element = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const button = (name: string | RegExp) =>
	page.getByRole('button', { name }).element() as HTMLElement;
const rect = (node: Element) => node.getBoundingClientRect();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const scrollSettled = async () => {
	for (let last = -1; last !== scrollY; await sleep(150)) last = scrollY;
};
const focusedText = () => document.activeElement?.textContent?.trim();

beforeEach(() => page.viewport(1100, 800));
afterEach(() => {
	localStorage.clear();
	history.replaceState(null, '', location.pathname + location.search);
	window.scrollTo(0, 0);
	getSelection()?.removeAllRanges();
});

describe('keys', () => {
	test('Escape on a tab closes the dialog around the tabs', async () => {
		mount('tabs-in-dialog');
		const tab = page.getByRole('tab', { name: 'General' });
		await expect.element(tab).toBeVisible();
		(tab.element() as HTMLElement).focus();
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
	});

	test('a space inside a type-ahead is a letter, not a press', async () => {
		const pressed: string[] = [];
		mount('typeahead', { pressed });
		await userEvent.click(button('Menu'));
		await expect.poll(() => document.activeElement?.getAttribute('role')).toBe('menu');
		await userEvent.keyboard('new fo');
		await expect.poll(focusedText).toBe('New folder');
		expect(pressed).toEqual([]);
	});

	test('Alt with an arrow moves the caret of a field, not the window around it', async () => {
		mount('floating-window');
		const field = page.getByRole('textbox', { name: 'Note' }).element() as HTMLInputElement;
		const before = rect(field).left;
		field.focus();
		await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
		await nextFrame();
		expect(rect(field).left).toBe(before);
	});
});

describe('toasts', () => {
	const texts = () =>
		[...document.querySelectorAll('[data-slot="toast"], [role="alert"], li')]
			.map((node) => node.textContent?.trim())
			.join(' | ');

	test('two promises with the same loading text each show their own result', async () => {
		mount('toaster');
		let fail!: (error: Error) => void;
		const messages = { loading: 'Saving…', success: 'Saved', error: 'Could not save' };
		await toast.promise(Promise.resolve(), messages);
		const second = new Promise<void>((_, reject) => (fail = reject));
		toast.promise(second, messages);
		toast.promise(Promise.resolve(), messages);
		await expect.poll(texts).toContain('Saved');
		fail(new Error('no'));
		await expect.poll(texts).toContain('Could not save');
		expect(texts()).toContain('Saved');
		toast.dismiss();
	});

	test('the Toaster gives its suffix, prefix and close icon to every toast', async () => {
		mount('toaster');
		toast.success({ title: 'Done', duration: false });
		await expect.poll(texts).toContain('Done');
		const icons = [...document.querySelectorAll('section svg, ol svg')].length;
		expect(icons).toBe(2);
		toast.dismiss();
	});
});

describe('right to left', () => {
	for (const frame of ['viewport', 'contained'] as const) {
		test(`a left sidebar stands on the right of the page and leaves it whole (${frame})`, async () => {
			mount('sidebar-rtl', { frame });
			await animationsSettled();
			const gap = element('[data-slot="sidebar-spacer"]');
			const panel = element('[data-slot="sidebar-container"]');
			expect(Math.abs(rect(panel).right - rect(gap).right)).toBeLessThan(2);
			expect(rect(panel).left).toBeGreaterThan(500);

			const handle = element('[data-slot="sidebar-resize-handle"]');
			expect(Math.abs(rect(handle).left + rect(handle).width / 2 - rect(panel).left)).toBeLessThan(
				2
			);
			const width = rect(panel).width;
			handle.focus();
			await userEvent.keyboard('{ArrowLeft}');
			await sleep(400);
			expect(rect(panel).width).toBeGreaterThan(width);

			await userEvent.click(button('Hide'));
			await animationsSettled();
			await expect.poll(() => rect(panel).left).toBeGreaterThanOrEqual(innerWidth - 1);
			expect(rect(button('Hide')).left).toBeLessThan(innerWidth);
		});
	}

	test('tabs slide from the panel on show to the one asked for', async () => {
		mount('tabs-rtl');
		await sleep(100);
		const one = element('[data-testid="panel-One"]');
		const rest = rect(one).right;
		await userEvent.click(page.getByRole('tab', { name: 'Two' }));
		await expect.poll(() => document.querySelector('[data-testid="panel-Two"]')).not.toBeNull();
		// Early in the slide the leaving panel is still close to where it was.
		const animation = document.getAnimations().find(({ effect }) => {
			const { target } = effect as KeyframeEffect;
			return target?.contains(one) && 'transform' in (effect as KeyframeEffect).getKeyframes()[0]!;
		})!;
		animation.pause();
		animation.currentTime = 0;
		expect(Math.abs(rect(one).right - rest)).toBeLessThan(2);
		animation.currentTime = 399.9;
		expect(Math.abs(rect(element('[data-testid="panel-Two"]')).right - rest)).toBeLessThan(2);
		animation.finish();
	});
});

describe('state', () => {
	test('an open submenu of a sheet shows what its items say now', async () => {
		await page.viewport(390, 800);
		const pressed: string[] = [];
		mount('sheet-submenu', { pressed });
		await userEvent.click(button('Menu'));
		await userEvent.click(page.getByRole('menuitem', { name: 'View' }));
		const grid = page.getByRole('menuitemcheckbox', { name: 'Grid' });
		await userEvent.click(grid);
		await expect.element(grid).toHaveAttribute('aria-checked', 'true');
		await userEvent.click(grid);
		await expect.element(grid).toHaveAttribute('aria-checked', 'false');
		expect(pressed).toEqual(['grid:true', 'grid:false']);
	});

	test('a contents list leaves the page where the reader scrolled it', async () => {
		mount('contents');
		await userEvent.click(page.getByRole('link', { name: 'two' }));
		await expect.poll(() => Math.abs(rect(element('#two')).top)).toBeLessThan(120);
		await scrollSettled();
		window.scrollBy({ top: 500, behavior: 'instant' });
		await scrollSettled();
		const position = scrollY;
		// Not a real press: Playwright scrolls the page to reach a fixed button in WebKit.
		button('Edit').click();
		await sleep(200);
		expect(Math.abs(scrollY - position)).toBeLessThan(2);
	});

	test('a panel collapsed by default stays open once opened, after a reload', async () => {
		const view = await mount('resizable');
		const side = () => element('[data-testid="side"]')?.textContent;
		await expect.poll(side).toBe('collapsed');
		await userEvent.click(element('[role="separator"]'));
		await expect.poll(side).toBe('open');
		await sleep(400);
		await view.unmount();

		mount('resizable');
		await sleep(200);
		expect(side()).toBe('open');
	});

	test('pressing the text of a hover card keeps it open', async () => {
		mount('hover-card');
		await userEvent.hover(button('Card trigger'));
		const text = page.getByText('Card text');
		await expect.element(text).toBeVisible();
		await userEvent.click(button('Inside'));
		await userEvent.click(text);
		await sleep(250);
		await expect.element(text).toBeVisible();
	});

	test('a dismissed selection menu comes back when the same words are selected again', async () => {
		mount('selection-menu');
		const word = page.getByText('Entasis');
		const bold = () => document.querySelector('button');
		await userEvent.dblClick(word);
		await expect.poll(() => bold()?.textContent).toBe('Bold');
		await userEvent.keyboard('{Escape}');
		await expect.poll(bold).toBeNull();
		await userEvent.click(page.getByText('Elsewhere'));
		await sleep(50);
		await userEvent.dblClick(word);
		await expect.poll(() => bold()?.textContent).toBe('Bold');
	});
});

describe('words and pictures', () => {
	test('the button that holds the hidden crumbs has a name', async () => {
		mount('breadcrumbs');
		await expect.element(page.getByRole('button', { name: 'More' })).toBeVisible();
	});

	test('a pagination counts in the language of the page', async () => {
		mount('pagination-fr');
		await expect.element(page.getByText('1–10 sur 95')).toBeVisible();
		await expect.element(page.getByText('Page 1 sur 10')).toBeVisible();
	});

	test('a closed section shows a plus, an open one a minus', async () => {
		mount('collapsible');
		const icon = () => element('button svg path').getAttribute('d')!.length;
		const closed = icon();
		await userEvent.click(button('Details'));
		await expect.poll(icon).toBeLessThan(closed);
	});
});
