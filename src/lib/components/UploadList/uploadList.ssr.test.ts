import { describe, expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import UploadList from './UploadList.svelte';

describe('UploadList server rendering', () => {
	test('draws the rows with their state', () => {
		const { body } = renderInThemeServer(UploadList, {
			items: [
				{ id: 1, file: { name: 'report.pdf', size: 2048 }, status: 'uploading', progress: 50 },
				{ id: 2, file: { name: 'photo.png' }, status: 'failed', error: 'Too large' }
			],
			onRemove: () => {}
		});
		expect(body).toContain('aria-label="Uploads"');
		expect(body).toContain('data-status="uploading"');
		expect(body).toContain('50%');
		expect(body).toContain('Too large');
		expect(body).toContain('aria-label="Remove photo.png"');
	});
});
