import '../../../app.css';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ProgressCircle from './ProgressCircle.svelte';

test('the fill keeps up with a value that changes often', async () => {
	const { container, rerender } = await render(ProgressCircle, { value: 0 });
	const fill = container.querySelector('[data-slot="progress-circle-indicator"]')!;
	const offset = () => parseFloat(getComputedStyle(fill).strokeDashoffset);
	const empty = offset();
	const drawn = () => 100 * (1 - offset() / empty);
	// Two seconds of it, a tenth at a time, on a clock of our own.
	for (let value = 5; value <= 100; value += 5) {
		await rerender({ value });
		const [move] = fill.getAnimations();
		move.pause();
		move.currentTime = 100;
	}
	expect(drawn()).toBeGreaterThan(80);
	fill.getAnimations()[0].finish();
	expect(drawn()).toBeCloseTo(100, 0);
});
