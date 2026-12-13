import { expect, test } from 'vitest';
import { render } from 'svelte/server';
import NumberTicker from './NumberTicker.svelte';

test('one readable value and localized wheels before hydration', () => {
	const { body } = render(NumberTicker, {
		props: {
			label: 'Members',
			value: 12500n,
			locale: 'fr-FR',
			prefix: '≈',
			suffix: '+',
			format: { minimumIntegerDigits: 6 }
		}
	});
	expect(body).toContain('aria-label="Members"');
	expect(body).toContain('≈012 500+');
	expect(body.match(/data-wheel/g)).toHaveLength(6);
	expect(body).not.toContain('data-animating');
});
test('invalid input does not invent a zero', () => {
	const { body } = render(NumberTicker, { props: { value: NaN } });
	expect(body).not.toMatch(/NaN|Infinity/);
	expect(body).toContain('Unavailable');
	expect(body).not.toContain('data-wheel');
});
