import { expect, test } from 'vitest';
import { render } from 'svelte/server';
import WheelPicker from './WheelPicker.svelte';

test('a large list paints only its initial window, centered on the default before hydration', () => {
	const items = Array.from({ length: 10_000 }, (_, value) => ({ value, label: 'Year ' + value }));
	const { body } = render(WheelPicker, { props: { label: 'Year', items, defaultValue: 5000 } });
	expect(body).toContain('aria-label="Year"');
	expect(body.match(/role="option"/g)).toHaveLength(7);
	expect(body).toContain('aria-setsize="10000"');
	expect(body).toContain('aria-posinset="5001"');
	expect(body).toMatch(/aria-selected="true"[^>]*>Year 5000/);
	expect(body).not.toContain('Year 5004');
});

test('an empty wheel has no dangling active option', () => {
	const { body } = render(WheelPicker, { props: { label: 'Day', items: [] } });
	expect(body).toContain('aria-disabled="true"');
	expect(body).not.toContain('aria-activedescendant');
	expect(body).not.toContain('NaN');
});
