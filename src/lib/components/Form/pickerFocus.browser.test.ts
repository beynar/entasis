// A press outside a picker closes it and leaves focus where the press put it: taking focus back to
// the input would blur and refocus it, and run whatever listens to either.
import { describe, expect, test } from 'vitest';
import { flushSync } from 'svelte';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PickerFocusHarness from './PickerFocusHarness.test.svelte';

const input = () =>
	document.querySelector<HTMLInputElement>('[data-testid="field"] input:not([type="hidden"])')!;
const panel = () =>
	[...document.querySelectorAll<HTMLElement>('dialog[open]')].find(
		(dialog) => !dialog.querySelector('[role="tooltip"]')
	) ?? null;

describe.each(['color', 'date', 'time'] as const)('%s input', (kind) => {
	test('the input method owns ArrowDown while choosing a character', async () => {
		await render(PickerFocusHarness, { props: { kind } });
		input().focus();
		for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
			const event = new KeyboardEvent('keydown', {
				key: 'ArrowDown',
				bubbles: true,
				cancelable: true,
				...init
			});
			expect(input().dispatchEvent(event)).toBe(true);
		}
		expect(panel()).toBeNull();
		expect(document.activeElement).toBe(input());
	});

	test('a keyboard opening cannot take focus from a later click in the same frame', async () => {
		await render(PickerFocusHarness, { props: { kind } });
		const field = input();
		const toggle = document.querySelector<HTMLButtonElement>(
			'[data-testid="field"] button[aria-haspopup]'
		)!;
		field.focus();
		field.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
		);
		flushSync();
		expect(toggle.getAttribute('aria-expanded')).toBe('true');
		toggle.click();
		flushSync();
		expect(toggle.getAttribute('aria-expanded')).toBe('false');
		field.click();
		flushSync();
		expect(toggle.getAttribute('aria-expanded')).toBe('true');
		await new Promise((resolve) => setTimeout(resolve, 320));
		expect(panel()).not.toBeNull();
		expect(document.activeElement).toBe(field);
	});

	test('a click reclaims the input after the previous opening has already moved focus', async () => {
		await render(PickerFocusHarness, { props: { kind } });
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.poll(() => panel()?.contains(document.activeElement)).toBe(true);
		document
			.querySelector<HTMLButtonElement>('[data-testid="field"] button[aria-haspopup]')!
			.click();
		flushSync();
		input().click();
		await expect.poll(panel).not.toBeNull();
		await expect.poll(() => document.activeElement).toBe(input());
	});

	const open = async () => {
		await render(PickerFocusHarness, { props: { kind } });
		await expect.poll(input).not.toBeNull();
		await userEvent.click(input());
		await expect.poll(panel).not.toBeNull();
		await new Promise((resolve) => setTimeout(resolve, 300));
	};

	test('a click opens the picker and leaves focus in the input, for typing', async () => {
		await open();
		expect(document.activeElement).toBe(input());
		await userEvent.click(input());
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(panel()).not.toBeNull();
		expect(document.activeElement).toBe(input());
	});

	test('tabbing into the field does not open the picker', async () => {
		await render(PickerFocusHarness, { props: { kind } });
		await expect.poll(input).not.toBeNull();
		(page.getByTestId('other').element() as HTMLElement).focus();
		await userEvent.keyboard('{Tab}');
		await expect.poll(() => document.activeElement).toBe(input());
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(panel()).toBeNull();
	});

	test('a press on nothing closes the picker and the input stays blurred', async () => {
		await open();
		const focused: number[] = [];
		input().addEventListener('focus', () => focused.push(1));
		await userEvent.click(page.getByTestId('outside'));
		await expect.poll(panel).toBeNull();
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(document.activeElement).toBe(document.body);
		expect(focused).toEqual([]);
		expect(panel()).toBeNull();
	});

	test('a press on a control leaves focus on that control', async () => {
		await open();
		await userEvent.click(page.getByTestId('other'));
		await expect.poll(panel).toBeNull();
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(document.activeElement).toBe(page.getByTestId('other').element());
	});

	test('Escape still returns to the input', async () => {
		await open();
		await userEvent.keyboard('{Escape}');
		await expect.poll(panel).toBeNull();
		await expect.poll(() => document.activeElement).toBe(input());
		expect(panel()).toBeNull();
	});
});
