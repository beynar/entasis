import { test, expect, type Page } from '@playwright/test';

test.afterEach(async ({ page }) => {
	expect(await page.pageErrors()).toEqual([]);
});

// Verify the complete examples after hydration, including the theme, portals and public imports.
async function example(page: Page, slug: string) {
	const response = await page.goto('/components/' + slug, { waitUntil: 'networkidle' });
	expect(response?.ok()).toBe(true);
	await expect(page.getByRole('group', { name: 'Preview controls' })).toBeVisible();
}

test('a saved filter view restores the board along with its conditions', async ({ page }) => {
	await example(page, 'filter-bar');
	const switcher = page.getByRole('radiogroup', { name: 'Layout' });
	const board = switcher.getByRole('radio', { name: 'Board' });
	await expect(page.getByText('3 of 7', { exact: true })).toBeVisible();
	await board.click();
	await page.getByRole('button', { name: 'Save view' }).click();
	const editor = page.getByRole('dialog', { name: 'Filter' });
	await editor.getByRole('textbox', { name: 'View name' }).fill('My board');
	await editor.getByRole('button', { name: 'Save view' }).click();
	await expect(editor).toBeHidden();
	const picker = page.getByRole('combobox', { name: 'Saved views' });
	await picker.click();
	await page.getByRole('option', { name: 'All tasks' }).click();
	await expect(page.getByText('7 of 7', { exact: true })).toBeVisible();
	await expect(board).toHaveAttribute('aria-checked', 'false');
	await picker.click();
	await page.getByRole('option', { name: 'My board' }).click();
	await expect(board).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByText('3 of 7', { exact: true })).toBeVisible();
});

test('place, reply to and resolve a thread, then reopen it in a dialog', async ({ page }) => {
	await example(page, 'comment-pin');
	const art = page.getByRole('button', { name: 'Add a comment on the illustration' });
	await page.getByRole('button', { name: /Sunset/ }).click();
	await expect(page.locator('[data-slot=comment-thread]')).toBeVisible();
	const bounds = await page.locator('img[alt^="Sunset over"]').boundingBox();
	await page.mouse.click(bounds!.x + 20, bounds!.y + 20);
	await expect(page.locator('[data-slot=comment-thread]')).toBeHidden();
	await expect(page.locator('[data-pin-id]')).toHaveCount(3);
	await page.getByRole('button', { name: 'Add at center' }).click();
	const thread = page.locator('[data-slot=comment-thread]');
	await thread.getByRole('textbox').fill('Can we move the title?');
	await thread.getByRole('button', { name: 'Post' }).click();
	await expect(thread.getByText('Can we move the title?')).toBeVisible();
	await thread.getByRole('button', { name: 'Resolve' }).click();
	await expect(thread).toBeHidden();
	await page.getByRole('radio', { name: 'dialog', exact: true }).click();
	await page.getByRole('button', { name: /Comment 4, .*Resolved/ }).click();
	const dialog = page.getByRole('dialog', { name: 'Comment 4' });
	await expect(dialog.getByText('Can we move the title?')).toBeVisible();
	await dialog.getByRole('button', { name: 'Reopen' }).click();
	await expect(dialog).toBeHidden();
	await art.click({ position: { x: 50, y: 50 } });
	await expect(page.getByRole('dialog', { name: 'Comment 5' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('[data-pin-id]')).toHaveCount(4);
});

test('rotate and export the local example into an actual image', async ({ page }) => {
	await example(page, 'image-cropper');
	const handle = page.getByRole('button', { name: 'Resize right', exact: true });
	await handle.scrollIntoViewIfNeeded();
	const initial = await handle.boundingBox();
	const x = initial!.x + initial!.width / 2;
	const y = initial!.y + initial!.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 60, y, { steps: 6 });
	await page.mouse.up();
	await expect.poll(async () => (await handle.boundingBox())!.x).toBeCloseTo(initial!.x - 60, 0);
	await page.getByRole('radio', { name: 'circle', exact: true }).click();
	await page.getByRole('button', { name: /Rotate/ }).click();
	await page.getByRole('button', { name: 'Export PNG' }).click();
	const image = page.getByRole('img', { name: 'Last exported crop' });
	await expect(image).toBeVisible();
	const [w, h] = await image.evaluate(async (node: HTMLImageElement) => {
		await node.decode();
		return [node.naturalWidth, node.naturalHeight];
	});
	expect(w).toBeGreaterThan(100);
	expect(w).toBe(h);
	await expect(page.getByRole('link', { name: 'Download' })).toHaveAttribute(
		'download',
		'crop.png'
	);
});

test('a replay preserves inspection when the presentation changes', async ({ page }) => {
	await example(page, 'trace');
	const trace = page.locator('[data-slot=trace]');
	await trace.getByRole('button', { name: /^Publish Failed/i }).click();
	await expect(trace.getByText(/registry timed out/)).toBeVisible();
	await page.getByRole('button', { name: 'Replay' }).click();
	await page.getByRole('button', { name: 'Pause' }).click();
	await page.getByRole('radio', { name: 'steps', exact: true }).click();
	await expect(trace).toHaveAttribute('data-view', 'steps');
	await expect(trace.locator('[data-selected]')).toHaveAttribute('data-status', 'pending');
	await expect(trace.getByText(/registry timed out/)).toBeHidden();
	await page.getByRole('tab', { name: 'Examples' }).click();
	const start = page.getByRole('button', { name: 'Start sync' });
	await start.click();
	await expect(page.getByRole('button', { name: /Sync files Running/ })).toBeVisible();
	await page.getByRole('button', { name: 'Finish sync' }).click();
	await expect(page.getByRole('button', { name: /Sync files Completed/ })).toBeVisible();
});

test('Escape cancels a drag and the same group can be dragged again', async ({ page }) => {
	await example(page, 'transfer-list');
	const source = page.getByRole('listbox', { name: 'Directory' });
	const target = page.getByRole('listbox', { name: 'Project team' });
	const alice = source.getByRole('option', { name: 'Alice Kim' });
	await source.getByRole('option', { name: 'Eli Jones' }).click();
	await alice.click();
	await alice.hover();
	await page.mouse.down();
	await target.hover();
	await expect(source.locator('[data-dragging]')).toHaveCount(2);
	await page.keyboard.press('Escape');
	await expect(source.locator('[data-dragging]')).toHaveCount(0);
	await page.mouse.up();
	await expect(source.getByRole('option', { selected: true })).toHaveCount(2);
	await alice.dragTo(target);
	await expect(target.getByRole('option', { name: 'Alice Kim' })).toBeVisible();
	await expect(target.getByRole('option', { name: 'Eli Jones' })).toBeVisible();
	await expect(source.getByRole('option', { selected: true })).toHaveCount(0);
});

test('a narrow transfer list stacks its panes and keeps the selected group intact', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await example(page, 'transfer-list');
	const source = page.getByRole('listbox', { name: 'Directory' });
	const target = page.getByRole('listbox', { name: 'Project team' });
	const first = await source.boundingBox(),
		second = await target.boundingBox();
	expect(second!.y).toBeGreaterThan(first!.y + first!.height);
	await source.getByRole('option', { name: 'Alice Kim' }).click();
	await source.getByRole('option', { name: 'Eli Jones' }).click();
	await page.keyboard.press('Enter');
	await expect(target.getByRole('option', { name: 'Alice Kim' })).toBeVisible();
	await expect(target.getByRole('option', { name: 'Eli Jones' })).toBeFocused();
});

test('the lazy command page is reachable and restores its parent', async ({ page }) => {
	await example(page, 'command');
	await page.getByRole('tab', { name: 'Examples' }).click();
	await page.getByRole('option', { name: 'Favorites', exact: true }).click();
	await expect(page.getByRole('option', { name: 'Brand guidelines' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('option', { name: 'Favorites', exact: true })).toBeVisible();
});
