import { render } from 'svelte/server';
import { test, expect } from 'vitest';
import Gauge from './Gauge.svelte';
import type { GaugeProps } from './gauge.props.js';

const html = (props: GaugeProps) => render(Gauge, { props }).body;

test('bounds the meter and passes the actual reading to the spoken formatter', () => {
	const body = html({
		value: 55,
		min: -20,
		max: 40,
		label: 'Outside',
		locale: 'en-US',
		format: { style: 'unit', unit: 'celsius' },
		getAriaValueText: ({ value, formattedValue }) => (value === 55 ? formattedValue + ' high' : '')
	});
	expect(body).toContain('role="meter"');
	expect(body).toContain('aria-label="Outside"');
	expect(body).toContain('aria-valuenow="40"');
	expect(body).toContain('aria-valuetext="55°C high"');
	expect(body).toContain('rotate(180deg)');
});

test('maps percentage text and pointer to a nonzero minimum', () => {
	const body = html({ value: 30, min: 20, max: 40, showIndicatorAs: 'percentage', locale: 'en' });
	expect(body).toContain('aria-valuetext="50%"');
	expect(body).toContain('rotate(90deg)');
});

test('invalid inputs do not leak into SVG or ARIA', () => {
	const body = html({ value: NaN, min: Infinity, max: -1, tickCount: Infinity });
	expect(body).not.toMatch(/NaN|Infinity/);
	expect(body).not.toContain('aria-valuenow');
	expect(body).toContain('role="img"');
	expect(body).toContain('Unavailable');
	expect(body).not.toContain('data-slot="gauge-pointer"');
});

test('reports the real value outside the scale and suppresses pointers for gaps in bands', () => {
	const props = {
		min: 20,
		max: 100,
		variant: 'bands',
		thresholds: [{ value: 90, color: 'danger', label: 'Hot' }]
	} as const;
	const over = html({ ...props, value: 140 });
	expect(over).toContain('aria-valuetext="140 · Hot · above 100"');
	expect(over).toContain('aria-valuenow="100"');
	expect(html({ ...props, value: 140, showIndicatorAs: 'percentage' })).toContain('150%');
	expect(html({ ...props, value: null })).not.toContain('data-slot="gauge-pointer"');
});
