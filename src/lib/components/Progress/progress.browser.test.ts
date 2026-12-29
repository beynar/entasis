import '../../../app.css';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Progress from './Progress.svelte';

test('the fill keeps up with a value that changes often', async () => {
	const { container, rerender } = await render(Progress, { value: 0 });
	const fill = container.querySelector('[data-slot="progress-indicator"]')!;
	const drawn = () =>
		(100 * fill.getBoundingClientRect().width) / fill.parentElement!.getBoundingClientRect().width;
	expect(drawn()).toBe(0);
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
