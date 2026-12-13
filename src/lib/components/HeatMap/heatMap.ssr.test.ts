import { test, expect } from 'vitest';
import { render } from 'svelte/server';
import HeatMap from './HeatMap.svelte';

test('a constant matrix has one shade and missing cells have no value', () => {
	const { body } = render(HeatMap, {
		props: {
			label: 'Grid',
			data: [
				[5, NaN],
				[5, null]
			]
		}
	});
	expect(body.match(/fill-opacity="1"/g)).toHaveLength(2);
	expect(body).not.toMatch(/NaN|Infinity/);
	expect(render(HeatMap, { props: { label: 'Grid', data: [] } }).body).not.toMatch(/NaN|Infinity/);
});
