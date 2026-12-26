// DocumentEditor in real engines (Chromium and WebKit): its entasis menus driven by edytor's
// controllers (slash menu, block menu, toolbar and link card, mentions, comments, find), the Mod+K
// palette, read-only, and the value round trip.
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createMemoryCommentsClient } from 'edytor';
import type { JsonDoc } from 'edytor/core';
import Harness from './DocumentEditorHarness.test.svelte';
import type { DocumentEditorApi } from './documentEditor.api.js';
import type { DocumentEditorProps } from './documentEditor.props.js';

const paragraph = (text: string) => ({ type: 'paragraph', runs: [{ text }] });
const doc = (...texts: string[]): JsonDoc => ({ children: texts.map(paragraph) });

const editor = () => document.querySelector<HTMLElement>('[data-edytor]')!;
const blocks = () => [...document.querySelectorAll<HTMLElement>('[data-edytor-block]')];
const blockOf = (text: string) => blocks().find((block) => block.textContent?.includes(text))!;
const shown = (selector: string) => document.querySelector<HTMLElement>(selector);
const frames = (count = 2) =>
	new Promise<void>((resolve) => {
		const step = (left: number) =>
			left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
		step(count);
	});

type Mounted = { api: DocumentEditorApi; value: () => unknown };

const mount = async (props: Partial<DocumentEditorProps> = {}): Promise<Mounted> => {
	let api: DocumentEditorApi | undefined;
	const onValueChange = vi.fn();
	render(Harness, {
		props: {
			defaultValue: doc('Hello world'),
			onApi: (handle: DocumentEditorApi) => (api = handle),
			onValueChange,
			...props
		}
	});
	await expect.poll(() => api?.ready).toBe(true);
	await frames();
	return { api: api!, value: () => onValueChange.mock.lastCall?.[0] };
};

/** Puts the caret at the end of the block holding `text`. */
const caretAtEnd = async (text: string) => {
	const block = blockOf(text);
	const leaf =
		[...block.querySelectorAll('[data-edytor-content], [data-edytor-text], p, h1, h2, h3, div')].at(
			0
		) ?? block;
	await userEvent.click(leaf);
	const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
	let last: Text | null = null;
	for (let node = walker.nextNode(); node; node = walker.nextNode()) last = node as Text;
	if (last) {
		const range = document.createRange();
		range.setStart(last, last.length);
		range.collapse(true);
		getSelection()!.removeAllRanges();
		getSelection()!.addRange(range);
	}
	await frames();
};

/** Selects `word` inside the editor's text. */
const selectWord = async (word: string) => {
	await userEvent.click(editor());
	const walker = document.createTreeWalker(editor(), NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const at = node.textContent!.indexOf(word);
		if (at === -1) continue;
		const range = document.createRange();
		range.setStart(node, at);
		range.setEnd(node, at + word.length);
		getSelection()!.removeAllRanges();
		getSelection()!.addRange(range);
		document.dispatchEvent(new Event('selectionchange'));
		await frames(3);
		return;
	}
	throw new Error(`no "${word}" in the editor`);
};

const json = (mounted: Mounted) => JSON.stringify(mounted.api.getJSON());

describe('DocumentEditor', () => {
	test('the slash menu inserts a block', async () => {
		const mounted = await mount();
		await caretAtEnd('Hello world');
		await userEvent.keyboard('{Enter}/head');
		await expect.poll(() => shown('[data-testid="slash-menu"]')).not.toBeNull();
		const first = shown('[data-testid="slash-menu-item"]');
		expect(first?.getAttribute('data-command-id')).toMatch(/heading/);
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => shown('[data-testid="slash-menu"]')).toBeNull();
		await expect.poll(() => json(mounted)).toContain('"type":"heading"');
	});

	test('a menu is an entasis Popover in the top layer, inside the overlay host, and leaves with its exit', async () => {
		await mount();
		await caretAtEnd('Hello world');
		await userEvent.keyboard('{Enter}/');
		await expect.poll(() => shown('[data-testid="slash-menu"]')?.dataset.side).toBeTruthy();
		const menu = shown('[data-testid="slash-menu"]')!;
		const root = menu.closest<HTMLElement>('[popover]')!;
		// In the top layer, so a sticky header or a stacking context of the page never covers it,
		// and still in edytor's host, whose DOM containment tells chrome from the page.
		expect(root.matches(':popover-open')).toBe(true);
		expect(root.closest('[data-edytor-slash-menu-host]')).not.toBeNull();
		expect(menu.parentElement?.getAttribute('data-open')).not.toBeNull();
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => shown('[data-testid="slash-menu"]')).toBeNull();
		// Its copy plays the Popover's exit: it names, announces and matches nothing, then goes.
		const copy = document.querySelector<HTMLElement>('[data-edytor-slash-menu-host] [popover]');
		if (copy) {
			expect(copy.inert).toBe(true);
			expect(copy.querySelector('[role], [id], [data-testid]')).toBeNull();
		}
		await expect
			.poll(() => document.querySelector('[data-edytor-slash-menu-host] [popover]'))
			.toBeNull();
	});

	test('a11y:document-editor.menus-keyboard arrows move the slash menu and Escape closes it, the caret kept', async () => {
		await mount();
		await caretAtEnd('Hello world');
		await userEvent.keyboard('{Enter}/');
		await expect.poll(() => shown('[data-testid="slash-menu"]')).not.toBeNull();
		const highlighted = () =>
			shown('[data-testid="slash-menu-item"][data-highlighted="true"]')?.dataset.commandId;
		const before = highlighted();
		await userEvent.keyboard('{ArrowDown}');
		await expect.poll(highlighted).not.toBe(before);
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => shown('[data-testid="slash-menu"]')).toBeNull();
		expect(editor().contains(document.activeElement) || document.activeElement === editor()).toBe(
			true
		);
	});

	test('the block menu turns a block into a heading', async () => {
		const mounted = await mount({ defaultValue: doc('First block', 'Second block') });
		await userEvent.hover(blockOf('Second block'));
		await expect.poll(() => shown('[data-testid="block-handle"]:not([hidden])')).not.toBeNull();
		await userEvent.click(shown('[data-testid="block-handle"]:not([hidden])')!);
		await expect.poll(() => shown('[data-testid="block-menu"]')).not.toBeNull();
		await userEvent.click(shown('[data-testid="block-menu-turn"]')!);
		await expect.poll(() => shown('[data-testid="block-menu-flyout"]')).not.toBeNull();
		const heading = [
			...document.querySelectorAll<HTMLElement>(
				'[data-testid="block-menu-flyout"] [role^="menuitem"]'
			)
		].find((row) => /heading 1/i.test(row.textContent ?? ''));
		await userEvent.click(heading!);
		await expect.poll(() => json(mounted)).toMatch(/"type":"heading"[^}]*\}[^]*Second block/);
	});

	test('the toolbar bolds the selection and adds a link, shown by the link card', async () => {
		const mounted = await mount();
		await selectWord('world');
		await expect.poll(() => shown('[data-testid="selection-toolbar"]')).not.toBeNull();
		await userEvent.click(shown('[data-testid="toolbar-bold"]')!);
		await expect.poll(() => json(mounted)).toMatch(/"bold":true/);

		await selectWord('Hello');
		await expect.poll(() => shown('[data-testid="toolbar-link"]')).not.toBeNull();
		await userEvent.click(shown('[data-testid="toolbar-link"]')!);
		const input = await vi.waitFor(() => {
			const found = shown('[data-testid="toolbar-link-input"]') as HTMLInputElement | null;
			if (!found) throw new Error('no link field');
			return found;
		});
		await userEvent.fill(input, 'https://example.com');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => json(mounted)).toContain('https://example.com');

		await userEvent.hover(editor().querySelector('a')!);
		await expect.poll(() => shown('[data-testid="link-card"]')).not.toBeNull();
		expect(shown('[data-testid="link-card"]')!.textContent).toContain('https://example.com');
	});

	test('a11y:document-editor.command-palette Mod+K opens the palette, a command runs at the caret and focus returns', async () => {
		const mounted = await mount();
		await caretAtEnd('Hello world');
		await userEvent.keyboard('{ControlOrMeta>}k{/ControlOrMeta}');
		await expect.poll(() => page.getByRole('dialog').query()).not.toBeNull();
		await userEvent.keyboard('Heading 2');
		await expect
			.poll(() => document.querySelector('[role="dialog"] [role="option"][data-highlighted]'))
			.not.toBeNull();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => page.getByRole('dialog').query(), { timeout: 5_000 }).toBeNull();
		await expect.poll(() => json(mounted)).toMatch(/"level":2/);
		await expect
			.poll(() => editor().contains(document.activeElement) || document.activeElement === editor())
			.toBe(true);
	});

	test('commandPalette={false} leaves Mod+K to the page', async () => {
		const mounted = await mount({ commandPalette: false });
		await caretAtEnd('Hello world');
		await userEvent.keyboard('{ControlOrMeta>}k{/ControlOrMeta}');
		await frames(4);
		expect(page.getByRole('dialog').query()).toBeNull();
		expect(mounted.api.openCommandPalette()).toBe(false);
	});

	test('the find bar counts the matches', async () => {
		const mounted = await mount({ defaultValue: doc('one two one', 'one') });
		expect(mounted.api.openFind('one')).toBe(true);
		await expect.poll(() => shown('[data-testid="find-bar"]')).not.toBeNull();
		await expect.poll(() => shown('[data-testid="find-count"]')?.textContent).toBe('1/3');

		// Enter that accepts a word of an input method is not the Enter that looks further.
		const query = shown('[data-testid="find-bar"]')!.querySelector('input')!;
		const enter = (isComposing: boolean) =>
			query.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', isComposing, bubbles: true, cancelable: true })
			);
		enter(true);
		await frames(4);
		expect(shown('[data-testid="find-count"]')?.textContent).toBe('1/3');
		enter(false);
		await expect.poll(() => shown('[data-testid="find-count"]')?.textContent).toBe('2/3');
	});

	test('@ mentions a person', async () => {
		const mounted = await mount({
			people: [
				{ id: 'ada', label: 'Ada Lovelace' },
				{ id: 'grace', label: 'Grace Hopper' }
			]
		});
		await caretAtEnd('Hello world');
		await userEvent.keyboard(' @Gra');
		await expect.poll(() => shown('[data-testid="trigger-menu"]')).not.toBeNull();
		const items = () => [...document.querySelectorAll('[data-testid="trigger-menu-item"]')];
		await expect.poll(() => items().length).toBe(1);
		expect(items()[0]!.textContent).toContain('Grace Hopper');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => json(mounted)).toContain('"grace"');
	});

	test('comments: a thread is added and resolved with an in-memory client', async () => {
		const comments = createMemoryCommentsClient({ user: 'ada' });
		const mounted = await mount({
			comments,
			people: [{ id: 'ada', label: 'Ada Lovelace' }],
			user: 'ada'
		});
		await selectWord('world');
		await expect.poll(() => shown('[data-testid="toolbar-comment"]')).not.toBeNull();
		await userEvent.click(shown('[data-testid="toolbar-comment"]')!);
		const field = await vi.waitFor(() => {
			const found = shown('[data-testid="comment-field"]');
			if (!found) throw new Error('no comment field');
			return found;
		});
		await userEvent.click(field);
		await userEvent.keyboard('Looks good{Enter}');
		await expect.poll(() => shown('[data-edytor-comment-body]')?.textContent).toBe('Looks good');
		expect(shown('[data-edytor-comment-author]')?.textContent).toBe('Ada Lovelace');
		await userEvent.click(shown('[data-testid="comment-resolve"]')!);
		await expect.poll(() => shown('[data-testid="comment-resolve"]')).toBeNull();
		// The resolved thread is offered back from the palette.
		expect(mounted.api.openCommandPalette()).toBe(true);
		await expect
			.poll(() =>
				[...document.querySelectorAll('[role="dialog"] [role="option"]')].some((option) =>
					option.textContent?.includes('Show resolved comments')
				)
			)
			.toBe(true);
	});

	test('read-only: no handles, no editing, no palette', async () => {
		const mounted = await mount({ readOnly: true });
		expect(shown('[data-entasis-document-editor]')!.hasAttribute('data-readonly')).toBe(true);
		expect(editor().getAttribute('contenteditable')).not.toBe('true');
		await userEvent.hover(blockOf('Hello world'));
		await frames(4);
		expect(shown('[data-testid="block-handle"]:not([hidden])')).toBeNull();
		expect(mounted.api.readOnly).toBe(true);
		expect(mounted.api.insertText('nope')).toBe(false);
		expect(mounted.api.openCommandPalette()).toBe(false);
	});

	test('the value round trip: edits publish the document, a parent value replaces it', async () => {
		const mounted = await mount({ value: doc('Hello world') });
		expect(mounted.api.insertText('Added line')).toBe(true);
		await expect.poll(() => JSON.stringify(mounted.value())).toContain('Added line');
		await expect
			.poll(() => document.querySelector('[data-testid="value"]')?.textContent)
			.toContain('Added line');
		await userEvent.click(page.getByTestId('replace'));
		await expect.poll(() => editor().textContent).toBe('Replaced');
		expect(mounted.api.getText()).toBe('Replaced');
	});

	test('markdown values convert both ways', async () => {
		const mounted = await mount({
			format: 'markdown',
			defaultValue: '# Title\n\nSome **bold** text'
		});
		await expect.poll(() => editor()?.querySelector('h1')?.textContent).toBe('Title');
		expect(mounted.api.insertText('More')).toBe(true);
		await expect
			.poll(() => mounted.value())
			.toMatch(/^# Title\n\nSome \*\*bold\*\* text\n\nMore\n?$/);
		expect(await mounted.api.exportMarkdown()).toContain('# Title');
		expect(await mounted.api.exportHTML()).toContain('<h1');
	});

	test('the handle reads the outline and moves to a heading', async () => {
		const mounted = await mount({
			defaultValue: {
				children: [
					{ type: 'heading', id: 'intro', data: { level: 1 }, runs: [{ text: 'Intro' }] },
					paragraph('Body'),
					{ type: 'heading', id: 'next', data: { level: 2 }, runs: [{ text: 'Next' }] }
				]
			}
		});
		expect(mounted.api.outline()).toEqual([
			{ id: 'intro', level: 1, text: 'Intro' },
			{ id: 'next', level: 2, text: 'Next' }
		]);
		expect(mounted.api.goTo('next')).toBe(true);
		expect(mounted.api.goTo('missing')).toBe(false);
	});
});
