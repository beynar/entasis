import '../../../app.css';
import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { animatedNumberDeltaProperty } from '../AnimatedNumber/animatedNumber.state.svelte.js';
import NumberTicker from './NumberTicker.svelte';

function wheelTurn(container: HTMLElement, key: string) {
	const wheel = container.querySelector(`[data-wheel][data-key="${key}"]`)!;
	const turn = wheel
		.getAnimations()
		.find(
			(animation) =>
				animatedNumberDeltaProperty in (animation.effect as KeyframeEffect).getKeyframes()[0]
		)!;
	turn.pause();
	return turn;
}

test('the last flips slow down in both directions without extending the update', async () => {
	const props = { value: 1, duration: 650 };
	const { container, rerender } = await render(NumberTicker, { props });
	const wheel = container.querySelector('[data-wheel]')!;
	for (const value of [9, 1, 2]) {
		await rerender({ ...props, value });
		const turn = wheelTurn(container, 'integer:0');
		await turn.ready;
		const remaining = (fraction: number) => {
			turn.currentTime = props.duration * fraction;
			return Math.abs(
				Number(getComputedStyle(wheel).getPropertyValue(animatedNumberDeltaProperty))
			);
		};
		const halfway = remaining(0.5);
		const lastQuarter = remaining(0.75);
		const lastEighth = remaining(0.875);
		expect(halfway - lastQuarter).toBeGreaterThan(lastQuarter);
		expect(lastQuarter - lastEighth).toBeGreaterThan(lastEighth);
		expect(lastEighth).toBeGreaterThan(0);
		expect(remaining(1)).toBeCloseTo(0);
		expect(turn.effect!.getComputedTiming().endTime).toBeCloseTo(props.duration);
		turn.finish();
		await expect.poll(() => container.querySelector('[data-animating]')).toBeNull();
	}
});

test('carries advance from the least significant digit and settle within one update', async () => {
	const props = { value: 12999, locale: 'en', duration: 650 };
	const { container, rerender } = await render(NumberTicker, { props });
	for (const value of [13000, 12999]) {
		await rerender({ ...props, value });
		const turns = [0, 1, 2, 3].map((pos) => wheelTurn(container, `integer:${pos}`));
		await Promise.all(turns.map((turn) => turn.ready));
		const timings = turns.map((turn) => {
			const { delay, endTime } = turn.effect!.getComputedTiming();
			return { delay: Number(delay), endTime: Number(endTime) };
		});
		expect(timings[0].delay).toBe(0);
		for (let i = 1; i < timings.length; i++) {
			expect(timings[i].delay).toBeGreaterThan(timings[i - 1].delay);
			expect(timings[i].endTime).toBeGreaterThan(timings[i - 1].endTime + 40);
		}
		expect(timings.at(-1)!.endTime).toBeCloseTo(props.duration);
		// A waiting wheel must show its old digit until the one to its right engages it.
		for (const turn of turns) turn.currentTime = timings[1].delay / 2;
		expect(turns[0].effect!.getComputedTiming().progress).toBeGreaterThan(0);
		expect(turns[1].effect!.getComputedTiming().progress).toBe(0);
		for (const turn of turns) turn.currentTime = timings[0].endTime + 1;
		expect(turns[0].effect!.getComputedTiming().progress).toBeNull();
		expect(turns[1].effect!.getComputedTiming().progress).toBeLessThan(1);
		for (const turn of turns) turn.finish();
		await expect.poll(() => container.querySelector('[data-animating]')).toBeNull();
	}
});

test('reversing a carry cancels waiting flaps without exposing their pending digits', async () => {
	const props = { value: 199, locale: 'en', duration: 650 };
	const { container, rerender } = await render(NumberTicker, { props });
	await rerender({ ...props, value: 200 });
	const turns = [0, 1, 2].map((pos) => wheelTurn(container, `integer:${pos}`));
	await Promise.all(turns.map((turn) => turn.ready));
	for (const turn of turns) turn.currentTime = 60;
	const hundreds = container.querySelector('[data-key="integer:2"]')!;
	const offset = () =>
		Number(getComputedStyle(hundreds).getPropertyValue(animatedNumberDeltaProperty));
	expect(offset()).toBe(-1);
	await rerender(props);
	expect(offset()).toBe(0);
	expect(hundreds.getAnimations()).toHaveLength(0);
	await expect.poll(() => container.querySelector('[data-animating]')).toBeNull();
	expect(container.querySelector('[aria-hidden=true]')?.textContent).toBe('199');
});

test('shorter runs settle first across the decimal point, skipping stationary places', async () => {
	const props = { value: 10.01, locale: 'en', duration: 650 };
	const { container, rerender } = await render(NumberTicker, { props });
	await rerender({ ...props, value: 19.32 });
	const stops = ['fraction:1', 'fraction:0', 'integer:0'].map((key) =>
		Number(wheelTurn(container, key).effect!.getComputedTiming().endTime)
	);
	expect(stops[0]).toBeLessThan(stops[1]);
	expect(stops[1]).toBeLessThan(stops[2]);
	expect(stops[2]).toBeCloseTo(props.duration);
});

test('a carry flips the upper face then the lower face, and a countdown reverses the hinge', async () => {
	const props = { value: 109, locale: 'en', duration: 1000 };
	const { container, rerender } = await render(NumberTicker, { props });
	const units = container.querySelector('[data-key="integer:0"]')!;
	const hundreds = container.querySelector('[data-key="integer:2"]')!;
	const rotation = (digit: number, face: '::before' | '::after') => {
		const numeral = units.querySelector(`[data-glyph="${digit}"]`)!;
		return new DOMMatrixReadOnly(getComputedStyle(numeral, face).transform).m23;
	};
	for (const [value, from, to, direction] of [
		[110, 9, 0, 1],
		[109, 0, 9, -1]
	] as const) {
		await rerender({ ...props, value });
		const turns = container.getAnimations({ subtree: true });
		for (const turn of turns) turn.pause();
		await Promise.all(turns.map((turn) => turn.ready));
		const seek = async (ms: number) => {
			for (const turn of turns) turn.currentTime = ms;
			await new Promise(requestAnimationFrame);
		};
		expect(hundreds.querySelectorAll('[data-slot=animated-number-numeral]')).toHaveLength(1);
		expect(container.querySelector('[data-slot=animated-number-text]')).toHaveTextContent(
			String(value)
		);

		const outgoing = direction === 1 ? '::before' : '::after';
		const incoming = direction === 1 ? '::after' : '::before';
		await seek(300);
		expect(rotation(from, outgoing) * -direction).toBeGreaterThan(0.1);
		expect(rotation(from, outgoing) * -direction).toBeLessThan(0.95);
		expect(rotation(from, incoming)).toBeCloseTo(0);
		await seek(700);
		expect(rotation(to, incoming) * direction).toBeGreaterThan(0.1);
		expect(rotation(to, incoming) * direction).toBeLessThan(0.95);
		expect(rotation(to, outgoing)).toBeCloseTo(0);

		for (const turn of turns) turn.finish();
		await expect.poll(() => container.querySelector('[data-animating]')).toBeNull();
	}
});

test('reversing mid-flip immediately turns back from the current angle', async () => {
	const props = { value: 5, locale: 'en', duration: 1000 };
	const { container, rerender } = await render(NumberTicker, { props });
	const wheel = container.querySelector('[data-wheel]')!;
	const angle = () => {
		const top = getComputedStyle(wheel.querySelector('[data-glyph="5"]')!, '::before');
		return Math.abs(new DOMMatrixReadOnly(top.transform).m23);
	};
	await rerender({ ...props, value: 6 });
	const [forward] = wheel.getAnimations();
	forward.pause();
	await forward.ready;
	forward.currentTime = 350;
	const before = angle();
	expect(before).toBeGreaterThan(0.1);
	await rerender(props);
	const reverse = wheel.getAnimations().at(-1)!;
	reverse.pause();
	reverse.currentTime = 0;
	expect(angle()).toBeCloseTo(before);
	for (const animation of wheel.getAnimations()) {
		animation.pause();
		animation.currentTime = Number(animation.currentTime) + 100;
	}
	expect(angle()).toBeLessThan(before - 0.05);
});

test('unsplit digits still roll and a duration of zero skips the flip', async () => {
	const props = { value: 5, locale: 'en', duration: 1000, split: false };
	const { container, rerender } = await render(NumberTicker, { props });
	await rerender({ ...props, value: 6 });
	const numeral = container.querySelector('[data-wheel] [data-current]')!;
	expect(getComputedStyle(numeral, '::before').content).toBe('none');
	expect(getComputedStyle(numeral).transform).not.toBe('none');
	await rerender({ ...props, value: 7, duration: 0, split: true });
	expect(container.querySelector('[data-animating]')).toBeNull();
	expect(container.querySelector('[data-wheel]')?.textContent).toBe('7');
});

test('live carries preserve wheel identity, update the accessible reading immediately and settle at the latest count', async () => {
	const props = { label: 'Views', locale: 'en', value: 999, duration: 450 };
	const { container, rerender } = await render(NumberTicker, { props });
	const digits = () => Array.from(container.querySelectorAll('[data-wheel]'));
	const units = digits().at(-1);
	const number = container.querySelector('[data-slot=animated-number]')!;
	const reading = () => number.querySelector('[data-slot=animated-number-text]')?.textContent;
	expect(digits()).toHaveLength(3);
	await rerender({ ...props, value: 1000 });
	expect(reading()).toBe('1,000');
	expect(number.hasAttribute('data-animating')).toBe(true);
	expect(digits().at(-1)).toBe(units);
	await rerender({ ...props, value: 1003 });
	await rerender({ ...props, value: 998 });
	expect(reading()).toBe('998');
	await expect.poll(() => number.hasAttribute('data-animating'), { timeout: 3000 }).toBe(false);
	expect(digits()).toHaveLength(3);
	expect(container.querySelectorAll('[data-slot=animated-number-numeral]')).toHaveLength(3);
	expect(number.querySelector('[aria-hidden=true]')?.textContent).toBe('998');
});

test('responsive wheels, gaps, leading zeroes, size caps and split faces', async () => {
	const props = {
		value: 42,
		locale: 'en',
		format: { minimumIntegerDigits: 6, useGrouping: false },
		animated: false
	};
	const { container, rerender } = await render(NumberTicker, { props });
	const digit = () => container.querySelector<HTMLElement>('[data-wheel]')!;
	const width = () => digit().getBoundingClientRect().width;
	container.style.width = '512px';
	const full = width();
	expect(full).toBeGreaterThan(64);
	expect(getComputedStyle(digit(), '::after').content).not.toBe('none');
	expect(container.querySelector('[data-slot=animated-number-text]')?.textContent).toBe('000042');
	container.style.width = '156px';
	expect(width()).toBeLessThan(full / 2);
	expect(container.scrollWidth).toBe(156);
	container.style.width = '512px';
	await rerender({
		...props,
		size: 'small',
		variant: 'solid',
		color: 'info',
		split: false,
		density: 'compact'
	});
	expect(getComputedStyle(digit(), '::after').content).toBe('none');
	expect(getComputedStyle(digit()).fontSize).toBe('24px');
	const gap = parseFloat(getComputedStyle(digit()).marginLeft);
	await rerender({ ...props, size: 'small', density: 'comfortable' });
	expect(parseFloat(getComputedStyle(digit()).marginLeft)).toBeGreaterThan(gap);
	expect(container.querySelector('[data-slot=number-ticker]')?.getAttribute('data-color')).toBe(
		'info'
	);
});

test('compact counts expose the displayed reading without a title or a tab stop', async () => {
	const props = {
		value: 149999,
		locale: 'en',
		format: { notation: 'compact' },
		prefix: '≈',
		suffix: '+'
	} as const;
	const { container } = await render(NumberTicker, { props });
	expect(container.querySelector('[data-slot=animated-number-text]')).toHaveTextContent('≈150K+');
	expect(container.firstElementChild).not.toHaveAttribute('title');
	expect(container.firstElementChild).not.toHaveAttribute('tabindex');
});

test('the formatted reading preserves cents and bigint digits', async () => {
	const props = {
		value: 1234567.89,
		locale: 'en',
		format: { minimumFractionDigits: 2 }
	} as const;
	const { container, rerender } = await render(NumberTicker, { props });
	const reading = () => container.querySelector('[data-slot=animated-number-text]')?.textContent;
	expect(reading()).toBe('1,234,567.89');
	await rerender({ ...props, value: 9007199254740993123n, format: { useGrouping: false } });
	expect(reading()).toBe('9007199254740993123');
});
