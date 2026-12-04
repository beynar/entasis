// DocumentEditor's version history in real engines (Chromium and WebKit): the panel opened from the
// handle and the palette, its versions listed with their editors, the selected one previewed with
// its changes since, a restore confirmed (or cancelled) and undone on a local page, a reader
// without Restore, the list against the APG listbox pattern left to right and right to left, and
// the panel's code loaded only once it opens.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { JSONDoc } from 'edytor';
import { checkPattern } from '$lib/testing/apg.test-helper.js';
import Harness from './DocumentEditorHarness.test.svelte';
import type { DocumentEditorApi } from './documentEditor.api.js';
import type { DocumentEditorProps } from './documentEditor.props.js';
import { memoryHistory, type MemoryHistory } from './documentEditor.history.test-helper.js';

const loads = vi.hoisted(() => ({ count: 0 }));
vi.mock('./documentEditor.history.js', async (importOriginal) => {
	loads.count++;
	return await importOriginal();
});

const block = (id: string, text: string) => ({
	id,
	type: 'paragraph',
	content: [{ text }]
});
const doc = (...blocks: ReturnType<typeof block>[]): JSONDoc => ({ children: blocks });

const people = [
	{ id: 'ada', label: 'Ada Lovelace' },
	{ id: 'grace', label: 'Grace Hopper' }
];
// Today's page, and two versions of it: the older one before "Second" was written.
const page = () => doc(block('a', 'First draft'), block('b', 'Second thoughts'));
const versions = () => [
	{ doc: doc(block('a', 'First')), at: Date.UTC(2026, 9, 6, 8), editors: ['ada'] },
	{
		doc: doc(block('a', 'First draft'), block('b', 'Second')),
		at: Date.UTC(2026, 9, 7, 15),
		editors: ['ada', 'grace']
	}
];

const frames = (count = 2) =>
	new Promise<void>((resolve) => {
		const step = (left: number) =>
			left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
		step(count);
	});
const shown = (selector: string) => document.querySelector<HTMLElement>(selector);
const options = () => [...document.querySelectorAll<HTMLElement>('[data-document-editor-version]')];
const pageText = () =>
	shown('[data-entasis-document-editor]:not([data-document-editor-history]) [data-edytor]')
		?.textContent ?? '';
/** The button whose text is `text` (the confirmation's Restore or Cancel). */
const button = (text: string) =>
	[...document.querySelectorAll<HTMLElement>('button')].find(
		(one) => one.textContent?.trim() === text
	);
/** Answers the restore's question. */
const answer = async (text: 'Restore' | 'Cancel') => {
	await expect.poll(() => button(text)).toBeTruthy();
	await userEvent.click(button(text)!);
};
const previewText = () =>
	shown('[data-document-editor-history="preview"] [data-edytor]')?.textContent ?? '';

type Mounted = { api: DocumentEditorApi; store: MemoryHistory; value: () => unknown };

const mount = async (props: Partial<DocumentEditorProps> & { dir?: 'ltr' | 'rtl' } = {}) => {
	let api: DocumentEditorApi | undefined;
	const onValueChange = vi.fn();
	const store = memoryHistory(versions());
	render(Harness, {
		props: {
			defaultValue: page(),
			people,
			history: store,
			onApi: (handle: DocumentEditorApi) => (api = handle),
			onValueChange,
			...props
		}
	});
	await expect.poll(() => api?.ready).toBe(true);
	await frames();
	return { api: api!, store, value: () => onValueChange.mock.lastCall?.[0] } satisfies Mounted;
};

/** Opens the panel from the handle and waits for its newest version's preview. */
const open = async (api: DocumentEditorApi) => {
	expect(api.openHistory()).toBe(true);
	await expect.poll(() => options().length, { timeout: 10_000 }).toBe(2);
	await expect.poll(() => previewText()).toContain('Second');
};

describe('DocumentEditor version history', () => {
	// First in the file: the module cache is the file's, so nothing has imported it yet.
	test('the panel loads only once it opens', async () => {
		const { api } = await mount();
		expect(loads.count).toBe(0);
		await open(api);
		expect(loads.count).toBeGreaterThan(0);
	});

	test('without history there is no panel to open', async () => {
		const { api } = await mount({ history: undefined });
		expect(api.openHistory()).toBe(false);
	});

	test('lists the versions, newest first, with their editors, and previews the newest', async () => {
		const { api } = await mount();
		await open(api);
		const [newest, oldest] = options();
		expect(newest!.getAttribute('aria-selected')).toBe('true');
		expect(newest!.hasAttribute('data-selected')).toBe(true);
		expect(newest!.textContent).toContain('Ada Lovelace');
		expect(newest!.textContent).toContain('Grace Hopper');
		expect(newest!.textContent).toContain('2 blocks');
		expect(oldest!.textContent).toContain('1 block');
		expect(oldest!.textContent).toContain('Morning');
		// The page changed "Second" into "Second thoughts" since: one block changed.
		await expect
			.poll(() => shown('[data-testid="history-legend"]')?.textContent)
			.toContain('1 changed since');
	});

	test('selecting an older version previews it with what changed since', async () => {
		const { api } = await mount();
		await open(api);
		await userEvent.click(options()[1]!);
		await expect.poll(() => options()[1]!.getAttribute('aria-selected')).toBe('true');
		// The page added block b since, and changed block a.
		await expect
			.poll(() => shown('[data-testid="history-legend"]')?.textContent)
			.toContain('1 added since');
		expect(shown('[data-testid="history-legend"]')?.textContent).toContain('1 changed since');
		expect(previewText()).toContain('First');
	});

	test('history:document-editor.restore a confirmed restore writes the version into the local page, and Undo restore takes it back', async () => {
		const { api, store, value } = await mount();
		await open(api);
		await userEvent.click(options()[1]!);
		await expect.poll(() => previewText()).toContain('First');
		await userEvent.click(shown('[data-testid="history-restore"]')!);
		await answer('Restore');
		await expect.poll(() => store.restored).toEqual(['v1']);
		await expect.poll(() => pageText()).not.toContain('Second');
		expect(pageText()).toContain('First');
		await expect
			.poll(() => shown('[data-testid="history-status"]')?.textContent)
			.toContain('Version restored.');
		expect(JSON.stringify(value())).toContain('"id":"a"');
		expect(JSON.stringify(value())).not.toContain('Second');
		// The restored page is the version: nothing differs any more.
		await expect
			.poll(() => shown('[data-testid="history-legend"]')?.textContent)
			.toContain('Same as the current document');

		await userEvent.click(shown('[data-testid="history-undo"]')!);
		await expect.poll(() => store.undone).toBe(1);
		await expect.poll(() => pageText()).toContain('Second thoughts');
		await expect
			.poll(() => shown('[data-testid="history-status"]')?.textContent)
			.toContain('Restore undone.');
	});

	test('a cancelled restore leaves the page and the store alone', async () => {
		const { api, store } = await mount();
		await open(api);
		await userEvent.click(options()[1]!);
		await expect.poll(() => previewText()).toContain('First');
		await userEvent.click(shown('[data-testid="history-restore"]')!);
		await answer('Cancel');
		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(store.restored).toEqual([]);
		expect(pageText()).toContain('Second thoughts');
	});

	test('restoring the version the page already is tells so, without asking the store', async () => {
		const { api, store } = await mount({
			defaultValue: doc(block('a', 'First draft'), block('b', 'Second'))
		});
		await open(api);
		await userEvent.click(shown('[data-testid="history-restore"]')!);
		await answer('Restore');
		await expect
			.poll(() => shown('[data-testid="history-status"]')?.textContent)
			.toContain('already matches');
		expect(store.restored).toEqual([]);
	});

	test('the palette opens it', async () => {
		const { api } = await mount();
		api.focus('end');
		expect(api.openCommandPalette()).toBe(true);
		await expect.poll(() => shown('[role="dialog"] [role="option"]')).not.toBeNull();
		await userEvent.keyboard('Version history');
		await expect
			.poll(() =>
				[...document.querySelectorAll<HTMLElement>('[role="option"]')].some((option) =>
					option.textContent?.includes('Version history')
				)
			)
			.toBe(true);
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => options().length, { timeout: 10_000 }).toBe(2);
	});

	test('a reader previews the versions without Restore', async () => {
		const { api } = await mount({ readOnly: true });
		await open(api);
		expect(shown('[data-testid="history-restore"]')).toBeNull();
	});

	test('a store that cannot be reached says so', async () => {
		const { api, store } = await mount();
		await open(api);
		store.fail = true;
		await userEvent.click(options()[1]!);
		await expect
			.poll(() => shown('[data-testid="history-status"]')?.textContent)
			.toContain('could not be reached');
		expect(shown('[data-testid="history-status"]')?.hasAttribute('data-failed')).toBe(true);
	});
});

describe.each(['ltr', 'rtl'] as const)('a11y:document-editor.history-keyboard (%s)', (dir) => {
	test('the versions follow the listbox pattern', async () => {
		const { api } = await mount({ dir });
		await open(api);
		await checkPattern(shown('[data-testid="history-list"]')!, 'listbox', {
			dir,
			// The versions are dates: no typeahead, as in edytor's panel.
			typeahead: false
		});
	});

	test('arrows move the selection and the preview follows it', async () => {
		const { api } = await mount({ dir });
		await open(api);
		options()[0]!.focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.poll(() => options()[1]!.getAttribute('aria-selected')).toBe('true');
		expect(document.activeElement).toBe(options()[1]);
		// The older version is previewed: the page's block b was added since.
		await expect
			.poll(() => shown('[data-testid="history-legend"]')?.textContent)
			.toContain('1 added since');
		await userEvent.keyboard('{Home}');
		await expect.poll(() => options()[0]!.getAttribute('aria-selected')).toBe('true');
	});
});
