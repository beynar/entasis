import { untrack } from 'svelte';

export type TimerOptions = { startPaused?: boolean; heldBy?: string | Iterable<string> };
export const PAUSE_REASON = 'pause';
export const WINDOW_INACTIVE_REASON = 'window';

export class Timer {
	private rafId: number | null = null;
	private startTime = 0;
	private pausedTime = 0;
	private callback: () => void;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- imperative set mirrored by held/revision
	private holds = new Set<string>();
	private revision = $state(0);
	private stopped = false;
	private held = $state(false);

	delay = $state(0);
	remaining = $state(0);
	elapsed = $state(0);
	elapsedInSeconds = $derived(Math.round(Math.min(this.elapsed / 1000, this.delay / 1000)));
	elapsedInPercent = $derived(Math.round(Math.min((this.elapsed / this.delay) * 100, 100)));

	constructor(
		callback: () => void,
		delay: number,
		{ startPaused = false, heldBy = [] }: TimerOptions = {}
	) {
		this.callback = callback;
		this.delay = this.remaining = delay;
		for (const r of typeof heldBy === 'string' ? [heldBy] : heldBy) this.holds.add(r);
		if (startPaused) this.holds.add(PAUSE_REASON);
		this.held = this.holds.size > 0;
		if (delay > 0 && !this.held) this.start();
	}

	get paused() {
		return this.held;
	}
	get heldBy(): readonly string[] {
		void this.revision;
		return [...this.holds];
	}
	isHeldBy = (reason: string) => {
		void this.revision;
		return this.holds.has(reason);
	};

	private touch = () => untrack(() => (this.revision += 1));
	private cancelFrame = () => {
		if (this.rafId !== null) cancelAnimationFrame(this.rafId);
		this.rafId = null;
	};

	start = () => {
		this.cancelFrame();
		this.startTime = performance.now();
		this.rafId = requestAnimationFrame(this.tick);
	};

	hold = (reason: string) => {
		if (this.holds.has(reason)) return;
		this.holds.add(reason);
		this.touch();
		if (this.holds.size > 1) return;
		this.cancelFrame();
		this.pausedTime = this.elapsed;
		this.held = true;
	};

	release = (reason: string) => {
		if (!this.holds.delete(reason)) return;
		this.touch();
		if (this.holds.size > 0) return;
		this.held = false;
		if (this.stopped || this.delay <= 0) return;
		this.startTime = performance.now() - this.pausedTime;
		this.cancelFrame();
		this.rafId = requestAnimationFrame(this.tick);
	};

	pause = () => this.hold(PAUSE_REASON);
	resume = () => this.release(PAUSE_REASON);

	destroy = () => {
		this.cancelFrame();
		this.stopped = true;
	};

	update = (delay: number) => {
		this.cancelFrame();
		this.stopped = false;
		this.delay = this.remaining = delay;
		this.elapsed = this.pausedTime = 0;
		if (delay > 0 && !this.holds.size) this.start();
	};

	private tick = (ts: number) => {
		this.rafId = null;
		if (this.holds.size > 0 || this.stopped) return;
		this.elapsed = Math.max(0, ts - this.startTime);
		this.remaining = Math.max(0, this.delay - this.elapsed);
		if (this.elapsed >= this.delay) {
			this.stopped = true;
			this.callback();
		} else {
			this.rafId = requestAnimationFrame(this.tick);
		}
	};
}

export const watchWindowActivity = (
	onChange: (inactive: boolean) => void,
	win: Window | undefined = typeof window === 'undefined' ? undefined : window
): (() => void) => {
	if (!win) return () => {};
	const doc = win.document;
	let blurred = false;
	let hidden = doc.visibilityState === 'hidden';
	let inactive = hidden;
	const sync = () => {
		const next = blurred || hidden;
		if (next === inactive) return;
		inactive = next;
		onChange(next);
	};
	const onBlur = (e: FocusEvent) => {
		if (e.target === e.currentTarget) {
			blurred = true;
			sync();
		}
	};
	const onFocus = (e: FocusEvent) => {
		if (e.target === e.currentTarget) {
			blurred = false;
			sync();
		}
	};
	const onVis = () => {
		hidden = doc.visibilityState === 'hidden';
		sync();
	};
	win.addEventListener('blur', onBlur);
	win.addEventListener('focus', onFocus);
	doc.addEventListener('visibilitychange', onVis);
	if (inactive) onChange(true);
	return () => {
		win.removeEventListener('blur', onBlur);
		win.removeEventListener('focus', onFocus);
		doc.removeEventListener('visibilitychange', onVis);
	};
};

export const holdWhileWindowInactive = (
	timer: Pick<Timer, 'hold' | 'release'>,
	reason = WINDOW_INACTIVE_REASON
): (() => void) => {
	const stop = watchWindowActivity((inactive) =>
		inactive ? timer.hold(reason) : timer.release(reason)
	);
	return () => {
		stop();
		timer.release(reason);
	};
};
