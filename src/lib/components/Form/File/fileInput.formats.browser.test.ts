import '../../../../app.css';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import Harness from '../../Theme/ThemeProviderHarness.test.svelte';
import FileInput from './FileInput.svelte';

const mount = (files: File[]) =>
	render(Harness, {
		props: {
			component: FileInput as unknown as Component<Record<string, unknown>>,
			label: 'Files',
			mode: 'multiple',
			maxFiles: 10,
			types: ['*/*'],
			defaultValue: files
		}
	});
const formats = () =>
	[...document.querySelectorAll<HTMLElement>('[data-slot="file-format"]')].map(
		(node) => node.dataset.format
	);
const nameLeft = (name: string) =>
	[...document.querySelectorAll<HTMLElement>('.truncate')]
		.find((node) => node.textContent === name)!
		.getBoundingClientRect().left;

test('a chosen file shows its format, an image its preview, and their names line up', async () => {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 4;
	const png = await new Promise<Blob>((done) => canvas.toBlob((blob) => done(blob!)));
	mount([
		new File([png], 'photo.png', { type: 'image/png' }),
		new File(['x'], 'plan.pdf', { type: 'application/pdf' }),
		new File(['not an image'], 'IMG_2041.heic', { type: 'image/heic' })
	]);
	// The browser cannot decode the last one: its preview gives way to its format.
	await expect.poll(formats).toEqual(['pdf', 'heic']);
	expect(document.querySelectorAll('img')).toHaveLength(1);
	expect(nameLeft('plan.pdf')).toBeCloseTo(nameLeft('photo.png'), 0);
	expect(nameLeft('IMG_2041.heic')).toBeCloseTo(nameLeft('photo.png'), 0);
});
