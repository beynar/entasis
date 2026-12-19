import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import Harness from '../../Theme/ThemeProviderHarness.test.svelte';
import FileInput from './FileInput.svelte';

test('a paperclip opens the picker once, validates files and respects read-only and disabled', async () => {
	const onValueChange = vi.fn();
	const onReject = vi.fn();
	const { rerender } = await render(Harness, {
		props: {
			component: FileInput as unknown as Component<Record<string, unknown>>,
			variant: 'button',
			button: { squared: true, label: 'Attach' },
			types: ['.txt'],
			onValueChange,
			onReject
		}
	});
	const picker = document.querySelector<HTMLInputElement>('input[type=file]')!;
	const button = document.querySelector<HTMLButtonElement>('button[aria-label="Attach"]')!;
	expect(button.textContent?.trim()).toBe('');
	expect(button.querySelector('svg')).not.toBeNull();
	const click = vi.spyOn(picker, 'click').mockImplementation(() => {});
	button.click();
	expect(click).toHaveBeenCalledTimes(1);
	const choose = (name: string) => {
		const data = new DataTransfer();
		data.items.add(new File(['file'], name));
		picker.files = data.files;
		picker.dispatchEvent(new Event('change', { bubbles: true }));
	};
	choose('bad.png');
	await expect.poll(() => onReject.mock.calls.length).toBe(1);
	expect(onValueChange).not.toHaveBeenCalled();
	choose('notes.txt');
	await expect.poll(() => onValueChange.mock.calls[0]?.[0]?.name).toBe('notes.txt');
	expect(picker.value).toBe('');
	expect(document.body.textContent).not.toContain('notes.txt');
	await rerender({ readOnly: true, showFiles: true });
	expect(document.body.textContent).toContain('notes.txt');
	expect(button.getAttribute('aria-disabled')).toBe('true');
	expect(button.disabled).toBe(false);
	button.click();
	expect(click).toHaveBeenCalledTimes(1);
	await rerender({ readOnly: false, disabled: true });
	expect(button.disabled).toBe(true);
	expect(picker.disabled).toBe(true);
});
