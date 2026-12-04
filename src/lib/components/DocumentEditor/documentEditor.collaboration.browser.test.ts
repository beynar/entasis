// DocumentEditor's collaborative half, in real browsers: a local editor never imports it, and two
// editors on one in-process shared document (edytor's `createDocument`) show each other's edits,
// the document, not a parent's value, being the source of truth.
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Harness from './DocumentEditorHarness.test.svelte';
import CollaborationHarness from './DocumentEditorCollaborationHarness.test.svelte';
import type { DocumentEditorApi } from './documentEditor.api.js';

const loads = vi.hoisted(() => ({ count: 0 }));
vi.mock('./documentEditor.collaboration.js', async (importOriginal) => {
	loads.count++;
	return await importOriginal();
});

const text = (which: 'first' | 'second') =>
	document.querySelector(`[data-testid="${which}"] [data-edytor]`)?.textContent ?? '';

describe('DocumentEditor collaboration', () => {
	// First in the file: the module cache is the file's, so nothing has imported it yet.
	test('a local editor never loads the collaborative module', async () => {
		let api: DocumentEditorApi | undefined;
		render(Harness, {
			props: {
				defaultValue: { children: [{ type: 'paragraph', content: [{ text: 'Local' }] }] },
				onApi: (handle: DocumentEditorApi) => (api = handle)
			}
		});
		await expect.poll(() => api?.ready).toBe(true);
		api!.focus('end');
		await userEvent.keyboard(' text');
		await expect.poll(() => api?.getText()).toContain('Local text');
		expect(api?.collaborative).toBe(false);
		expect(document.querySelector('[data-collaborative]')).toBeNull();
		expect(loads.count).toBe(0);
	});

	test('both editors show the shared document', async () => {
		let apis: (DocumentEditorApi | undefined)[] = [];
		render(CollaborationHarness, { props: { onApis: (...both) => (apis = both) } });
		// The collaborative chunk's first import.
		await expect.poll(() => text('second'), { timeout: 10_000 }).toContain('Shared draft');
		expect(text('first')).toContain('Shared draft');
		// Loaded once asked (two concurrent first imports may each run the mock's factory).
		expect(loads.count).toBeGreaterThan(0);
		await expect.poll(() => apis.every((api) => api?.ready && api.collaborative)).toBe(true);
		expect(document.querySelectorAll('[data-collaborative]').length).toBe(2);
	});

	test('an edit in one editor reaches the other, which publishes it as its value', async () => {
		const onSecondChange = vi.fn();
		let apis: (DocumentEditorApi | undefined)[] = [];
		render(CollaborationHarness, {
			props: { onSecondChange, onApis: (...both) => (apis = both) }
		});
		await expect.poll(() => apis[0]?.ready && apis[1]?.ready).toBe(true);
		await expect.poll(() => text('second')).toContain('Shared draft');
		apis[0]!.focus('end');
		await userEvent.keyboard(' and more');
		await expect.poll(() => text('second')).toContain('Shared draft and more');
		await expect
			.poll(() => JSON.stringify(onSecondChange.mock.lastCall?.[0] ?? null))
			.toContain('Shared draft and more');
	});

	test("a parent's new value does not replace the shared document", async () => {
		let apis: (DocumentEditorApi | undefined)[] = [];
		render(CollaborationHarness, { props: { onApis: (...both) => (apis = both) } });
		await expect.poll(() => apis[0]?.ready && apis[1]?.ready).toBe(true);
		await userEvent.click(document.querySelector('[data-testid="set-first"]')!);
		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(text('first')).toContain('Shared draft');
		expect(text('first')).not.toContain('From the parent');
		expect(text('second')).toContain('Shared draft');
	});
});
