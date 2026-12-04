// DocumentEditor's menus against the APG patterns, left to right and right to left, in Chromium
// and WebKit (see `$lib/testing/apg.test-helper.ts`). edytor's controllers own the keys; these
// checks hold the entasis chrome to the roles, names and focus they publish.
import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import Harness from './DocumentEditorHarness.test.svelte';
import type { DocumentEditorApi } from './documentEditor.api.js';

const frames = (count = 2) =>
	new Promise<void>((resolve) => {
		const step = (left: number) =>
			left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
		step(count);
	});
const shown = (selector: string) => document.querySelector<HTMLElement>(selector);

const mount = async (dir: 'ltr' | 'rtl') => {
	let api: DocumentEditorApi | undefined;
	render(Harness, {
		props: {
			dir,
			defaultValue: {
				children: [
					{ type: 'paragraph', content: [{ text: 'First block' }] },
					{ type: 'paragraph', content: [{ text: 'Second block' }] }
				]
			},
			onApi: (handle: DocumentEditorApi) => (api = handle)
		}
	});
	await expect.poll(() => api?.ready).toBe(true);
	await frames();
};

const caretAtEndOf = async (text: string) => {
	const block = [...document.querySelectorAll<HTMLElement>('[data-edytor-block]')].find((one) =>
		one.textContent?.includes(text)
	)!;
	await userEvent.click(block);
	const leaf = block.querySelector('[data-edytor-text]')!.firstChild as Text;
	const range = document.createRange();
	range.setStart(leaf, leaf.length);
	getSelection()!.removeAllRanges();
	getSelection()!.addRange(range);
	await frames();
};

describe.each(['ltr', 'rtl'] as const)('a11y:document-editor.apg (%s)', (dir) => {
	test('the slash menu follows the listbox pattern, the editor keeping focus', async () => {
		await mount(dir);
		await caretAtEndOf('Second block');
		await userEvent.keyboard('{Enter}/');
		await expect.poll(() => shown('[data-testid="slash-menu"] [role="listbox"]')).not.toBeNull();
		await checkPattern(shown('[data-testid="slash-menu"] [role="listbox"]')!, 'listbox', {
			dir,
			// Typing filters the commands (the query follows the slash) rather than jumping.
			typeahead: false,
			// Home and End move the caret in the line being typed, as in any text field.
			skip: ['home-end', 'tab-stop']
		});
	});

	test('the block menu follows the menu pattern, its search field keeping focus', async () => {
		await mount(dir);
		const block = [...document.querySelectorAll<HTMLElement>('[data-edytor-block]')][1]!;
		await userEvent.hover(block);
		await expect.poll(() => shown('[data-testid="block-handle"]:not([hidden])')).not.toBeNull();
		const grip = shown('[data-testid="block-handle"]:not([hidden])')!;
		await userEvent.click(grip);
		await expect.poll(() => shown('[data-testid="block-menu"] [role="menu"]')).not.toBeNull();
		await checkPattern(shown('[data-testid="block-menu"] [role="menu"]')!, 'menu', {
			dir,
			trigger: grip,
			// Typing searches the actions in the field.
			typeahead: false,
			// edytor's block menu keeps focus in its search field and drives the rows (flyouts
			// included) with aria-activedescendant, so ArrowRight shows a flyout without moving
			// focus into it; Home and End edit the query. Escape (like a pick) gives focus back to
			// the document with the block selected, as Notion does, not to the grip, so the
			// Enter-reopens check that follows Escape cannot run. Open decision in the report.
			skip: ['home-end', 'submenu', 'escape', 'activation']
		});
	});

	test('the selection toolbar follows the toolbar pattern', async () => {
		await mount(dir);
		await userEvent.click(document.querySelector('[data-edytor]')!);
		const leaf = document.querySelector('[data-edytor-text]')!.firstChild as Text;
		const range = document.createRange();
		range.setStart(leaf, 0);
		range.setEnd(leaf, 5);
		getSelection()!.removeAllRanges();
		getSelection()!.addRange(range);
		await expect.poll(() => shown('[data-testid="selection-toolbar"]')).not.toBeNull();
		await userEvent.keyboard('{Alt>}{F10}{/Alt}');
		await expect
			.poll(() => shown('[data-testid="selection-toolbar"]')?.contains(document.activeElement))
			.toBe(true);
		await checkPattern(shown('[data-testid="selection-toolbar"]')!, 'toolbar', { dir });
	});
});
