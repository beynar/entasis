import '../../../app.css';
import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import AIFilePreview from './AIFilePreview.svelte';

test('only a clipped file name needs a title, measured when hovered', async () => {
	const file = { name: 'plan.pdf' };
	const { container, rerender } = await render(AIFilePreview, { props: { file } });
	const label = container.querySelector<HTMLElement>('.truncate')!;
	await userEvent.hover(label);
	expect(label).not.toHaveAttribute('title');
	await userEvent.unhover(label);
	const name = 'Annual report for the entire international sales team.pdf';
	await rerender({ file, name });
	await userEvent.hover(label);
	expect(label).toHaveAttribute('title', name);
	await rerender({ file, name: 'budget.pdf' });
	await expect.poll(() => label.hasAttribute('title')).toBe(false);
	await rerender({ file, name });
	await expect.poll(() => label.title).toBe(name);
	await userEvent.unhover(label);
	expect(label).not.toHaveAttribute('title');
});

test('each file shows its format, and an image that cannot be decoded shows its own', async () => {
	const format = () => document.querySelector<HTMLElement>('[data-slot="file-format"]');
	const { container, rerender } = await render(AIFilePreview, {
		props: { file: { name: 'plan.pdf' } }
	});
	expect(format()?.dataset.kind).toBe('pdf');
	// The name beside it already says it.
	expect(format()).toHaveAttribute('aria-hidden', 'true');

	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 4;
	const png = await new Promise<Blob>((done) => canvas.toBlob((blob) => done(blob!)));
	const good = new File([png], 'photo.png', { type: 'image/png' });
	await rerender({ file: good });
	await expect.poll(() => container.querySelector('img')?.naturalWidth).toBe(4);
	expect(format()).toBeNull();

	const heic = new File(['not an image'], 'IMG_2041.heic', { type: 'image/heic' });
	await rerender({ file: heic });
	await expect.poll(() => format()?.dataset.format).toBe('heic');
	expect(container.querySelector('img')).toBeNull();

	await rerender({ file: good });
	await expect.poll(() => container.querySelector('img')?.naturalWidth).toBe(4);
});
