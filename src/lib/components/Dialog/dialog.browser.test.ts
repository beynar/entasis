// Non-modal dialogs and drawer snap points with real layout, hit testing and focus (Chromium and
// WebKit).
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { webkitOnLinux } from '$lib/testing/browser.test-helper.js';
import DialogBrowserHarness from './dialogBrowserHarness.test.svelte';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('non-modal dialog (DLG-3)', () => {
	test('the page behind stays clickable and focusable while the dialog is open', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'non-modal' } });
		await userEvent.click(page.getByRole('button', { name: 'Open inspector' }));
		await expect.element(page.getByRole('dialog', { name: 'Inspector' })).toBeVisible();

		// A real click goes through the viewport-sized root to the page.
		await userEvent.click(page.getByRole('button', { name: /Page button/ }));
		await expect.element(page.getByRole('button', { name: 'Page button 1' })).toBeVisible();
		expect(document.documentElement.hasAttribute('data-entasis-scroll-lock')).toBe(false);
		expect(document.querySelector('[inert]')).toBeNull();

		// And the panel still takes its own clicks without closing.
		await userEvent.click(page.getByRole('button', { name: 'Inside button' }));
		await expect.element(page.getByRole('dialog', { name: 'Inspector' })).toBeVisible();
	});

	test('Escape closes it and focus returns to the trigger', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'non-modal' } });
		const trigger = page.getByRole('button', { name: 'Open inspector' });
		(trigger.element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('dialog', { name: 'Inspector' })).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
		await expect.poll(() => document.activeElement).toBe(trigger.element());
	});
});

describe('drawer snap points (DLG-5)', () => {
	const pointer = (target: Element, type: string, y: number) =>
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				cancelable: true,
				pointerId: 21,
				pointerType: 'touch',
				button: 0,
				buttons: type === 'pointerup' ? 0 : 1,
				clientX: 200,
				clientY: y
			})
		);

	const layout = () => {
		const root = document.querySelector('[role="dialog"]') as HTMLElement;
		const positioner = root.firstElementChild as HTMLElement;
		const panel = positioner.firstElementChild as HTMLElement;
		const style = getComputedStyle(positioner);
		const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
		return {
			panel,
			available: positioner.clientHeight - padding,
			floor: positioner.getBoundingClientRect().bottom - parseFloat(style.paddingBottom)
		};
	};

	// Skipped in WebKit on Linux: on the GitHub runners this overlay never settles (see webkitOnLinux).
	test.skipIf(webkitOnLinux)(
		'the panel is as tall as the largest point and rests with only the default point showing',
		async () => {
			render(DialogBrowserHarness, { props: { scenario: 'snap' } });
			await userEvent.click(page.getByRole('button', { name: 'Open sheet' }));
			await expect.element(page.getByRole('dialog', { name: 'Sheet' })).toBeVisible();
			await expect.poll(() => layout().panel.style.transform).not.toBe('');

			await expect
				.poll(() => {
					const { panel, available, floor } = layout();
					const rect = panel.getBoundingClientRect();
					return [
						Math.round(rect.height),
						Math.round(floor - rect.top),
						Math.round(available * 0.4)
					];
				})
				.toSatisfy(([height, visible, expected]: number[]) => {
					const { available } = layout();
					return height === Math.round(available) && Math.abs(visible - expected) <= 1;
				});
			// Only the largest point scrolls its body.
			expect(getComputedStyle(layout().panel).overflowY).toBe('hidden');
		}
	);

	test('the intro slides the sheet up to its snap point, never past it', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'snap-animated' } });
		const tops: number[] = [];
		let recording = true;
		const record = () => {
			const panel = document.querySelector('[role="dialog"]')?.firstElementChild?.firstElementChild;
			if (panel) tops.push(panel.getBoundingClientRect().top);
			if (recording) requestAnimationFrame(record);
		};
		requestAnimationFrame(record);
		await userEvent.click(page.getByRole('button', { name: 'Open sheet' }));
		await sleep(400);
		recording = false;
		const rest = layout().panel.getBoundingClientRect().top;
		// The intro used to animate from the panel's untransformed position: the sheet slid fully
		// open, then dropped to its snap point when the intro ended.
		expect(Math.min(...tops)).toBeGreaterThanOrEqual(rest - 1);
	});

	test('the body stays locked once the intro transition has ended', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'snap-animated' } });
		await userEvent.click(page.getByRole('button', { name: 'Open sheet' }));
		await expect.element(page.getByRole('dialog', { name: 'Sheet' })).toBeVisible();
		await sleep(400);
		const { panel } = layout();
		// Svelte's transition rewrote the inline `overflow` shorthand when the intro ended, which
		// dropped an inline `overflow-y` and left the body scrollable at the lowest point.
		expect(getComputedStyle(panel).overflowY).toBe('hidden');
		expect(panel.style.touchAction).toBe('none');
	});

	test('dragging the sheet up rests it at the largest point and reports it through snapPoint', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'snap' } });
		await userEvent.click(page.getByRole('button', { name: 'Open sheet' }));
		await expect.element(page.getByRole('dialog', { name: 'Sheet' })).toBeVisible();
		await expect.poll(() => layout().panel.style.transform).not.toBe('');
		const { panel, available } = layout();
		const body = page.getByTestId('sheet-body').element();
		void panel;

		// A slow finger drag up by most of the hidden part.
		const startY = 600;
		pointer(body, 'pointerdown', startY);
		for (let step = 1; step <= 8; step += 1) {
			await sleep(40);
			pointer(body, 'pointermove', startY - step * ((available * 0.6) / 8));
		}
		await sleep(250);
		pointer(body, 'pointerup', startY - available * 0.6);

		await expect.element(page.getByTestId('snap')).toHaveTextContent('1');
		await expect.poll(() => layout().panel.style.transform).toBe('');
		await expect.poll(() => getComputedStyle(layout().panel).overflowY).toBe('auto');
		await expect
			.poll(() => Math.round(layout().panel.getBoundingClientRect().height))
			.toBe(Math.round(available));
	});
});

describe('drawer thumb geometry (CX-14)', () => {
	test('a side drawer panel has no phantom horizontal scroll in right-to-left layouts', async () => {
		document.documentElement.dir = 'rtl';
		try {
			render(DialogBrowserHarness, { props: { scenario: 'drawer' } });
			await userEvent.click(page.getByRole('button', { name: 'Open drawer' }));
			await expect.element(page.getByRole('dialog', { name: 'Drawer' })).toBeVisible();
			const root = document.querySelector('[role="dialog"]') as HTMLElement;
			const panel = root.firstElementChild!.firstElementChild as HTMLElement;
			await expect.poll(() => panel.querySelector('[data-drag-handle]')).not.toBeNull();
			expect(panel.scrollWidth).toBe(panel.clientWidth);
			expect(panel.scrollHeight).toBe(panel.clientHeight);
		} finally {
			document.documentElement.removeAttribute('dir');
		}
	});

	test('mouse dragging a side drawer from its thumb or header does not select drawer text', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'drawer' } });
		const openButton = page.getByRole('button', { name: 'Open drawer' });

		// 1. Pure horizontal drag from the left-edge thumb dismisses cleanly without selecting text.
		await userEvent.click(openButton);
		await expect.element(page.getByRole('dialog', { name: 'Drawer' })).toBeVisible();
		let root = document.querySelector('[role="dialog"]') as HTMLElement;
		let panel = root.firstElementChild!.firstElementChild as HTMLElement;
		const thumb = panel.querySelector('[data-drag-handle][aria-hidden="true"]') as HTMLElement;
		expect(thumb).not.toBeNull();

		const panelRect = panel.getBoundingClientRect();
		const thumbRect = thumb.getBoundingClientRect();
		const thumbMidY = Math.round(thumbRect.top + thumbRect.height / 2 - panelRect.top);
		await userEvent.dragAndDrop(thumb, panel, {
			sourcePosition: { x: 2, y: Math.round(thumbRect.height / 2) },
			targetPosition: { x: Math.round(panelRect.width * 0.6), y: thumbMidY },
			steps: 10
		});
		await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
		expect(window.getSelection()?.toString().trim() ?? '').toBe('');
		expect(document.documentElement.style.userSelect).toBe('');

		// 2. Pure horizontal drag from the header across the title dismisses cleanly without selecting text.
		await userEvent.click(openButton);
		await expect.element(page.getByRole('dialog', { name: 'Drawer' })).toBeVisible();
		root = document.querySelector('[role="dialog"]') as HTMLElement;
		panel = root.firstElementChild!.firstElementChild as HTMLElement;
		const header = panel.querySelector('header[data-drag-handle]') as HTMLElement;
		expect(header).not.toBeNull();

		const headerRect = header.getBoundingClientRect();
		await userEvent.dragAndDrop(header, header, {
			sourcePosition: { x: 16, y: Math.round(headerRect.height / 2) },
			targetPosition: {
				x: Math.round(headerRect.width * 0.6),
				y: Math.round(headerRect.height / 2)
			},
			steps: 12
		});
		await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
		expect(window.getSelection()?.toString().trim() ?? '').toBe('');
		expect(document.documentElement.style.userSelect).toBe('');
	});

	test('mouse dragging inside the side drawer body still selects text normally', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'drawer' } });
		await userEvent.click(page.getByRole('button', { name: 'Open drawer' }));
		await expect.element(page.getByRole('dialog', { name: 'Drawer' })).toBeVisible();

		const line1 = page.getByTestId('drawer-line-1').element() as HTMLElement;
		const rect = line1.getBoundingClientRect();
		await userEvent.dragAndDrop(line1, line1, {
			sourcePosition: { x: 4, y: Math.round(rect.height / 2) },
			targetPosition: {
				x: Math.min(180, Math.round(rect.width - 4)),
				y: Math.round(rect.height / 2)
			},
			steps: 6
		});

		expect((window.getSelection()?.toString() ?? '').length).toBeGreaterThan(3);
		expect(document.querySelector('[role="dialog"]')).not.toBeNull();
		window.getSelection()?.removeAllRanges();
	});

	test('reopening a drawer after drag-to-close still fades the backdrop smoothly from 0 to 1', async () => {
		render(DialogBrowserHarness, { props: { scenario: 'drawer-animated' } });
		const openButton = page.getByRole('button', { name: 'Open drawer' });

		// 1. Open and drag all the way past the dismiss threshold so dragProgress reaches ~1.
		await userEvent.click(openButton);
		await expect.element(page.getByRole('dialog', { name: 'Drawer' })).toBeVisible();
		await sleep(120);

		const root = document.querySelector('[role="dialog"]') as HTMLElement;
		const panel = root.firstElementChild!.firstElementChild as HTMLElement;
		const thumb = panel.querySelector('[data-drag-handle][aria-hidden="true"]') as HTMLElement;
		const panelRect = panel.getBoundingClientRect();
		const thumbRect = thumb.getBoundingClientRect();
		const thumbMidY = Math.round(thumbRect.top + thumbRect.height / 2 - panelRect.top);
		await userEvent.dragAndDrop(thumb, panel, {
			sourcePosition: { x: 2, y: Math.round(thumbRect.height / 2) },
			targetPosition: { x: Math.round(panelRect.width - 4), y: thumbMidY },
			steps: 10
		});
		// The drag and the exit it starts can outlast the default second on a busy runner.
		await expect
			.poll(() => document.querySelector('[data-dialog-backdrop]'), { timeout: 5000 })
			.toBeNull();

		// 2. Reopen the same drawer: the backdrop must have no stale inline dragOpacity and must
		// play a real fade-in animation reaching opacity 1 (not 0 -> 0 followed by a snap to 1).
		await userEvent.click(openButton);
		await expect.poll(() => document.querySelector('[data-dialog-backdrop] > div')).not.toBeNull();
		const backdrop = document.querySelector('[data-dialog-backdrop] > div') as HTMLElement;
		expect(backdrop.style.opacity).toBe('');
		// Wait past Svelte 5's 0ms two-keyframe pre-animation into the real multi-keyframe fade.
		await expect
			.poll(() => {
				const keyframes = backdrop
					.getAnimations()
					.flatMap((anim) =>
						anim.effect instanceof KeyframeEffect ? anim.effect.getKeyframes() : []
					);
				const opacities = keyframes
					.map((kf) => (kf.opacity !== undefined ? Number(kf.opacity) : NaN))
					.filter((n) => !Number.isNaN(n));
				return keyframes.length > 2
					? { min: Math.min(...opacities), max: Math.max(...opacities) }
					: null;
			})
			.toSatisfy(
				(range: { min: number; max: number } | null) =>
					range !== null && range.min < 0.1 && Math.abs(range.max - 1) < 0.01
			);
	});
});
