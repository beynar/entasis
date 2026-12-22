import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import Harness from './ImageCropperHarness.test.svelte';
import type ImageCropper from './ImageCropper.svelte';
import type { ImageCropperProps } from './imageCropper.props.js';
const svg =
	'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><path fill="red" d="M0 0h200v200H0z"/><path fill="blue" d="M200 0h200v200H200z"/></svg>';
const src = 'data:image/svg+xml,' + encodeURIComponent(svg);
const button = (name: string) => page.getByRole('button', { name, exact: true });
async function mount(props: Partial<ImageCropperProps> = {}) {
	const ready = vi.fn<(api: ReturnType<typeof ImageCropper>) => void>();
	const onValueChange = vi.fn();
	await renderInBrowser(Harness, { src, ready, onValueChange, ...props });
	await expect.poll(() => ready.mock.calls.length).toBe(1);
	const api = ready.mock.calls[0][0];
	const surface = document.querySelector<HTMLElement>('[data-slot=crop-surface]')!;
	await expect.poll(() => surface.clientWidth).toBeGreaterThan(0);
	return { api, surface, onValueChange };
}
test('a11y:image-cropper.keys eight focusable handles resize in source pixels and the toolbar has no slider', async () => {
	const { api, surface, onValueChange } = await mount();
	expect(surface.querySelectorAll('[data-handle]')).toHaveLength(9);
	expect(document.querySelector('[role=slider]')).toBeNull();
	expect(onValueChange).not.toHaveBeenCalled();
	await userEvent.click(button('Resize right'));
	await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
	expect(api.getCrop()?.width).toBeCloseTo(310);
	expect(onValueChange).toHaveBeenCalledTimes(1);
	await userEvent.keyboard('+');
	expect(api.getCrop()!.width).toBeCloseTo(310 / 1.2);
	await userEvent.keyboard('-');
	expect(api.getCrop()!.width).toBeCloseTo(310);
	await userEvent.click(button('Zoom in'));
	expect(api.getCrop()!.width).toBeLessThan(310);
	await userEvent.click(button('Reset'));
	expect(api.getCrop()?.width).toBeCloseTo(320);
});
test('two fingers zoom and lifting one continues the gesture without stale capture', async () => {
	const { api, surface } = await mount();
	// Synthetic pointer ids are not active device pointers and cannot take real capture.
	vi.spyOn(surface, 'setPointerCapture').mockImplementation(() => {});
	const box = surface.getBoundingClientRect();
	function touch(type: string, id: number, x: number) {
		surface.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				cancelable: true,
				pointerType: 'touch',
				pointerId: id,
				button: 0,
				clientX: box.left + x * box.width,
				clientY: box.top + box.height / 2
			})
		);
	}
	touch('pointerdown', 1, 0.4);
	touch('pointerdown', 2, 0.6);
	touch('pointermove', 1, 0.3);
	touch('pointermove', 2, 0.7);
	touch('pointerup', 2, 0.7);
	expect(api.getCrop()!.width).toBeCloseTo(160, 0);
	const old = api.getCrop()!.x;
	touch('pointermove', 1, 0.36);
	touch('pointerup', 1, 0.36);
	expect(api.getCrop()!.x).toBeLessThan(old);
	await expect.poll(() => surface.closest('[data-dragging]')).toBeNull();
});
test('a Blob can be cropped, rotated and exported directly as a correctly oriented file', async () => {
	const { api } = await mount({ src: new Blob([svg], { type: 'image/svg+xml' }) });
	api.rotate();
	const file = await api.toFile('crop.png', { maxHeight: 160 });
	expect(file.name).toBe('crop.png');
	expect(file.type).toBe('image/png');
	const image = await createImageBitmap(file);
	expect([image.width, image.height]).toEqual([80, 160]);
	const canvas = document.createElement('canvas');
	canvas.width = 80;
	canvas.height = 160;
	const ctx = canvas.getContext('2d')!;
	ctx.drawImage(image, 0, 0);
	expect(ctx.getImageData(40, 20, 1, 1).data[0]).toBe(255);
	expect(ctx.getImageData(40, 140, 1, 1).data[2]).toBe(255);
	image.close();
});
test('a read-only round avatar preserves transparency, including after attempted changes', async () => {
	const { api, onValueChange } = await mount({ shape: 'circle', readOnly: true });
	api.rotate();
	api.zoomBy(2);
	expect(onValueChange).not.toHaveBeenCalled();
	const image = await createImageBitmap(await api.toBlob({ maxWidth: 64 }));
	expect(image.height).toBe(64);
	const ctx = document.createElement('canvas').getContext('2d')!;
	ctx.drawImage(image, 0, 0);
	expect(ctx.getImageData(0, 0, 1, 1).data[3]).toBe(0);
	expect(ctx.getImageData(32, 32, 1, 1).data[3]).toBe(255);
	image.close();
});
test('a failed source can be replaced without retaining its error', async () => {
	const ready = vi.fn();
	const view = await renderInBrowser(Harness, { ready, src: 'data:image/png;base64,IA==' });
	await expect.element(page.getByText('Could not load the image.')).toBeVisible();
	await view.rerender({ ready, src });
	await expect.element(button('Resize right')).toBeVisible();
	expect(ready).toHaveBeenCalledTimes(1);
});

test('returning to the same file never mounts a revoked object URL', async () => {
	const file = new Blob([svg], { type: 'image/svg+xml' });
	const ready = vi.fn(),
		onerror = vi.fn();
	const view = await renderInBrowser(Harness, { ready, onerror, src: file });
	await expect.poll(() => ready.mock.calls.length).toBe(1);
	const surface = document.querySelector<HTMLElement>('[data-slot=crop-surface]')!;
	const original = surface.querySelector('img')!.src;
	await view.rerender({ ready, onerror, src });
	await expect.poll(() => ready.mock.calls.length).toBe(2);
	const mounted: string[] = [];
	const observer = new MutationObserver((changes) => {
		for (const change of changes)
			for (const node of change.addedNodes)
				if (node instanceof HTMLImageElement) mounted.push(node.src);
	});
	observer.observe(surface, { childList: true, subtree: true });
	try {
		await view.rerender({ ready, onerror, src: file });
		await expect.poll(() => ready.mock.calls.length).toBe(3);
		expect(mounted).not.toContain(original);
		expect(surface.querySelector('img')!.src).not.toBe(original);
		expect(onerror).not.toHaveBeenCalled();
	} finally {
		observer.disconnect();
	}
});
