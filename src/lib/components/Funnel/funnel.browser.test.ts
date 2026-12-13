import '../../../app.css';
import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Funnel from './Funnel.svelte';

const series = {
	label: 'Journey',
	locale: 'en',
	data: [
		{ id: 1, label: 'Visits', value: 2400 },
		{ id: 2, label: 'Signups', value: 960 },
		{ id: 3, label: 'Purchases', value: 240, color: 'success' }
	]
} as const;
test('taper widths meet, the last stage stays straight and rates have independent denominators', async () => {
	const { container, rerender } = await render(Funnel, { props: series });
	const segments = () =>
		Array.from(container.querySelectorAll<HTMLElement>('[data-slot=funnel-segment]'));
	const rates = () =>
		Array.from(container.querySelectorAll('[data-slot=funnel-rate]'), (el) =>
			el.textContent?.trim()
		);
	expect(rates()).toEqual(['100%', '40%', '10%']);
	expect(segments()[0].closest('li')).not.toHaveAttribute('title');
	expect(segments()[0].style.clipPath).toContain('70% 100%');
	expect(segments()[1].style.clipPath).toContain('30% 0');
	expect(segments()[2].style.clipPath).toContain('55% 100%');
	expect(segments()[2].closest('li')).toHaveAttribute('data-color', 'success');
	await rerender({
		...series,
		shape: 'rounded',
		rate: 'previous',
		align: 'start',
		variant: 'solid'
	});
	expect(rates()).toEqual(['100%', '40%', '25%']);
	expect(segments().map((s) => s.style.width)).toEqual(['100%', '40%', '10%']);
	expect(segments()[2].closest('li')).toHaveAttribute(
		'title',
		'Purchases · 240 · 25% · Compared with Signups (960) · Change (Signups) -720 · -75%'
	);
	await rerender({ ...series, rate: 'none' });
	expect(container.querySelector('li[title]')).toBeNull();
	await rerender({ ...series, rate: 'none', showValues: false });
	expect(segments()[0].closest('li')).toHaveAttribute('title', 'Visits · 2,400');
	await rerender({ ...series, rate: 'none', shape: 'flat', showValues: false, tooltip: false });
	expect(rates()).toEqual([]);
	expect(container.querySelector('[data-slot=funnel-value]')).toBeNull();
	expect(segments()[0].closest('li')).not.toHaveAttribute('title');
});
test('counts can grow again after zero without a bogus rate', async () => {
	const { container } = await render(Funnel, {
		props: {
			...series,
			rate: 'previous',
			shape: 'flat',
			data: series.data.map((item, i) => ({ ...item, value: [36, 0, 72][i] }))
		}
	});
	expect(
		Array.from(
			container.querySelectorAll<HTMLElement>('[data-slot=funnel-segment]'),
			(s) => s.style.width
		)
	).toEqual(['50%', '0%', '100%']);
	expect(
		Array.from(container.querySelectorAll('[data-slot=funnel-rate]'), (s) => s.textContent?.trim())
	).toEqual(['100%', '0%', '—']);
});
test('automatic captions move above the funnel and wrap as a group for long readings', async () => {
	const { container } = await render(Funnel, {
		props: { ...series, data: [{ id: 1, label: 'Purchases', value: 1234567800000 }] }
	});
	const segment = container.querySelector('[data-slot=funnel-segment]')!;
	const label = container.querySelector('li')!.lastElementChild!.firstElementChild!;
	const amount = container.querySelector('[data-slot=funnel-value]')!;
	container.style.width = '520px';
	expect(label.getBoundingClientRect().left).toBeGreaterThan(segment.getBoundingClientRect().right);
	container.style.width = '158px';
	expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(
		amount.getBoundingClientRect().top
	);
	expect(amount.getBoundingClientRect().bottom).toBeLessThan(segment.getBoundingClientRect().top);
	expect(label.getBoundingClientRect().width).toBeGreaterThan(50);
	expect(container.scrollWidth).toBe(158);
});

test('a default tapered stage at zero has no surface even if the next stage grows', async () => {
	const props = {
		...series,
		rate: 'previous',
		showDelta: true,
		data: series.data.map((item, i) => ({ ...item, value: [100, 0, 50][i] }))
	} as const;
	const view = await render(Funnel, { props });
	const segments = view.container.querySelectorAll<HTMLElement>('[data-slot=funnel-segment]');
	expect(getComputedStyle(segments[1]).visibility).toBe('hidden');
	expect(segments[1].style.clipPath).not.toContain('75%');
	expect(segments[2].style.clipPath).toContain('75%');
	expect(segments[2].closest('li')).toHaveAttribute(
		'aria-label',
		'Purchases · 50 · — · Compared with Signups (0) · Change (Signups) +50 · —'
	);
	await view.rerender({
		...props,
		rate: 'first',
		data: series.data.map((item, i) => ({ ...item, value: [100, 80, 60][i] }))
	});
	expect(segments[2].closest('li')).toHaveAttribute(
		'aria-label',
		'Purchases · 60 · 60% · Compared with Visits (100) · Change (Signups) -20 · -25%'
	);
	expect(segments[2].closest('li')?.querySelector('[data-slot=funnel-delta]')).toHaveTextContent(
		'Δ -20'
	);
});
