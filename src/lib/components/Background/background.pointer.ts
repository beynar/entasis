// What a pointer does to a Background: it pulls the colors around it along, and they swing back as
// a liquid does. The listeners are on the window, since a background often lies under what is
// pointed at, and all of them are passive: a finger that scrolls the page pulls too, and the page
// scrolls as ever.

/** Where a pointer is on a box, in CSS pixels from its top left, and how it pulls. */
export interface BackgroundPull {
	x: number;
	y: number;
	/** How far what is under it is carried, in pixels. */
	dragX: number;
	dragY: number;
	/** How much of it there is: from 0 to 1 as the pointer comes, and back once it has left. */
	amount: number;
}

export interface BackgroundPointer {
	/** Moves on by so many seconds. */
	step: (seconds: number) => void;
	/** What there is to draw, or nothing. */
	pull: () => BackgroundPull | undefined;
	/** Whether it has not come to rest yet. */
	busy: () => boolean;
	destroy: () => void;
}

/** How long the pull takes to catch up with the pointer, to come and to go, in seconds. */
const CATCH_UP = 0.12;
const COME = 0.2;
const GO = 0.5;
/** The spring that carries it: a little loose, so that it swings once past its place. */
const STIFFNESS = 70;
const DAMPING = 9;
const STEP = 1 / 120;

export function followPointer(
	box: Element,
	/** The farthest it may carry the colors, in pixels. */
	reach: () => number,
	/** Called as a pointer moves over the box, or leaves it. */
	onMove: () => void
): BackgroundPointer {
	const view = box.ownerDocument.defaultView!;
	/** Where it is on the screen, while it is over the box. */
	let over: [x: number, y: number] | null = null;
	let at = [0, 0];
	let drag = [0, 0];
	let speed = [0, 0];
	let amount = 0;
	let resting = true;

	const place = () => {
		const { left, top } = box.getBoundingClientRect();
		return over ? [over[0] - left, over[1] - top] : at;
	};
	const leave = () => {
		if (!over) return;
		// The box may have moved under it.
		at = place();
		over = null;
		resting = false;
		onMove();
	};
	const move = (x: number, y: number) => {
		const { left, right, top, bottom } = box.getBoundingClientRect();
		if (x < left || x > right || y < top || y > bottom) return leave();
		const comes = !over && amount < 0.01;
		over = [x, y];
		// It starts where it touches, not where the last one was.
		if (comes) at = place();
		resting = false;
		onMove();
	};

	const stop = new AbortController();
	const listen = (type: string, handler: (event: Event) => void, on: EventTarget = view) =>
		on.addEventListener(type, handler, { passive: true, signal: stop.signal });
	// A finger is followed by its touches: once it scrolls the page its pointer is cancelled.
	for (const type of ['pointermove', 'pointerdown'])
		listen(type, (event) => {
			const { pointerType, clientX, clientY } = event as PointerEvent;
			if (pointerType !== 'touch') move(clientX, clientY);
		});
	for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
		listen(type, (event) => {
			const [touch] = (event as TouchEvent).touches;
			if (touch) move(touch.clientX, touch.clientY);
			else leave();
		});
	listen('pointerleave', leave, box.ownerDocument.documentElement);
	listen('blur', leave);

	return {
		step(seconds) {
			const to = place();
			const most = reach();
			for (let left = seconds; left > 0; left -= STEP) {
				const dt = Math.min(left, STEP);
				const near = 1 - Math.exp(-dt / CATCH_UP);
				at = at.map((value, axis) => value + (to[axis] - value) * near);
				const behind = to.map((value, axis) => value - at[axis]);
				const far = Math.hypot(...behind);
				const share = far > 0 ? Math.min(1, most / far) : 0;
				speed = speed.map(
					(value, axis) =>
						value + ((behind[axis] * share - drag[axis]) * STIFFNESS - value * DAMPING) * dt
				);
				drag = drag.map((value, axis) => value + speed[axis] * dt);
				amount += ((over ? 1 : 0) - amount) * (1 - Math.exp(-dt / (over ? COME : GO)));
			}
			const still = Math.hypot(...drag) < 0.2 && Math.hypot(...speed) < 2;
			const settled = Math.hypot(to[0] - at[0], to[1] - at[1]) < 0.2;
			resting = still && (over ? settled && amount > 0.995 : amount < 0.005);
			if (resting) amount = over ? 1 : 0;
		},
		pull: () =>
			amount > 0 ? { x: at[0], y: at[1], dragX: drag[0], dragY: drag[1], amount } : undefined,
		busy: () => !resting,
		destroy: () => stop.abort()
	};
}
