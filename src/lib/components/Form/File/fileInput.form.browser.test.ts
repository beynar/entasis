import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tab } from '$lib/testing/browser.test-helper.js';
import Harness from './FileFormHarness.test.svelte';

const form = () => document.querySelector<HTMLFormElement>('#uploads')!;
const files = () => new FormData(form()).getAll('files') as File[];
const upload = (...items: File[]) => {
	const picker = document.querySelector<HTMLInputElement>('input[accept]')!;
	const transfer = new DataTransfer();
	for (const item of items) transfer.items.add(item);
	picker.files = transfer.files;
	picker.dispatchEvent(new Event('change', { bubbles: true }));
};

for (const variant of ['button', 'dropzone'] as const) {
	test(`${variant} submits the accepted bytes and returns focus on removal`, async () => {
		await render(Harness, { props: { variant } });
		const submit = vi.fn();
		form().addEventListener('submit', submit);
		(page.getByRole('textbox', { name: 'Before' }).element() as HTMLElement).focus();
		await tab();
		const trigger = document.activeElement;
		expect(trigger?.closest('fieldset')).toBeTruthy();
		expect(form().checkValidity()).toBe(false);
		const a = new File(['A'], 'draft.txt', { lastModified: 1 });
		const b = new File(['B'], 'draft.txt', { lastModified: 2 });
		upload(a, b, a, new File(['x'], 'skipped.bin'));
		await expect.poll(() => files().length).toBe(2);
		expect(await Promise.all(files().map((file) => file.text()))).toEqual(['A', 'B']);
		expect(form().checkValidity()).toBe(true);
		const remove = page.getByRole('button', { name: 'Remove draft.txt' });
		const [first, second] = remove.elements() as HTMLButtonElement[];
		first.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => document.activeElement === second).toBe(true);
		expect(await files()[0].text()).toBe('B');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => files().length).toBe(0);
		await expect.poll(() => document.activeElement?.closest('fieldset') !== null).toBe(true);
		expect(document.activeElement?.getAttribute('aria-label')).not.toBe('Remove draft.txt');
		upload(b);
		await expect.poll(() => files().length).toBe(1);
		form().reset();
		await expect.poll(() => files().length).toBe(0);
		expect(submit).not.toHaveBeenCalled();
	});

	test(`${variant} honors read-only, disabled and reset with a default file`, async () => {
		const a = new File(['A'], 'a.txt');
		const { rerender } = await render(Harness, {
			props: { variant, defaultValue: [a], readOnly: true }
		});
		await expect.poll(() => files()[0]?.name).toBe('a.txt');
		// A second reset can arrive before the first one has settled.
		form().reset();
		form().reset();
		await expect.poll(() => files()[0]?.name).toBe('a.txt');
		(page.getByRole('textbox', { name: 'Before' }).element() as HTMLElement).focus();
		await tab();
		expect(document.activeElement?.closest('fieldset')).toBeTruthy();
		await rerender({ disabled: true });
		expect(files()).toEqual([]);
		await rerender({ disabled: false, readOnly: false });
		upload(new File(['B'], 'b.txt'));
		await expect.poll(() => files().length).toBe(2);
		form().reset();
		await expect.poll(() => files().map((f) => f.name)).toEqual(['a.txt']);
	});
}

test('a drop mirrors only accepted files and a cancelled reset preserves them', async () => {
	await render(Harness, { props: { variant: 'dropzone' } });
	const transfer = new DataTransfer();
	transfer.items.add(new File(['A'], 'report.txt'));
	transfer.items.add(new File(['B'], 'report.bin'));
	document
		.querySelector('fieldset')!
		.dispatchEvent(
			new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
		);
	await expect.poll(() => files().map((file) => file.name)).toEqual(['report.txt']);
	form().addEventListener('reset', (event) => event.preventDefault(), { once: true });
	form().reset();
	await new Promise((resolve) => setTimeout(resolve, 0));
	expect(await files()[0].text()).toBe('A');
});

test('a preview releases its URL on removal and on teardown', async () => {
	const revoke = vi.spyOn(URL, 'revokeObjectURL');
	try {
		const { unmount } = await render(Harness, { props: { variant: 'dropzone' } });
		const file = new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'image.svg', {
			type: 'image/svg+xml'
		});
		const image = page.getByRole('img', { name: 'image.svg' });
		for (const action of ['remove', 'unmount']) {
			upload(file);
			await expect.element(image).toBeVisible();
			const src = (image.element() as HTMLImageElement).src;
			expect(src).toMatch(/^blob:/);
			if (action === 'remove')
				await userEvent.click(page.getByRole('button', { name: 'Remove image.svg' }));
			else await unmount();
			await expect.poll(() => revoke.mock.calls.filter(([url]) => url === src).length).toBe(1);
		}
	} finally {
		revoke.mockRestore();
	}
});
