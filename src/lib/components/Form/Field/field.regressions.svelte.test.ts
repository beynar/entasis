import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import FieldRegressionsHarness from './FieldRegressionsHarness.test.svelte';
import type { FieldState } from './field.state.svelte.js';

const mountField = (name?: string) => {
	let captured!: { field: FieldState<'text'>; getValue: () => string };
	render(FieldRegressionsHarness, {
		props: {
			name,
			onReady: (api) => {
				captured = api;
			}
		}
	});
	return captured;
};

describe('FieldState regressions', () => {
	it('keeps `this` bound when public methods are destructured', () => {
		const { field, getValue } = mountField('email');
		const { reset, validate, setExternalErrors, clearExternalErrors, ariaAttrs } = field;

		setExternalErrors(['Server rejected']);
		flushSync();
		expect(field.errorMessages).toEqual(['Server rejected']);
		expect(ariaAttrs()['aria-invalid']).toBe('true');

		clearExternalErrors();
		flushSync();
		expect(field.errorMessages).toEqual([]);

		field.setValue('changed');
		flushSync();
		expect(getValue()).toBe('changed');
		expect(validate()).toEqual([false, 'changed']);

		reset();
		flushSync();
		expect(getValue()).toBe('initial');
	});

	it('allows setting field.name even when options.name was provided', () => {
		const { field } = mountField('initialName');
		expect(field.name).toBe('initialName');
		field.name = 'overriddenName';
		flushSync();
		expect(field.name).toBe('overriddenName');
	});

	it('never exposes a mutable shared empty errors array across field instances', () => {
		const a = mountField('a');
		const b = mountField('b');
		expect(a.field.errorMessages).toEqual([]);
		expect(b.field.errorMessages).toEqual([]);
		expect(a.field.errorMessages).not.toBe(b.field.errorMessages);
		a.field.setExternalErrors(['Only on A']);
		flushSync();
		expect(a.field.errorMessages).toEqual(['Only on A']);
		expect(b.field.errorMessages).toEqual([]);
	});
});
