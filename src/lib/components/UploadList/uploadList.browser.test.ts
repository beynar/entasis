import '../../../app.css';
import { describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Harness from './UploadListHarness.test.svelte';
import type { UploadListItem } from './uploadList.props.js';

const uploads: UploadListItem[] = [
	{ id: 'a', file: { name: 'report.pdf', size: 4_200_000 }, status: 'uploading', progress: 42.4 },
	{ id: 'b', file: { name: 'photo.heic', size: 900 }, status: 'failed', error: 'Connection lost' },
	{ id: 'c', file: { name: 'notes.txt' }, status: 'uploaded' },
	{ id: 'd', file: { name: 'data.csv', size: 12 }, status: 'pending' }
];
const row = (id: string) => document.querySelector<HTMLElement>(`li[data-id="${id}"]`)!;
const names = (id: string) =>
	[...row(id).querySelectorAll('button')].map((button) => button.getAttribute('aria-label'));
const focused = () => document.activeElement?.getAttribute('aria-label');

describe('UploadList', () => {
	test('says where each file stands, and offers what can be done about it', async () => {
		await render(Harness, { props: { items: uploads } });
		await expect.element(page.getByRole('list', { name: 'Uploads' })).toBeVisible();
		const bar = page.getByRole('progressbar', { name: 'report.pdf' });
		await expect.element(bar).toHaveAttribute('aria-valuenow', '42.4');
		expect(row('a').textContent).toContain('42%');
		expect(row('b').textContent).toContain('Connection lost');
		expect(row('c').textContent).toContain('Uploaded');
		expect(row('d').textContent).toContain('Pending');
		expect(names('a')).toEqual(['Cancel the upload of report.pdf']);
		expect(names('b')).toEqual(['Retry photo.heic', 'Remove photo.heic']);
		expect(names('c')).toEqual(['Remove notes.txt']);
		expect(names('d')).toEqual(['Cancel the upload of data.csv']);
	});

	test('a row keeps its height from the first byte to the last', async () => {
		const { component } = await render(Harness, { props: { items: uploads } });
		const height = () => row('a').getBoundingClientRect().height;
		await expect.poll(height).toBeGreaterThan(30);
		await expect.poll(() => row('a').getAnimations({ subtree: false }).length).toBe(0);
		const start = height();
		expect(row('b').getBoundingClientRect().height).toBe(start);
		for (const next of [
			{ progress: undefined },
			{ progress: 100 },
			{ status: 'uploaded' },
			{ status: 'failed', error: 'A reason that is far too long for one line '.repeat(9) }
		] as Partial<UploadListItem>[]) {
			component.update('a', next);
			await new Promise(requestAnimationFrame);
			expect(height()).toBe(start);
		}
		expect(row('a').scrollWidth).toBeLessThanOrEqual(row('a').clientWidth);
	});

	test('without a share, the bar says it is busy and the row says uploading', async () => {
		const items = [{ ...uploads[0], progress: undefined }];
		await render(Harness, { props: { items } });
		const bar = page.getByRole('progressbar', { name: 'report.pdf' });
		await expect.element(bar).not.toHaveAttribute('aria-valuenow');
		expect(row('a').textContent).toContain('Uploading');
	});

	test('reports the item, and shows no button the app does not take', async () => {
		const onCancel = vi.fn();
		const { rerender } = await render(Harness, { props: { items: uploads, onCancel } });
		await page.getByRole('button', { name: 'Cancel the upload of report.pdf' }).click();
		expect(onCancel).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'a' }));
		await rerender({ onCancel: undefined });
		expect(names('a')).toEqual(['Remove report.pdf']);
		await rerender({ onRemove: undefined, onRetry: undefined });
		expect(names('a')).toEqual([]);
		expect(names('b')).toEqual([]);
	});

	test('announces the end of an upload, not its progress', async () => {
		const { component } = await render(Harness, { props: { items: uploads } });
		const status = () => document.querySelector('[role=status]')?.textContent;
		component.update('a', { progress: 80 });
		await new Promise(requestAnimationFrame);
		expect(status()).toBe('');
		component.update('a', { status: 'uploaded' });
		await expect.poll(status).toBe('report.pdf: Uploaded');
		component.update('d', { status: 'failed', error: 'Too large' });
		await expect.poll(status).toBe('data.csv: Too large');
	});

	test('a11y:upload-list.keeps-focus hands the focus on when the pressed button leaves', async () => {
		await render(Harness, { props: { items: uploads } });
		const press = async (name: string) => {
			const button = page.getByRole('button', { name, exact: true }).element() as HTMLElement;
			button.focus();
			button.click();
		};
		await press('Retry photo.heic');
		await expect.poll(focused).toBe('Cancel the upload of photo.heic');
		await press('Cancel the upload of photo.heic');
		await expect.poll(focused).toBe('Remove notes.txt');
		await expect.poll(() => row('b')).toBeNull();
		await press('Cancel the upload of data.csv');
		await expect.poll(focused).toBe('Remove notes.txt');
		await press('Remove notes.txt');
		await expect.poll(focused).toBe('Cancel the upload of report.pdf');
	});

	test('leaves alone the focus of someone who is elsewhere', async () => {
		const { component } = await render(Harness, { props: { items: uploads } });
		const before = page.getByRole('button', { name: 'Before' }).element() as HTMLElement;
		(row('b').querySelector('button') as HTMLElement).focus();
		before.focus();
		await Promise.resolve();
		component.update('b', { status: 'uploading' });
		await new Promise((done) => setTimeout(done, 50));
		expect(document.activeElement).toBe(before);
	});
});
