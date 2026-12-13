import '../../../app.css';
import { test, expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BulletChart from './BulletChart.svelte';

test('bounds, thresholds and target share the same scale on updates', async () => {
	const props = {
		label: 'Revenue',
		min: -20,
		max: 80,
		target: 55,
		value: 30,
		thresholds: [
			{ value: 60, color: 'success' },
			{ value: 20, color: 'warning' }
		]
	} as const;
	const view = await render(BulletChart, { props });
	const root = view.container.querySelector('[role=meter]')!;
	const marker = root.querySelector<SVGSVGElement>('[data-slot=bullet-chart-marker]')!;
	const tint = root.querySelector<HTMLElement>('[data-slot=bullet-chart-tint]')!;
	const goal = root.querySelector<HTMLElement>('[data-slot=bullet-chart-target]')!;
	expect(root.querySelector('[data-slot=bullet-chart-bar]')).toBeNull();
	expect(marker.style.left).toBe('50%');
	expect(tint.style.width).toBe('50%');
	expect(goal.style.left).toBe('75%');
	expect(
		[...root.querySelectorAll('[data-slot=bullet-chart-band]')].map((n) => n.getAttribute('width'))
	).toEqual(['40', '40', '20']);
	expect(props.thresholds[0].value).toBe(60);
	await view.rerender({ ...props, value: 100, target: -40 });
	expect(root).toHaveAttribute('aria-valuenow', '80');
	expect(marker.style.left).toBe('100%');
	expect(tint.style.width).toBe('100%');
	expect(goal.style.left).toBe('0%');
	expect(root).toHaveAttribute('aria-valuetext', '100 · above 80, Target -40 · below -20');
});

test.each(['line', 'ring', 'diamond'] as const)(
	'the value stays above a coincident %s target on a narrow scale',
	async (pointerType) => {
		const props = { label: 'Goal', size: 'small', pointerType, value: 0, target: 0 } as const;
		const { container, rerender } = await render(BulletChart, { props });
		container.style.width = '144px';
		const root = container.querySelector<HTMLElement>('[role=meter]')!;
		const marker = root.querySelector('[data-slot=bullet-chart-marker]')!;
		const goal = root.querySelector('[data-slot=bullet-chart-target]')!;
		const tint = root.querySelector('[data-slot=bullet-chart-tint]')!;
		const scale = root.querySelector('svg')!;
		for (const value of [0, 50, 100]) {
			await rerender({ ...props, value, target: value });
			await expect
				.poll(() => {
					const box = marker.getBoundingClientRect();
					const rail = scale.getBoundingClientRect();
					return Math.abs(box.left + box.width / 2 - (rail.left + (rail.width * value) / 100));
				})
				.toBeLessThan(0.5);
			const point = marker.getBoundingClientRect();
			const target = goal.getBoundingClientRect();
			expect(point.width).toBeGreaterThan(0);
			expect(point.left).toBeGreaterThanOrEqual(root.getBoundingClientRect().left);
			expect(point.right).toBeLessThanOrEqual(root.getBoundingClientRect().right);
			expect(point.bottom).toBeLessThan(target.top);
			expect(Math.abs(point.left + point.width / 2 - target.left - target.width / 2)).toBeLessThan(
				0.5
			);
			expect(tint.getBoundingClientRect().height).toBe(scale.getBoundingClientRect().height);
		}
	}
);

test('fill, scale and target use independent roles and shapes', async () => {
	const props = {
		label: 'Seats',
		value: 60,
		target: 85,
		variant: 'fill',
		trackVariant: 'rounded',
		pointerType: 'diamond',
		color: 'info',
		trackColor: 'neutral',
		targetColor: 'danger'
	} as const;
	const { container, rerender } = await render(BulletChart, { props });
	const bar = container.querySelector<HTMLElement>('[data-slot=bullet-chart-bar]')!;
	const marker = container.querySelector('[data-slot=bullet-chart-target]')!;
	expect(bar).toHaveClass('h-full', 'rounded-full');
	expect(bar).toHaveAttribute('data-color', 'info');
	expect(container.querySelector('[data-slot=bullet-chart-band]')).toHaveAttribute(
		'data-color',
		'neutral'
	);
	expect(marker).toHaveAttribute('data-color', 'danger');
	expect(marker).toHaveClass('rotate-45');
	expect(container.querySelector('svg')).toHaveClass('rounded-full');
	await rerender({ ...props, variant: 'bands', pointerType: 'ring', trackVariant: 'flat' });
	expect(marker).toHaveClass('rounded-full');
	expect(bar).toHaveClass('h-1/4', 'rounded-none');
	await rerender({ ...props, variant: 'bands', trackVariant: 'flat', indicatorStyle: 'solid' });
	expect(bar).toHaveClass('h-1/3');
	expect(container.querySelector('svg')).toHaveClass('rounded-none');
});

test('distinguishes real readings, limits, target and signed distance', async () => {
	const props = {
		label: 'Time',
		value: 120,
		target: 130,
		showDelta: true,
		thresholds: [{ value: 70, color: 'warning', label: 'Late' }]
	} as const;
	const { container, rerender } = await render(BulletChart, { props });
	const root = container.querySelector('[data-slot=bullet-chart]')!;
	expect(root).toHaveAttribute('aria-valuenow', '100');
	expect(root).toHaveAttribute(
		'aria-valuetext',
		'120 · Late · above 100 · Δ -10, Target 130 · above 100'
	);
	expect(root.querySelector('[data-slot=animated-number-text]')).toHaveTextContent('120');
	await rerender({ ...props, value: 100, target: 100 });
	expect(root).not.toHaveAttribute('data-overflow');
	expect(root).toHaveAttribute('aria-valuetext', '100 · Late · Δ 0, Target 100');
	await rerender({ ...props, value: -10, target: null });
	expect(root).toHaveAttribute('aria-valuetext', '-10 · below 0, Target Unavailable');
	expect(root.querySelector('[data-slot=bullet-chart-target]')).toBeNull();
});
