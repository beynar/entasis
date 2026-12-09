export const SWIPE_VELOCITY_WINDOW_MS = 80;
const MIN_INTERVAL_MS = 4;
const STATIONARY_PX = 1;
const MAX_SAMPLES = 64;

type Sample = { position: number; time: number };

export type VelocityTrackerOptions = { windowMs?: number; minIntervalMs?: number };

export type VelocityTracker = {
	reset(): void;
	add(position: number, time: number): void;
	velocity(time?: number): number;
};

export const createVelocityTracker = ({
	windowMs = SWIPE_VELOCITY_WINDOW_MS,
	minIntervalMs = MIN_INTERVAL_MS
}: VelocityTrackerOptions = {}): VelocityTracker => {
	let samples: Sample[] = [];
	return {
		reset() {
			samples = [];
		},
		add(position, time) {
			if (!Number.isFinite(position) || !Number.isFinite(time)) return;
			const newest = samples.at(-1);
			if (newest && time < newest.time) return;
			samples.push({ position, time });
			if (samples.length > MAX_SAMPLES) samples = samples.slice(-MAX_SAMPLES);
		},
		velocity(time) {
			if (samples.length < 2) return 0;
			let end = samples.length - 1;
			const newest = samples[end];
			while (end > 0 && Math.abs(samples[end - 1].position - newest.position) < STATIONARY_PX)
				end--;
			const last = samples[end];
			if (end === 0 || (time ?? newest.time) - last.time > windowMs) return 0;
			let start = end - 1;
			while (start > 0 && last.time - samples[start - 1].time <= windowMs) start--;
			const first = samples[start];
			return (last.position - first.position) / Math.max(last.time - first.time, minIntervalMs);
		}
	};
};
