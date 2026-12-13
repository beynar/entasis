import { expect, test } from 'vitest';
import { render } from 'svelte/server';
import Waterfall from './Waterfall.svelte';
import { waterfallSteps } from './waterfall.js';

test('negative balances, subtotals and absolute resets use the same zero', () => {
	const data = [
		{ id: 1, label: 'Start', value: 4 },
		{ id: 2, label: 'Cost', value: -7 },
		{ id: 3, label: 'Net', type: 'total' },
		{ id: 4, label: 'Income', value: 2 },
		{ id: 5, label: 'Reset', type: 'absolute', value: 3 },
		{ id: 6, label: 'Total', type: 'total' }
	] as const;
	const { steps, min, max } = waterfallSteps(data);
	expect([min, max]).toEqual([-3, 4]);
	expect(steps.map(({ from, to }) => [from, to])).toEqual([
		[0, 4],
		[4, -3],
		[0, -3],
		[-3, -1],
		[0, 3],
		[0, 3]
	]);
	const { body } = render(Waterfall, { props: { label: 'Profit', data, locale: 'en' } });
	expect(body).toContain('aria-label="Profit"');
	expect(body).toContain('aria-label="Income · +2 · -3 → -1"');
	expect(body.match(/data-slot="waterfall-connector"/g)).toHaveLength(4);
	expect(body).toContain('aria-label="Total · 3"');
});
test('zero, empty and missing amounts have finite geometry', () => {
	for (const data of [
		[],
		[
			{ id: 1, label: 'Open', value: NaN },
			{ id: 2, label: 'Cost', value: Infinity }
		]
	]) {
		const { body } = render(Waterfall, { props: { label: 'Report', data } });
		expect(body).not.toMatch(/Infinity|NaN/);
	}
});

test('unknown changes invalidate totals until an absolute value restores the balance', () => {
	for (const missing of [null, NaN, Infinity]) {
		const data = [
			{ id: 'opening', label: 'Opening', value: 30 },
			{ id: 'gap', label: 'Missing', value: missing },
			{ id: 'sold', label: 'Sold', value: 5 },
			{ id: 'partial', label: 'Partial', type: 'total' },
			{ id: 'reset', label: 'Reset', type: 'absolute', value: 12 },
			{ id: 'cost', label: 'Cost', value: -2 },
			{ id: 'total', label: 'Total', type: 'total' }
		] as const;
		const { steps, min, max } = waterfallSteps(data);
		expect(steps.map((s) => s.to)).toEqual([30, null, null, null, 12, 10, 10]);
		expect([min, max]).toEqual([0, 30]);
		const { body } = render(Waterfall, { props: { label: 'Profit', data, showBalance: true } });
		expect(body).toContain('Partial · Unavailable');
		expect(body).toContain('Sold · +5 · Unavailable → Unavailable');
		expect(body).toContain('Total · 10');
		expect(body.match(/data-slot="waterfall-connector"/g)).toHaveLength(2);
		expect(body.match(/data-slot="waterfall-bar"/g)).toHaveLength(4);
	}
	const { steps } = waterfallSteps([
		{ id: 1, label: 'Start', value: 30 },
		{ id: 2, label: 'Flat', value: 0 },
		{ id: 3, label: 'End', type: 'total' }
	]);
	expect(steps.map((s) => s.to)).toEqual([30, 30, 30]);
});
