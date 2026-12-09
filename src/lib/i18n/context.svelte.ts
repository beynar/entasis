import { getContext, setContext } from 'svelte';
import { en, type Messages } from './en.js';

const I18N_KEY = 'entasisI18n';
const I18N_DIRECTION_KEY = 'entasisI18nDirection';

type I18nDirection = 'ltr' | 'rtl';

/**
 * A global i18n override: either a (partial) message object, or a getter returning one.
 * Use the getter form when the active locale can change at runtime so consumers stay reactive.
 */
export type I18nInput = Partial<Messages> | (() => Partial<Messages>);

/**
 * Set the app-wide message overrides, once, in the layout (alongside the theme).
 * Pass a whole locale object to switch language, or a partial to tweak individual strings.
 * Pass a getter (`() => currentLocale`) to switch locales reactively at runtime.
 */
export const setI18n = (messages: I18nInput) => setContext(I18N_KEY, messages);

export const setI18nDirection = (direction: () => I18nDirection) =>
	setContext(I18N_DIRECTION_KEY, direction);

const getI18nContext = () => getContext<I18nInput | undefined>(I18N_KEY);
const getI18nDirectionContext = () =>
	getContext<(() => I18nDirection) | undefined>(I18N_DIRECTION_KEY);

/** The direction getter installed by `setI18nDirection`, if any. Call during component init. */
export const getI18nDirection = () => getI18nDirectionContext();

const mergedCache = new WeakMap<Partial<Messages>, Messages>();
const mergeGlobal = (global: Partial<Messages>): Messages => {
	if (global === en) return en;
	let merged = mergedCache.get(global);
	if (!merged) {
		// Proxy targets `{}` (extensible) and delegates reads directly to `global` so in-place
		// mutations on a `$state` object stay reactive, frozen catalogs never violate Proxy
		// invariants on spread/ownKeys, and we avoid copying 1,000+ keys of `en` on every mount.
		merged = new Proxy({} as Messages, {
			get(_target, prop) {
				const value = Reflect.get(global, prop);
				return value !== undefined ? value : (en as Record<PropertyKey, unknown>)[prop];
			},
			has(_target, prop) {
				return prop in global || prop in en;
			},
			ownKeys() {
				return [...new Set([...Reflect.ownKeys(en), ...Reflect.ownKeys(global)])];
			},
			getOwnPropertyDescriptor(_target, prop) {
				const desc = Reflect.getOwnPropertyDescriptor(global, prop);
				if (desc && desc.value !== undefined) {
					return desc.configurable ? desc : { ...desc, configurable: true };
				}
				const fallback = Reflect.getOwnPropertyDescriptor(en, prop);
				return fallback && !fallback.configurable ? { ...fallback, configurable: true } : fallback;
			}
		});
		mergedCache.set(global, merged);
	}
	return merged;
};

/**
 * Resolve the active messages for a component. Merge order (lowest to highest priority):
 * English defaults -> global context (setI18n) -> per-instance `local` override.
 * Call inside `$derived(useI18n(i18n))` so it reacts to a runtime locale change.
 */
export const useI18n = (local?: Partial<Messages>): Messages => {
	const ctx = getI18nContext();
	const global = typeof ctx === 'function' ? ctx() : ctx;
	if (!global && !local) return en;
	if (!local) return mergeGlobal(global!);
	return global ? { ...mergeGlobal(global), ...local } : { ...en, ...local };
};

/**
 * The locale the app set through `I18n` or `setI18n`, or `undefined` without one, for formatting
 * that otherwise follows the browser. Call inside `$derived`, as `useI18n`.
 */
export const useI18nLocale = (): string | undefined => {
	const ctx = getI18nContext();
	return (typeof ctx === 'function' ? ctx() : ctx)?.locale;
};

export const useI18nDirection = (): I18nDirection | undefined => getI18nDirectionContext()?.();

/**
 * `useI18n` for code that resolves messages later, outside component initialisation (validation,
 * event handlers). Call it during initialisation; the returned function reads the active messages
 * whenever it runs, and stays reactive to a locale getter when read inside `$derived`.
 */
export const useI18nResolver = (): (() => Messages) => {
	const ctx = getI18nContext();
	if (!ctx) return () => en;
	return () => {
		const global = typeof ctx === 'function' ? ctx() : ctx;
		return global ? mergeGlobal(global) : en;
	};
};
