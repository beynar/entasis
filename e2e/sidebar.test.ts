import { expect, test } from '@playwright/test';

test('dragging the docs sidebar out of icon mode keeps the panel and page under the handle', async ({
	page
}) => {
	await page.goto('/components/sidebar');
	const sidebar = page.locator('[data-slot="sidebar"][data-rail="thumb"]').first();
	const handle = sidebar.locator('[data-slot="sidebar-resize-handle"]');
	await expect(async () => {
		await sidebar
			.getByRole('button', { name: 'Collapse sidebar', exact: true })
			.click({ timeout: 1500 });
		await expect(sidebar).toHaveAttribute('data-display-state', 'collapsed', { timeout: 500 });
	}).toPass({ timeout: 8000 });
	const panel = sidebar.locator('[data-slot="sidebar-container"]');
	await panel.evaluate(async (node) => {
		await Promise.all(node.getAnimations().map((animation) => animation.finished));
	});
	await handle.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const readEdges = () =>
		sidebar.evaluate((node) => {
			const part = (slot: string) => node.querySelector(`[data-slot="sidebar-${slot}"]`)!;
			const grip = part('resize-handle').getBoundingClientRect();
			const container = part('container');
			return {
				panel: container.getBoundingClientRect().right,
				overflow: container.scrollWidth - container.clientWidth,
				spacer: part('spacer').getBoundingClientRect().right,
				x: grip.left + grip.width / 2,
				y: grip.top + grip.height / 2
			};
		});
	const start = await readEdges();
	await page.mouse.move(start.x, start.y);
	await page.mouse.down();
	await expect(handle).toHaveAttribute('data-dragging', 'true');
	for (const delta of [6, 24, 72, 136, 152, 180, 34]) {
		await page.mouse.move(start.x + delta, start.y);
		const edges = await readEdges();
		expect(edges.overflow).toBe(0);
		for (const edge of ['panel', 'spacer', 'x'] as const)
			expect(edges[edge] - start[edge], `${edge} at +${delta}px`).toBeCloseTo(delta, 0);
	}
	await page.mouse.up();
	await expect(sidebar).toHaveAttribute('data-display-state', 'expanded');
	const minimum = Number(await handle.getAttribute('aria-valuemin'));
	await expect.poll(() => panel.evaluate((node) => node.clientWidth)).toBe(minimum);
});

test('hovering the Files rail keeps the same link under the pointer', async ({ page }) => {
	await page.goto('/components/sidebar');
	const sidebar = page.locator('[data-slot="sidebar"]').filter({
		has: page.locator('a[href="#shared"]')
	});
	const nav = sidebar.locator('[data-slot="sidebar-nav"]');
	await expect(async () => {
		await page.getByRole('tab', { name: 'Examples' }).click({ timeout: 1500 });
		await expect(nav).toBeVisible({ timeout: 500 });
	}).toPass({ timeout: 8000 });
	await page.mouse.move(2, 2);
	await nav.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
	const readRows = () =>
		nav.evaluate(async (node) => {
			const panel = node.closest('[data-slot="sidebar-container"]')!;
			await Promise.allSettled(panel.getAnimations().map((animation) => animation.finished));
			const links = Array.from(node.querySelectorAll('a'), (link) => link.getBoundingClientRect());
			return {
				tops: links.map((rect) => rect.top),
				x: links[0].left + links[0].width / 2,
				y: links[0].top + links[0].height / 2,
				width: node.clientWidth
			};
		});
	await expect(sidebar).toHaveAttribute('data-collapsible', 'icon');
	const start = await readRows();
	await page.mouse.move(start.x, start.y);
	await expect(sidebar).toHaveAttribute('data-peek', 'true');
	const expanded = await readRows();
	expect(expanded.width).toBeGreaterThan(start.width);
	expect(expanded.tops).toEqual(start.tops);
	await expect(nav.locator('a[href="#documents"]:hover')).toHaveCount(1);
	await page.mouse.move(2, 2);
	await expect(sidebar).toHaveAttribute('data-collapsible', 'icon');
	expect(await readRows()).toEqual(start);
});
