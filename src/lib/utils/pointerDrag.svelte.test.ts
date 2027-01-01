import { tick } from 'svelte';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { createPointerDrag } from './pointerDrag.js';

// jsdom implements no pointer capture; stand in for it.
const capture = {
	setPointerCapture: () => {},
	releasePointerCapture: () => {},
	hasPointerCapture: () => false
};
beforeAll(() => {
	for (const [name, value] of Object.entries(capture))
		Object.defineProperty(Element.prototype, name, { configurable: true, writable: true, value });
});
afterAll(() => {
	for (const name of Object.keys(capture)) Reflect.deleteProperty(Element.prototype, name);
});

const pointer = (target: Element, type: string, clientX = 0) =>
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX })
	);

type PointerInit = { x?: number; y?: number; pointerType?: string; buttons?: number };
/** A pointer event with both coordinates; the primary button is held unless `buttons` says otherwise. */
const pointerAt = (target: Element, type: string, init: PointerInit = {}) => {
	const { x = 0, y = 0, pointerType = 'mouse' } = init;
	const buttons = init.buttons ?? (type === 'pointerup' || type === 'pointercancel' ? 0 : 1);
	return target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 1,
			button: 0,
			buttons,
			pointerType,
			clientX: x,
			clientY: y
		})
	);
};

const mount = async (options: Parameters<typeof createPointerDrag>[0]) => {
	const node = document.createElement('div');
	document.body.append(node);
	const detach = createPointerDrag(options)(node);
	// Svelte's `on` attaches pointer listeners a microtask later.
	await tick();
	return {
		node,
		unmount: () => {
			detach?.();
			node.remove();
		}
	};
};

describe('createPointerDrag', () => {
	test('an on-activate drag survives the lost capture of the child a touch was captured to', async () => {
		const node = document.createElement('div');
		const child = document.createElement('span');
		node.append(child);
		document.body.append(node);
		const onEnd = vi.fn();
		const onCancel = vi.fn();
		const detach = createPointerDrag({
			capture: 'on-activate',
			shouldActivate: ({ deltaX }) => deltaX > 4,
			onEnd,
			onCancel
		})(node);
		// Svelte's `on` attaches pointer listeners a microtask later.
		await tick();

		pointer(child, 'pointerdown');
		pointer(child, 'pointermove', 10);
		// Taking the capture over from the implicitly captured child: its loss bubbles up here.
		pointer(child, 'lostpointercapture', 10);
		expect(onCancel).not.toHaveBeenCalled();
		pointer(child, 'pointerup', 10);
		expect(onEnd).toHaveBeenCalledOnce();

		// The node's own capture loss still ends the drag.
		pointer(child, 'pointerdown');
		pointer(child, 'pointermove', 10);
		pointer(node, 'lostpointercapture', 10);
		expect(onCancel).toHaveBeenCalledOnce();

		detach?.();
		node.remove();
	});

	describe('axis attribution', () => {
		test('a press that travels mostly across the axis is spent and never activates', async () => {
			const shouldActivate = vi.fn(() => true);
			const onStart = vi.fn();
			const onCancel = vi.fn();
			const { node, unmount } = await mount({
				capture: 'on-activate',
				axis: () => 'y',
				shouldActivate,
				onStart,
				onCancel
			});

			pointerAt(node, 'pointerdown');
			// Below the slop nothing is decided, and nothing activates.
			expect(pointerAt(node, 'pointermove', { x: 3, y: 2 })).toBe(true);
			expect(shouldActivate).not.toHaveBeenCalled();
			// Sideways with some drift along the axis: spent.
			pointerAt(node, 'pointermove', { x: 7, y: 5 });
			// Even a later move that is mostly along the axis no longer activates.
			const late = pointerAt(node, 'pointermove', { x: 8, y: 40 });
			expect(late).toBe(true);
			expect(shouldActivate).not.toHaveBeenCalled();
			expect(onStart).not.toHaveBeenCalled();
			pointerAt(node, 'pointerup', { x: 8, y: 40 });
			expect(onCancel).toHaveBeenCalledOnce();
			unmount();
		});

		test('a press that travels mostly along the axis is handed to shouldActivate', async () => {
			const onStart = vi.fn();
			const onMove = vi.fn();
			const { node, unmount } = await mount({
				capture: 'on-activate',
				axis: () => 'y',
				shouldActivate: ({ deltaY }) => deltaY > 4,
				onStart,
				onMove
			});

			pointerAt(node, 'pointerdown');
			pointerAt(node, 'pointermove', { x: 2, y: 5 });
			expect(onStart).not.toHaveBeenCalled();
			pointerAt(node, 'pointermove', { x: 3, y: 9 });
			expect(onStart).toHaveBeenCalledOnce();
			expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ deltaY: 9 }));
			pointerAt(node, 'pointerup', { x: 3, y: 9 });
			unmount();
		});

		test('a spent touch press no longer activates on its hold timer', async () => {
			const onStart = vi.fn();
			const { node, unmount } = await mount({
				axis: () => 'x',
				activation: () => ({ distancePx: 4, touchDelayMs: 200, touchTolerancePx: 40 }),
				onStart
			});
			vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
			try {
				pointerAt(node, 'pointerdown', { pointerType: 'touch' });
				pointerAt(node, 'pointermove', { y: 10, pointerType: 'touch' });
				vi.advanceTimersByTime(300);
				expect(onStart).not.toHaveBeenCalled();
				pointerAt(node, 'pointerup', { y: 10, pointerType: 'touch' });
			} finally {
				vi.useRealTimers();
				unmount();
			}
		});
	});

	describe('a mouse that no longer holds the button', () => {
		test('ends an active drag through onEnd', async () => {
			const onMove = vi.fn();
			const onEnd = vi.fn();
			const { node, unmount } = await mount({ onMove, onEnd });

			pointerAt(node, 'pointerdown');
			pointerAt(node, 'pointermove', { x: 10 });
			expect(onMove).toHaveBeenCalledOnce();
			// The button came up outside the window: the next move arrives without it. The drag
			// ends where the button was last held.
			pointerAt(node, 'pointermove', { x: 20, buttons: 0 });
			expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ x: 10, deltaX: 10 }));
			expect(onMove).toHaveBeenCalledOnce();
			// The session is gone: further moves do nothing.
			pointerAt(node, 'pointermove', { x: 30 });
			expect(onMove).toHaveBeenCalledOnce();
			unmount();
		});

		test('ends a candidate through onCancel, and a touch or pen move without buttons is left alone', async () => {
			const onCancel = vi.fn();
			const onStart = vi.fn();
			const { node, unmount } = await mount({
				capture: 'on-activate',
				shouldActivate: ({ deltaX }) => deltaX > 20,
				onStart,
				onCancel
			});

			pointerAt(node, 'pointerdown', { pointerType: 'pen' });
			pointerAt(node, 'pointermove', { x: 5, pointerType: 'pen', buttons: 0 });
			expect(onCancel).not.toHaveBeenCalled();
			pointerAt(node, 'pointerup', { x: 5, pointerType: 'pen' });
			expect(onCancel).toHaveBeenCalledOnce();

			pointerAt(node, 'pointerdown');
			pointerAt(node, 'pointermove', { x: 5, buttons: 0 });
			expect(onCancel).toHaveBeenCalledTimes(2);
			expect(onStart).not.toHaveBeenCalled();
			unmount();
		});
	});
});
describe('the click a drag ends with', () => {
	const click = (node: Element, detail = 1) =>
		node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));
	const setup = async (options: Parameters<typeof createPointerDrag>[0] = {}) => {
		const { node, unmount } = await mount({
			capture: 'on-activate',
			shouldActivate: ({ deltaX }) => Math.abs(deltaX) > 4,
			suppressClick: true,
			...options
		});
		const onClick = vi.fn();
		node.addEventListener('click', onClick);
		return { node, unmount, onClick };
	};

	test('is not heard, and the next press is', async () => {
		const { node, unmount, onClick } = await setup();
		pointerAt(node, 'pointerdown');
		pointerAt(node, 'pointermove', { x: 12 });
		pointerAt(node, 'pointerup', { x: 12 });
		click(node);
		expect(onClick).not.toHaveBeenCalled();
		pointerAt(node, 'pointerdown');
		pointerAt(node, 'pointerup');
		click(node);
		expect(onClick).toHaveBeenCalledOnce();
		unmount();
	});

	test('is not heard after Escape cancelled the drag, however late the button is let go', async () => {
		const onCancel = vi.fn();
		const outside = vi.fn();
		const { node, unmount, onClick } = await setup({ escape: true, onCancel });
		document.addEventListener('keydown', outside);
		pointerAt(node, 'pointerdown');
		pointerAt(node, 'pointermove', { x: 12 });
		const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		node.dispatchEvent(escape);
		expect(onCancel).toHaveBeenCalledOnce();
		expect(escape.defaultPrevented).toBe(true);
		expect(outside).not.toHaveBeenCalled();
		await new Promise((resolve) => setTimeout(resolve, 20));
		pointerAt(node, 'pointerup', { x: 12 });
		click(node);
		expect(onClick).not.toHaveBeenCalled();
		document.removeEventListener('keydown', outside);
		unmount();
	});

	test('a press that never became a drag and a click made with a key are heard', async () => {
		const { node, unmount, onClick } = await setup();
		pointerAt(node, 'pointerdown');
		pointerAt(node, 'pointermove', { x: 2 });
		pointerAt(node, 'pointerup', { x: 2 });
		click(node);
		expect(onClick).toHaveBeenCalledOnce();
		pointerAt(node, 'pointerdown');
		pointerAt(node, 'pointermove', { x: 12 });
		pointerAt(node, 'pointerup', { x: 12 });
		click(node, 0);
		expect(onClick).toHaveBeenCalledTimes(2);
		unmount();
	});
});

test('explicit cancellation releases capture, ignores pointerup and permits the next drag', () => {
	const node = document.createElement('div');
	const release = vi.fn(),
		onEnd = vi.fn(),
		onCancel = vi.fn();
	node.hasPointerCapture = () => true;
	node.releasePointerCapture = release;
	const drag = createPointerDrag({ onEnd, onCancel });
	const detach = drag(node);
	pointer(node, 'pointerdown');
	drag.cancel();
	drag.cancel();
	pointer(node, 'pointerup');
	expect(release).toHaveBeenCalledOnce();
	expect(onCancel).toHaveBeenCalledOnce();
	expect(onEnd).not.toHaveBeenCalled();
	pointer(node, 'pointerdown');
	pointer(node, 'pointerup');
	expect(onEnd).toHaveBeenCalledOnce();
	detach?.();
});

describe('a press that may become a drag', () => {
	const activation = () => ({ distancePx: 4, touchTolerancePx: 8 });

	test('is followed off its node by a quick pointer', async () => {
		const onStart = vi.fn();
		const onMove = vi.fn();
		const { node, unmount } = await mount({ capture: 'on-activate', activation, onStart, onMove });
		pointerAt(node, 'pointerdown');
		await tick();
		pointerAt(document.body, 'pointermove', { x: 60 });
		expect(onStart).toHaveBeenCalledOnce();
		expect(onMove).toHaveBeenCalledOnce();
		pointerAt(document.body, 'pointerup', { x: 60 });
		await tick();
		pointerAt(document.body, 'pointermove', { x: 90 });
		expect(onMove).toHaveBeenCalledOnce();
		unmount();
	});

	test('starts by distance under a finger when no rest is asked', async () => {
		const onStart = vi.fn();
		const { node, unmount } = await mount({ capture: 'on-activate', activation, onStart });
		pointerAt(node, 'pointerdown', { pointerType: 'touch' });
		pointerAt(node, 'pointermove', { x: 3, pointerType: 'touch' });
		expect(onStart).not.toHaveBeenCalled();
		pointerAt(node, 'pointermove', { x: 12, pointerType: 'touch' });
		expect(onStart).toHaveBeenCalledOnce();
		pointerAt(node, 'pointerup', { x: 12, pointerType: 'touch' });
		unmount();
	});

	test('selects no text and opens no menu under a finger, until it ends', async () => {
		const { node, unmount } = await mount({
			capture: 'on-activate',
			activation,
			pressed: (event) => event.currentTarget as HTMLElement
		});
		const allowed = (type: string) =>
			node.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
		pointerAt(node, 'pointerdown', { pointerType: 'touch' });
		await tick();
		expect(node.style.userSelect).toBe('none');
		expect(allowed('selectstart')).toBe(false);
		expect(allowed('contextmenu')).toBe(false);
		pointerAt(node, 'pointerup', { pointerType: 'touch' });
		expect(node.style.userSelect).toBe('');
		expect(allowed('selectstart')).toBe(true);
		expect(allowed('contextmenu')).toBe(true);
		unmount();
	});
});
