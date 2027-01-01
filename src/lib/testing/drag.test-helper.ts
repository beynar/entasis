import { nextFrame } from './browser.test-helper.js';

type Point = { x: number; y: number };

/** The middle of an element, or a point `inset` pixels from its top. */
export const middleOf = (element: Element, inset?: number): Point => {
	const { left, top, width, height } = element.getBoundingClientRect();
	return { x: left + width / 2, y: top + (inset ?? height / 2) };
};

/**
 * Presses an element of a list and picks its item up, with synthetic pointer events: no pointer is
 * really down, so none is captured. The drag is then moved and ended by what this returns.
 * A finger `rests` before it moves, or `pulls` at once.
 */
export const pickUp = async (source: Element, finger?: 'rests' | 'pulls') => {
	const from = middleOf(source);
	const list = source.closest<HTMLElement>('[data-dnd-list], ul')!;
	const fire = (target: Element, type: string, { x, y }: Point) =>
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				cancelable: true,
				composed: true,
				pointerId: 77,
				pointerType: finger ? 'touch' : 'mouse',
				buttons: type === 'pointerup' ? 0 : 1,
				clientX: x,
				clientY: y
			})
		);
	let at = from;
	const settle = async (frames = 2) => {
		for (let index = 0; index < frames; index += 1) await nextFrame();
	};
	fire(source, 'pointerdown', at);
	if (finger === 'rests') await new Promise((done) => setTimeout(done, 300));
	fire(list, 'pointermove', { x: at.x + 6, y: at.y });
	await settle();
	return {
		/** Moves over a point, read again before each move as the items make room. */
		over: async (point: Point | (() => Point), moves = 4) => {
			for (let index = 0; index < moves; index += 1) {
				at = typeof point === 'function' ? point() : point;
				fire(list, 'pointermove', at);
				await settle(1);
			}
		},
		drop: async () => {
			fire(list, 'pointerup', at);
			await settle();
		},
		cancel: async () => {
			fire(list, 'pointercancel', at);
			await settle();
		}
	};
};
