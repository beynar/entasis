import { getContext } from 'svelte';
import type { Messages } from './en.js';
import type { I18nInput } from './context.svelte.js';

const I18N_KEY = 'entasisI18n';
const scopedCache = new WeakMap<object, WeakMap<object, object>>();

/** The messages a component declares, by key, in English. */
type Scope<Key extends keyof Messages> = Pick<Messages, Key>;

/** Component `defaults` -> global context (`setI18n`) -> per-instance `local`. */
const resolve = <Key extends keyof Messages>(
	defaults: Scope<Key>,
	ctx: I18nInput | undefined,
	local?: Partial<Messages>
): Scope<Key> => {
	const global = typeof ctx === 'function' ? ctx() : ctx;
	if (!global && !local) return defaults;
	if (local) {
		const out = { ...defaults };
		for (const key in defaults) {
			const value = local[key] ?? global?.[key];
			if (value !== undefined) out[key] = value as Scope<Key>[typeof key];
		}
		return out;
	}
	let byGlobal = scopedCache.get(defaults);
	if (!byGlobal) scopedCache.set(defaults, (byGlobal = new WeakMap()));
	let merged = byGlobal.get(global!) as Scope<Key> | undefined;
	if (!merged) {
		// Reads `global` at each access, so an in-place change to a `$state` catalog stays reactive.
		merged = new Proxy(defaults, {
			get: (target, prop) =>
				(global as Record<PropertyKey, unknown>)[prop] ??
				(target as Record<PropertyKey, unknown>)[prop]
		});
		byGlobal.set(global!, merged);
	}
	return merged;
};

/**
 * The active messages for the keys a component declares in `defaults`, its own English words:
 *
 * ```ts
 * import * as en from '$lib/i18n/en.messages.js';
 * const I18N = { close: en.close }; // in `<script module>`: one object for every instance
 * const t = $derived(useScopedI18n(I18N));
 * ```
 *
 * Only those words reach a bundle, where `useI18n` brings the whole English catalog. Call it
 * inside `$derived`, so it follows a runtime locale change.
 */
export const useScopedI18n = <Key extends keyof Messages>(
	defaults: Scope<Key>,
	local?: Partial<Messages>
): Scope<Key> => resolve(defaults, getContext<I18nInput | undefined>(I18N_KEY), local);

/**
 * `useScopedI18n` for code that resolves messages later, outside component initialisation
 * (validation, event handlers). Call it during initialisation; the returned function reads the
 * active messages whenever it runs, and stays reactive when read inside `$derived`.
 */
export const useScopedI18nResolver = <Key extends keyof Messages>(
	defaults: Scope<Key>
): (() => Scope<Key>) => {
	const ctx = getContext<I18nInput | undefined>(I18N_KEY);
	return () => resolve(defaults, ctx);
};
