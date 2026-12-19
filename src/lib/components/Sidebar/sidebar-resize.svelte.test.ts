// The resize handle drags through `createPointerDrag`: it captures the pointer (so the drag
// survives the pointer leaving the document), only tracks past a 3px threshold, and releases the
// capture on every termination.
import '@testing-library/jest-dom/vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import SidebarResizeHarness from './SidebarResizeHarness.test.svelte';

// jsdom implements no pointer capture at all, so stand in for it and record the calls.
const captured = new Set<number>();
const setPointerCapture = vi.fn((id: number) => void captured.add(id));
const releasePointerCapture = vi.fn((id: number) => void captured.delete(id));
const pointerCaptureStubs = {
	setPointerCapture,
	releasePointerCapture,
	hasPointerCapture: (id: number) => captured.has(id)
};
beforeAll(() => {
	for (const [name, value] of Object.entries(pointerCaptureStubs)) {
		Object.defineProperty(Element.prototype, name, { configurable: true, writable: true, value });
	}
});
afterAll(() => {
	for (const name of Object.keys(pointerCaptureStubs)) {
		Reflect.deleteProperty(Element.prototype, name);
	}
	captured.clear();
});

const POINTER_ID = 4;
const firePointer = (node: HTMLElement, type: string, clientX: number) =>
	fireEvent(
		node,
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: POINTER_ID,
			button: 0,
			clientX,
			clientY: 0
		})
	);

const query = (selector: string) => {
	const node = document.querySelector(selector);
	if (!(node instanceof HTMLElement)) throw new Error(`${selector} not rendered`);
	return node;
};
const handle = () => query('[data-slot="sidebar-resize-handle"]');
/** jsdom has no layout, so the panel has to report the width the drag starts from. */
const startPanelWidth = (width: number) => {
	const panel = query('[data-slot="sidebar-container"]');
	panel.getBoundingClientRect = () => new DOMRect(0, 0, width, 600);
	return width;
};
const width = (node: HTMLElement) => Number(node.getAttribute('aria-valuenow'));

describe('sidebar resize', () => {
	test.each(['left', 'right'] as const)(
		'reopening from icons on the %s resists elastically until the expand threshold, then opens smoothly',
		async (side) => {
			const onWidthChange = vi.fn();
			render(SidebarResizeHarness, {
				props: {
					side,
					collapsible: 'icon',
					rail: true,
					resizable: { minWidth: 192, collapseThreshold: 80, onWidthChange }
				}
			});
			const grip = handle();
			const wrapper = query('[data-slot="sidebar-wrapper"]');
			const container = query('[data-slot="sidebar-container"]');
			const panel = query('[data-slot="sidebar-panel"]');
			const sidebar = query('[data-slot="sidebar"]');
			const padProp = side === 'left' ? 'paddingLeft' : 'paddingRight';

			// Single click does not collapse a combined rail/resize handle; double-click does.
			await fireEvent.click(grip);
			expect(wrapper.dataset.displayState).toBe('expanded');
			await fireEvent.dblClick(grip);
			expect(wrapper.dataset.displayState).toBe('collapsed');

			const x = (w: number) => (side === 'left' ? w : 600 - w);
			// Pull short of threshold (80) and release: resists elastically and springs back collapsed.
			await firePointer(grip, 'pointerdown', x(startPanelWidth(48)));
			await firePointer(grip, 'pointermove', x(64));
			const nearWidth = Number.parseFloat(container.style.width);
			expect(wrapper.dataset.displayState).toBe('collapsed');
			expect(sidebar.dataset.resizing).toBe('true');
			expect(nearWidth).toBeGreaterThan(48);
			expect(nearWidth).toBeLessThan(64);
			expect(Number.parseFloat(panel.style[padProp])).toBeGreaterThan(0);

			await firePointer(grip, 'pointermove', x(79));
			const farWidth = Number.parseFloat(container.style.width);
			expect(wrapper.dataset.displayState).toBe('collapsed');
			expect(farWidth).toBeGreaterThan(nearWidth);
			expect(farWidth).toBeLessThan(79);

			await firePointer(grip, 'pointerup', x(79));
			expect(wrapper.dataset.displayState).toBe('collapsed');
			expect(container.style.width).toBe('');
			expect(sidebar.dataset.settling).toBe('true');
			expect(panel.style[padProp]).toBe('');

			// Pull across threshold (80): smoothly expands to the remembered width (256px) and hands
			// off to continuous resize once the pointer passes that edge.
			await firePointer(grip, 'pointerdown', x(startPanelWidth(48)));
			await firePointer(grip, 'pointermove', x(72));
			expect(wrapper.dataset.displayState).toBe('collapsed');
			await firePointer(grip, 'pointermove', x(80));
			expect(wrapper.dataset.displayState).toBe('expanded');
			expect(container.style.width).toBe('');
			expect(sidebar.dataset.resizing).toBeUndefined();
			expect(sidebar.dataset.settling).toBe('true');
			expect(panel.style[padProp]).toBe('');
			expect(onWidthChange).not.toHaveBeenCalled();

			// Moving slightly below the expanded width keeps the opening transition undisturbed.
			await firePointer(grip, 'pointermove', x(140));
			expect(wrapper.dataset.displayState).toBe('expanded');
			expect(container.style.width).toBe('');
			expect(onWidthChange).not.toHaveBeenCalled();

			// Continuing past the expanded edge (256px) hands off to live 1:1 resizing.
			await firePointer(grip, 'pointermove', x(280));
			expect(sidebar.dataset.resizing).toBe('true');
			expect(container.style.width).toBe('280px');
			expect(onWidthChange.mock.calls.map(([change]) => change.width)).toEqual(['280px']);

			await firePointer(grip, 'pointerup', x(280));
			expect(container.style.width).toBe('');
			expect(wrapper.style.getPropertyValue('--sidebar-width')).toBe('280px');
			expect(width(grip)).toBe(280);
		}
	);

	test('a wide icon rail uses a default elastic threshold, stays collapsed when pulled inwards, and reopens past threshold or via keyboard', async () => {
		render(SidebarResizeHarness, { props: { collapsible: 'icon', rail: true } });
		const grip = handle();
		const wrapper = query('[data-slot="sidebar-wrapper"]');
		const container = query('[data-slot="sidebar-container"]');
		await fireEvent.dblClick(grip);
		expect(wrapper.dataset.displayState).toBe('collapsed');

		// Default minWidth is 192px; from a 72px icon rail, default expand threshold is 132px.
		await firePointer(grip, 'pointerdown', startPanelWidth(72));
		await firePointer(grip, 'pointermove', 60);
		expect(wrapper.dataset.displayState).toBe('collapsed');
		expect(container.style.width).toBe('');

		// Pulling outward below 132px stretches elastically without expanding yet.
		await firePointer(grip, 'pointermove', 110);
		expect(wrapper.dataset.displayState).toBe('collapsed');
		expect(Number.parseFloat(container.style.width)).toBeGreaterThan(72);
		expect(Number.parseFloat(container.style.width)).toBeLessThan(110);

		// Crossing 132px expands; pulling back to the rail edge collapses again.
		await firePointer(grip, 'pointermove', 132);
		expect(wrapper.dataset.displayState).toBe('expanded');
		await firePointer(grip, 'pointermove', 72);
		expect(wrapper.dataset.displayState).toBe('collapsed');
		await firePointer(grip, 'lostpointercapture', 72);
		expect(container.style.width).toBe('');

		await fireEvent.keyDown(grip, { key: 'ArrowRight' });
		expect(wrapper.dataset.displayState).toBe('expanded');
		expect(width(grip)).toBe(192);
	});

	test('captures the pointer and resizes the panel until the drag ends', async () => {
		render(SidebarResizeHarness);
		const resizeHandle = handle();
		const start = startPanelWidth(260);

		await firePointer(resizeHandle, 'pointerdown', start);
		expect(setPointerCapture).toHaveBeenCalledWith(POINTER_ID);
		expect(resizeHandle.dataset.dragging).toBe('true');

		await firePointer(resizeHandle, 'pointermove', start + 60);
		expect(width(resizeHandle)).toBe(start + 60);

		await firePointer(resizeHandle, 'pointerup', start + 60);
		expect(resizeHandle.dataset.dragging).toBeUndefined();
		expect(releasePointerCapture).toHaveBeenCalledWith(POINTER_ID);

		// The gesture is over: a stray move must not keep resizing.
		await firePointer(resizeHandle, 'pointermove', start + 200);
		expect(width(resizeHandle)).toBe(start + 60);
	});

	test('sizes the panel directly during a drag and changes --sidebar-width once, at the end', async () => {
		// Everything in the wrapper, the page included, inherits --sidebar-width: changed on each
		// move, it made WebKit restyle all of it per step and keep every restyle in its style cache.
		render(SidebarResizeHarness);
		const wrapper = query('[data-slot="sidebar-wrapper"]');
		const container = query('[data-slot="sidebar-container"]');
		const spacer = query('[data-slot="sidebar-spacer"]');
		const resizeHandle = handle();
		const start = startPanelWidth(260);
		const restingWidth = wrapper.style.getPropertyValue('--sidebar-width');

		await firePointer(resizeHandle, 'pointerdown', start);
		for (const delta of [20, 40, 60]) {
			await firePointer(resizeHandle, 'pointermove', start + delta);
			expect(container.style.width).toBe(`${start + delta}px`);
			expect(spacer.style.width).toBe(
				`calc(${start + delta}px + var(--sidebar-activity-offset, 0px))`
			);
			expect(wrapper.style.getPropertyValue('--sidebar-width')).toBe(restingWidth);
		}

		await firePointer(resizeHandle, 'pointerup', start + 60);
		expect(wrapper.style.getPropertyValue('--sidebar-width')).toBe(`${start + 60}px`);
		expect(container.style.width).toBe('');
		expect(spacer.style.width).toBe('');
	});

	test('requires a double-click (not a single click) to toggle a combined rail handle, and ignores sub-threshold twitches', async () => {
		render(SidebarResizeHarness, { props: { rail: true } });
		const resizeHandle = handle();
		const start = startPanelWidth(260);
		const before = width(resizeHandle);

		await firePointer(resizeHandle, 'pointerdown', start);
		await firePointer(resizeHandle, 'pointermove', start + 2);
		expect(width(resizeHandle)).toBe(before);
		await firePointer(resizeHandle, 'pointerup', start + 2);

		await fireEvent.click(resizeHandle);
		expect(query('[data-slot="sidebar-wrapper"]').dataset.displayState).toBe('expanded');

		await fireEvent.dblClick(resizeHandle);
		expect(query('[data-slot="sidebar-wrapper"]').dataset.displayState).toBe('hidden');
	});

	test('swallows a double-click immediately after a real drag so the rail does not toggle', async () => {
		render(SidebarResizeHarness, { props: { rail: true } });
		const resizeHandle = handle();
		const start = startPanelWidth(260);

		await firePointer(resizeHandle, 'pointerdown', start);
		await firePointer(resizeHandle, 'pointermove', start + 60);
		await firePointer(resizeHandle, 'pointerup', start + 60);

		await fireEvent.dblClick(resizeHandle);
		expect(query('[data-slot="sidebar-wrapper"]').dataset.displayState).toBe('expanded');
	});

	test('ends the drag when the capture is lost', async () => {
		render(SidebarResizeHarness);
		const resizeHandle = handle();
		const start = startPanelWidth(260);

		await firePointer(resizeHandle, 'pointerdown', start);
		await firePointer(resizeHandle, 'pointermove', start + 40);
		expect(width(resizeHandle)).toBe(start + 40);

		await firePointer(resizeHandle, 'lostpointercapture', start + 40);
		expect(resizeHandle.dataset.dragging).toBeUndefined();

		await firePointer(resizeHandle, 'pointermove', start + 200);
		expect(width(resizeHandle)).toBe(start + 40);
	});

	test('clamps the dragged width to the configured bounds', async () => {
		render(SidebarResizeHarness, { props: { resizable: { minWidth: 200, maxWidth: 400 } } });
		const resizeHandle = handle();
		const start = startPanelWidth(260);

		await firePointer(resizeHandle, 'pointerdown', start);
		await firePointer(resizeHandle, 'pointermove', start + 500);
		expect(width(resizeHandle)).toBe(400);

		// Still above the collapse threshold (25% of minWidth), so it clamps instead of collapsing.
		await firePointer(resizeHandle, 'pointermove', start - 160);
		expect(width(resizeHandle)).toBe(200);
		await firePointer(resizeHandle, 'pointerup', start - 160);
	});

	test('a drag past a bound pulls the panel a little further, then it springs back', async () => {
		render(SidebarResizeHarness, { props: { resizable: { minWidth: 200, maxWidth: 400 } } });
		const sidebar = query('[data-slot="sidebar"]');
		const wrapper = query('[data-slot="sidebar-wrapper"]');
		const container = query('[data-slot="sidebar-container"]');
		const resizeHandle = handle();
		const start = startPanelWidth(260);
		/** How far the panel is drawn past `bound` (the browser folds the calc into one length). */
		const pulled = (bound: number) => {
			const match = container.style.width.match(/^(?:calc\()?(-?\d+(?:\.\d+)?)px\)?$/);
			if (!match) throw new Error(`no width in "${container.style.width}"`);
			return Number(match[1]) - bound;
		};

		await firePointer(resizeHandle, 'pointerdown', start);
		await firePointer(resizeHandle, 'pointermove', start + 160);
		const near = pulled(400);
		await firePointer(resizeHandle, 'pointermove', start + 400);
		const far = pulled(400);
		// Past maxWidth it follows less and less, never more than its extent.
		expect(near).toBeGreaterThan(0);
		expect(near).toBeLessThan(20);
		expect(far).toBeGreaterThan(near);
		expect(far).toBeLessThan(48);
		// The width itself stays within bounds.
		expect(width(resizeHandle)).toBe(400);
		// Outward overdrag gives subtly on the anchored edge via panel padding rather than
		// translating full-width children past the far edge, then springs back on release.
		const panel = query('[data-slot="sidebar-panel"]');
		const content = [...panel.children] as HTMLElement[];
		expect(content.length).toBeGreaterThan(0);
		const stretchInset = Number.parseFloat(panel.style.paddingLeft);
		expect(stretchInset).toBeGreaterThan(0);
		expect(stretchInset).toBeLessThan(far);
		for (const child of content) {
			expect(child.style.translate).toBe('');
		}

		await firePointer(resizeHandle, 'pointerup', start + 400);
		expect(container.style.width).toBe('');
		expect(wrapper.style.getPropertyValue('--sidebar-width')).toBe('400px');
		expect(sidebar.dataset.settling).toBe('true');
		expect(panel.style.paddingLeft).toBe('');
		expect(panel.style.transition).toContain('padding-left');
		for (const child of content) {
			expect(child.style.translate).toBe('');
			expect(child.style.transition).toContain('translate');
		}
		await vi.waitFor(() => expect(sidebar.dataset.settling).toBeUndefined());
		expect(panel.style.transition).toBe('');
		for (const child of content) expect(child.style.transition).toBe('');

		// Below minWidth, short of the collapse threshold, it gives the other way.
		startPanelWidth(400);
		await firePointer(resizeHandle, 'pointerdown', 400);
		await firePointer(resizeHandle, 'pointermove', 140);
		expect(pulled(200)).toBeLessThan(0);
		expect(pulled(200)).toBeGreaterThan(-48);
		expect(width(resizeHandle)).toBe(200);
		await firePointer(resizeHandle, 'pointerup', 140);
		expect(container.style.width).toBe('');
	});

	test('a keyboard resize stops at the bounds with no overdrag', async () => {
		render(SidebarResizeHarness, { props: { resizable: { minWidth: 200, maxWidth: 400 } } });
		const resizeHandle = handle();
		const container = query('[data-slot="sidebar-container"]');
		startPanelWidth(260);
		resizeHandle.focus();
		await fireEvent.keyDown(resizeHandle, { key: 'End' });
		await fireEvent.keyDown(resizeHandle, { key: 'ArrowRight' });
		expect(width(resizeHandle)).toBe(400);
		expect(container.style.width).not.toContain('calc');
	});

	test('collapses the panel when the drag crosses the collapse threshold and eases the elastic content shift back', async () => {
		render(SidebarResizeHarness, {
			props: { collapsible: 'icon', resizable: { minWidth: 200, maxWidth: 400 } }
		});
		const sidebar = query('[data-slot="sidebar"]');
		const resizeHandle = handle();
		const content = [...query('[data-slot="sidebar-panel"]').children] as HTMLElement[];
		const start = startPanelWidth(260);

		await firePointer(resizeHandle, 'pointerdown', start);
		// Pull below minWidth (200) without crossing threshold (50) -> elastic content shift kicks in.
		await firePointer(resizeHandle, 'pointermove', 120);
		expect(query('[data-slot="sidebar-wrapper"]').dataset.displayState).toBe('expanded');
		for (const child of content) {
			expect(Number.parseFloat(child.style.translate)).toBeLessThan(0);
			expect(child.style.transition).toBe('none');
		}

		// Crossing the collapse threshold mid-drag must transition the shift back smoothly instead of snapping.
		await firePointer(resizeHandle, 'pointermove', 20);
		expect(query('[data-slot="sidebar-wrapper"]').dataset.displayState).toBe('collapsed');
		expect(sidebar.dataset.settling).toBe('true');
		for (const child of content) {
			expect(child.style.translate).toBe('');
			expect(child.style.transition).toContain('translate');
		}

		await firePointer(resizeHandle, 'pointerup', 20);
		// Releasing mid-transition must not abruptly drop the ongoing settle transition.
		for (const child of content) {
			expect(child.style.transition).toContain('translate');
		}
		await vi.waitFor(() => expect(sidebar.dataset.settling).toBeUndefined());
		for (const child of content) expect(child.style.transition).toBe('');
	});
});
