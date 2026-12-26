import '@testing-library/jest-dom/vitest';
import { fireEvent, screen } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import { renderInTheme } from '$lib/components/Theme/renderInTheme.test-helper.js';
import TextArea from './TextArea.svelte';

test('Enter that accepts a word of an input method does not call onPressEnter', async () => {
	const onPressEnter = vi.fn();
	renderInTheme(TextArea, { label: 'Message', onPressEnter });
	const textarea = screen.getByRole('textbox', { name: 'Message' });

	// The browser keeps this key for the input method; Safari reports it with keyCode 229 alone.
	expect(await fireEvent.keyDown(textarea, { key: 'Enter', isComposing: true })).toBe(true);
	expect(await fireEvent.keyDown(textarea, { key: 'Enter', keyCode: 229 })).toBe(true);
	expect(onPressEnter).not.toHaveBeenCalled();

	await fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
	expect(onPressEnter).not.toHaveBeenCalled();
	await fireEvent.keyDown(textarea, { key: 'Enter' });
	expect(onPressEnter).toHaveBeenCalledOnce();
});
