import { describe, expect, it } from 'vitest';
import { bind } from './state.svelte.js';

class OwnFieldTarget {
	label = 'initial-own-field';
	count = 0;
	constructor(opts: { label?: string; count?: number }) {
		bind(this, opts);
	}
}

class PlainPropTarget {
	mode = 'a';
	constructor(opts: { mode?: string }) {
		bind(this, opts);
	}
}

describe('bind()', () => {
	it('overrides ES2022 own class fields without being shadowed by the prototype', () => {
		let current = 'from-getter';
		const opts = {
			get label() {
				return current;
			},
			count: 42
		};
		const instance = new OwnFieldTarget(opts);
		expect(instance.label).toBe('from-getter');
		expect(instance.count).toBe(42);

		current = 'updated-getter';
		expect(instance.label).toBe('updated-getter');
	});

	it('does not mutate caller plain data properties when assigning on the target', () => {
		const callerOpts = { mode: 'b' };
		const instance = new PlainPropTarget(callerOpts);
		expect(instance.mode).toBe('b');

		instance.mode = 'c';
		expect(instance.mode).toBe('c');
		expect(callerOpts.mode).toBe('b');
	});
});
