/* eslint-disable svelte/prefer-svelte-reactivity -- prototype/key bookkeeping Sets are non-reactive */
import { BROWSER } from 'esm-env';
import { untrack } from 'svelte';

/**
 * The default a component writes into a bound prop the parent left `undefined`. On the server each
 * such write makes Svelte replay the parent's markup; a `null` or `false` default reads as the
 * parent's `undefined`, so it stays unwritten until the browser.
 */
export const boundDefault = <Value>(value: Value): Value | undefined =>
	BROWSER || (value !== null && value !== false) ? value : undefined;

export function createBindableValue<Value>(
	read: () => Value | undefined,
	write: (value: Value) => void,
	readDefault: () => Value
) {
	let retained: Value = $state(
		untrack(() => {
			const value = read();
			return value === undefined ? readDefault() : value;
		})
	);
	untrack(() => {
		if (read() === undefined && boundDefault(retained) !== undefined) write(retained);
	});

	return {
		get value(): Value {
			const value = read();
			return value === undefined ? retained : value;
		},
		set value(value: Value) {
			retained = value;
			write(value);
		}
	};
}

const OPTIONS = Symbol('entasis:options');
const INSTALLED_KEYS = Symbol('entasis:installed-keys');

export const bind = (ref: object, props: object) => {
	const proto = Object.getPrototypeOf(ref);
	if (proto && proto !== Object.prototype && !Object.hasOwn(ref, OPTIONS)) {
		(ref as Record<symbol, unknown>)[OPTIONS] = props;
		let installed = Object.hasOwn(proto, INSTALLED_KEYS)
			? (proto as Record<symbol, Set<string>>)[INSTALLED_KEYS]
			: undefined;
		if (!installed) {
			installed = new Set();
			Object.defineProperty(proto, INSTALLED_KEYS, { value: installed });
		}
		for (const key in props) {
			const desc = Object.getOwnPropertyDescriptor(props, key);
			if (!desc) continue;
			// Own class fields (ES2022) shadow prototype accessors, and plain data properties must not
			// mutate the caller's options object when reassigned on the instance.
			const isAccessor = Boolean(desc.get || desc.set);
			if (!isAccessor || Object.hasOwn(ref, key)) {
				Object.defineProperty(ref, key, desc);
				continue;
			}
			if (installed.has(key)) continue;
			if (key in proto) {
				Object.defineProperty(ref, key, desc);
				continue;
			}
			installed.add(key);
			Object.defineProperty(proto, key, {
				enumerable: true,
				configurable: true,
				get(this: Record<symbol, Record<string, unknown>>) {
					return this[OPTIONS]?.[key];
				},
				set(this: Record<symbol, Record<string, unknown>>, value: unknown) {
					if (this[OPTIONS]) this[OPTIONS][key] = value;
				}
			});
		}
		return;
	}
	Object.defineProperties(ref, Object.getOwnPropertyDescriptors(props));
};

/**
 * Installs prototype getters (and optional setters) reading from a single hidden options slot,
 * avoiding per-instance `Object.getOwnPropertyDescriptors` + `Object.defineProperties` overhead
 * and keeping state classes monomorphic in V8.
 */
export const defineOptionAccessors = <T extends object>(
	proto: object,
	keys: readonly (keyof T & string)[],
	writable?: readonly (keyof T & string)[],
	/** What an option left `undefined` reads as. */
	defaults?: Partial<Record<keyof T & string, unknown>>
) => {
	const writableSet = writable ? new Set<string>(writable) : null;
	const descriptors: PropertyDescriptorMap = {};
	for (let i = 0; i < keys.length; i++) {
		const key = keys[i];
		const fallback = defaults?.[key];
		const desc: PropertyDescriptor = {
			enumerable: true,
			configurable: true,
			get(this: Record<symbol, Record<string, unknown>>) {
				const value = this[OPTIONS][key];
				return value === undefined ? fallback : value;
			}
		};
		if (writableSet?.has(key)) {
			desc.set = function (this: Record<symbol, Record<string, unknown>>, value: unknown) {
				this[OPTIONS][key] = value;
			};
		}
		descriptors[key] = desc;
	}
	Object.defineProperties(proto, descriptors);
};

export const attachOptions = <T extends object>(ref: object, options: T): void => {
	(ref as Record<symbol, unknown>)[OPTIONS] = options;
};

/**
 * Base class whose constructor copies the option property descriptors onto the instance, so a state
 * class reads its options as own members without class/interface declaration merging.
 */
export const withOptions = <Options extends object>() =>
	class {
		constructor(options: Options) {
			bind(this, options);
		}
	} as unknown as new (options: Options) => Options;

class BindableStateClass<P extends object> {
	constructor(props: P) {
		bind(this, props);
	}
}

// Type helper to create a properly typed bindable state class
type TypedBindableStateClass<P extends object> = new (props: P) => BindableStateClass<P> & P;

export const createBindableStateClass = <P extends object>() => {
	return class extends BindableStateClass<P> {
		constructor(props: P) {
			super(props);
		}
	} as TypedBindableStateClass<P>;
};

// Goal:
// The goal of this class is to allow state encapsulation inside a class while still being able the bind the state of this class to the props of a component.
// Such as :
// When props change, the state of the class should be updated.
// When the state of the class changes, the bindable props of the component should be updated.
// This make the bindable prop the unique source of truth for the state of the class.
// The class can be extended to add more methods and properties that will update the state of the class like any other class.

// Functionalities:
// - Get the bindable props of the class (props that have a getter and a setter)
// - Get the dynamic props of the class (props that have a getter and no setter) that should trigger effect on change
// - Get the static props of the class (props that have a value)
// - Define the dynamic props of the class (props that have a getter and a setter)
// - Define the static props of the class (every other props)

// Usage

// class Test extends createBindableStateClass<{ name: string; age: number }>() {
// 	constructor(props: { name: string; age: number }) {
// 		super(props);
// 	}
// }

// let {
// 	name = $bindable(),
// 	age = $bindable()
// }: {
// 	name: string;
// 	age: number;
// } = $props();

// const test = new Test({
// 	get name() {
// 		return name;
// 	},
// 	set name(value: string) {
// 		name = value;
// 	},
// 	get age() {
// 		return age;
// 	},
// 	set age(value: number) {
// 		age = value;
// 	}
// });
