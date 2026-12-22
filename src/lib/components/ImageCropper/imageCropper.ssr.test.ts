import { expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import ImageCropper from './ImageCropper.svelte';
test('SSR reserves the surface and renders the source without creating a canvas', () => {
	const body = renderInThemeServer(ImageCropper, {
		src: '/lake.png',
		alt: 'Lake',
		shape: 'circle'
	}).body;
	expect(body).toContain('src="/lake.png"');
	expect(body).toContain('data-shape="circle"');
	expect(body).toContain('alt="Lake"');
	expect(body).not.toMatch(/<canvas|NaN|Infinity/);
});
