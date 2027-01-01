// One layout for everything that measures at the same moment. A component that reads its box as it
// mounts, then writes, makes the next one's read lay the page out again: a hundred of them cost a
// hundred layouts. Here every read of a turn runs first, then every write.

/** Reads the page, and returns what to write once every other read is done. */
export type Measure = () => (() => void) | void;

const phase = (schedule: (run: () => void) => void) => {
	let queue = new Set<Measure>();
	let waiting = false;
	const run = () => {
		waiting = false;
		const jobs = queue;
		queue = new Set();
		const writes: Array<() => void> = [];
		for (const job of jobs) {
			const write = job();
			if (write) writes.push(write);
		}
		for (const write of writes) write();
	};
	return (job: Measure) => {
		queue.add(job);
		if (!waiting) {
			waiting = true;
			schedule(run);
		}
		return () => void queue.delete(job);
	};
};

/** Before the next paint, once everything that is mounting has mounted. Returns a cancel. */
export const beforePaint = phase(queueMicrotask);

/** In the next animation frame, after its layout has settled. Returns a cancel. */
export const nextFrame = phase((run) =>
	typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : run()
);
