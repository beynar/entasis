import { getContext } from 'svelte';
import type { Messages } from './en.js';
import type { I18nInput } from './context.svelte.js';

const I18N_KEY = 'entasisI18n';
const scopedCache = new WeakMap<object, WeakMap<object, object>>();

/**
 * Lightweight component-scoped i18n resolver that avoids importing the full `en` catalog
 * (~45 KB) into components that only need a handful of default English strings.
 * Preserves exact merge order: component `defaults` -> global context (`setI18n`) -> `local`.
 * Reads `global` through a cached Proxy so in-place mutations on a `$state` catalog stay reactive.
 */
export function useScopedI18n<const D extends Partial<Messages>>(
	defaults: D,
	local?: Partial<Messages>
): D {
	const ctx = getContext<I18nInput | undefined>(I18N_KEY);
	const global = typeof ctx === 'function' ? ctx() : ctx;
	if (!global && !local) return defaults;
	if (!local && global) {
		let byGlobal = scopedCache.get(defaults);
		if (!byGlobal) {
			byGlobal = new WeakMap();
			scopedCache.set(defaults, byGlobal);
		}
		let merged = byGlobal.get(global) as D | undefined;
		if (!merged) {
			merged = new Proxy(defaults, {
				get(target, prop) {
					const gv = (global as Record<PropertyKey, unknown>)[prop];
					return gv !== undefined ? gv : (target as Record<PropertyKey, unknown>)[prop];
				}
			});
			byGlobal.set(global, merged);
		}
		return merged;
	}
	const out = { ...defaults } as Record<string, unknown>;
	for (const key in defaults) {
		const lv = local ? (local as Record<string, unknown>)[key] : undefined;
		if (lv !== undefined) out[key] = lv;
		else if (global) {
			const gv = (global as Record<string, unknown>)[key];
			if (gv !== undefined) out[key] = gv;
		}
	}
	return out as D;
}
