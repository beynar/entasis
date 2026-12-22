import { afterEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import Harness from '../components/Theme/ThemeProviderHarness.test.svelte';
import Code from '../components/Code/Code.svelte';
import JsonEditor from '../components/Form/JsonEditor/JsonEditor.svelte';

const writeText = vi.fn<(text: string) => Promise<void>>();
const fallback = vi.fn<() => boolean>();
function stubClipboard() {
	writeText.mockReset().mockRejectedValue(new Error('Unavailable'));
	fallback.mockReset().mockReturnValue(false);
	Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
	Object.defineProperty(document, 'execCommand', { value: fallback, configurable: true });
}
afterEach(() => {
	Reflect.deleteProperty(navigator, 'clipboard');
	Reflect.deleteProperty(document, 'execCommand');
});
const control = () => document.querySelector<HTMLButtonElement>('button[aria-label^="Copy"]')!;
const mountCode = () =>
	render(Harness, {
		props: { component: Code as unknown as Component<Record<string, unknown>>, code: 'let n = 1;' }
	});
for (const name of ['Code', 'JsonEditor']) {
	test(`${name} announces a refused retry and keeps focus on its copy button`, async () => {
		stubClipboard();
		if (name === 'Code') await mountCode();
		else
			await render(Harness, {
				props: {
					component: JsonEditor as unknown as Component<Record<string, unknown>>,
					defaultValue: { x: 1 }
				}
			});
		const button = control();
		expect(button.type).toBe('button');
		const label = () => button.getAttribute('aria-label');
		button.focus();
		writeText.mockResolvedValueOnce();
		button.click();
		await expect.poll(label).toBe('Copied');
		button.click();
		await expect.poll(label).toBe('Copy failed');
		await expect
			.poll(() =>
				Array.from(document.querySelectorAll('[aria-live]')).some(
					(el) => el.textContent === 'Copy failed'
				)
			)
			.toBe(true);
		expect(document.activeElement).toBe(button);
		fallback.mockReturnValueOnce(true);
		button.click();
		await expect.poll(label).toBe('Copied');
		expect(document.activeElement).toBe(button);
	});
}
test('fallback preserves the current field selection and leaves intentional focus changes alone', async () => {
	stubClipboard();
	await mountCode();
	const button = control();
	const input = document.createElement('input');
	document.body.append(input);
	try {
		input.value = 'abcd';
		button.focus();
		button.click();
		input.focus();
		input.setSelectionRange(1, 3, 'backward');
		await expect.poll(() => fallback.mock.calls.length).toBe(1);
		expect(document.activeElement).toBe(input);
		expect([input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual([
			1,
			3,
			'backward'
		]);
		fallback.mockImplementationOnce(() => {
			button.focus();
			return false;
		});
		button.click();
		await expect.poll(() => fallback.mock.calls.length).toBe(2);
		expect(document.activeElement).toBe(button);
	} finally {
		input.remove();
	}
});

test('a late reply cannot confirm a newer failure or copy obsolete content through fallback', async () => {
	stubClipboard();
	const { rerender } = await mountCode();
	const button = control();
	const first = Promise.withResolvers<void>();
	writeText.mockReturnValueOnce(first.promise);
	button.click();
	button.click();
	await expect.poll(() => fallback.mock.calls.length).toBe(1);
	first.resolve();
	await first.promise;
	await expect.poll(() => button.getAttribute('aria-label')).toBe('Copy failed');
	const old = Promise.withResolvers<void>();
	writeText.mockReturnValueOnce(old.promise);
	button.click();
	await rerender({ code: 'let n = 2;' });
	old.reject(new Error('Delayed denial'));
	await old.promise.catch(() => {});
	expect(fallback).toHaveBeenCalledTimes(1);
	expect(button.getAttribute('aria-label')).toBe('Copy');
});
