import { getContext, setContext } from 'svelte';
import { cva, cx } from './engine.js';
import type { ClassValue, VariantProps } from './types.js';
import type { AnyMotionResolver, DeepPartial, MotionSpec } from '$lib/utils/motion/index.js';

export type ComponentVariant<T extends (...args: never[]) => unknown> = VariantProps<T>;

type StringKey<T> = T extends infer S | undefined ? (S extends string ? S : never) : never;

type CustomTheme<T> = {
	[K in keyof T]: Partial<{
		[KK in StringKey<T[K]>]: string;
	}>;
} & {
	base?: string;
};

/**
 * A slot is either a `cva` part (classes) or a `motion()` preset. `motion` is a
 * reserved slot name: it carries the component's transition, not classes, so the
 * `theme` prop covers both.
 */
type ComponentTheme = {
	[K in string]: ReturnType<typeof cva> | AnyMotionResolver;
};

// Naked type parameter so the check distributes: a `ComponentTheme` whose slots are
// only known through the index signature hands us the `cva | motion` union.
type SlotTheme<Slot> = Slot extends AnyMotionResolver
	? DeepPartial<MotionSpec>
	: Slot extends ReturnType<typeof cva>
		? CustomTheme<VariantProps<Slot>> & { base?: string }
		: never;

export type InferComponentTheme<T extends ComponentTheme> = Partial<{
	[K in keyof T]: SlotTheme<T[K]>;
}> & {
	override?: boolean;
};

export const setComponentTheme =
	<T extends ComponentTheme>(component: string) =>
	(theme: InferComponentTheme<T>) => {
		setContext(`${component}Theme`, theme);
	};

type SlotOverride = Record<string, string | Record<string, string> | undefined>;

// An override contributes its `base` plus one class per variant value actually
// passed. Iterates the override's keys (usually just `base`) instead of `props`.
const pick = (o: SlotOverride | undefined, props: Record<string, unknown> | undefined) => {
	if (!o) return undefined;
	const result: ClassValue = o.base;
	if (!props) return result;
	let list: ClassValue[] | null = null;
	for (const key in o) {
		if (key === 'base') continue;
		const value = props[key];
		if (value === undefined) continue;
		const cls = (o[key] as Record<string, string> | undefined)?.[`${value}`];
		if (!cls) continue;
		if (!list) list = result ? [result, cls] : [cls];
		else list.push(cls);
	}
	return list ?? result;
};

type ThemeSource = (Record<string, SlotOverride> & { override?: boolean }) | null | undefined;

// `<Theme components>` is the registry every subtree inherits. Read through the Theme
// context key so this module stays free of Theme imports.
const themeContext = () =>
	getContext<{ componentThemes?: Record<string, ThemeSource>; classMerge?: typeof cx } | undefined>(
		'entasisTheme'
	);

/** The resolver `useComponentTheme` returns: the theme's class slots, optionally pre-bound. */
export type UseComponentTheme<T extends ComponentTheme> = {
	/** With shared variant values: every class slot already carrying them (`slots.root()`). */
	(theme: InferComponentTheme<T> | undefined, shared: SharedThemeProps<T>): BoundTheme<T>;
	/** The resolved theme, one class function per slot. Last, so `ReturnType` reads this one. */
	(theme?: InferComponentTheme<T>): T;
};

/**
 * Resolves a component's class slots through the same ladder `useComponentMotion` walks,
 * lowest first: the component's own theme, the `<Theme components>` registry, a
 * `set<Component>Theme` subtree, then the instance `theme` prop. Each rung layers on the
 * one below it — a subtree that restyles one slot must not drop the registry's others.
 */
export const useComponentTheme = <T extends ComponentTheme>(
	component: string,
	defaultTheme: T
): UseComponentTheme<T> => {
	const ctxKey = `${component}Theme`;
	const slotKeys = Object.keys(defaultTheme).filter((slot) => slot !== 'motion');
	const resolve = (rawTheme?: InferComponentTheme<T>): T => {
		const ctx = getContext<ThemeSource>(ctxKey);
		const provider = themeContext();
		const registry = provider?.componentThemes?.[component];
		const merge = provider?.classMerge ?? cx;
		if (merge === cx && !ctx && !registry && !rawTheme) return defaultTheme;

		const localOverride = rawTheme?.override;
		const override = localOverride ?? ctx?.override ?? registry?.override ?? false;

		let theme: Record<string, unknown> | null = null;
		for (let i = 0; i < slotKeys.length; i++) {
			const slot = slotKeys[i];
			const registrySlot = registry?.[slot];
			const ctxSlot = ctx?.[slot];
			const localSlot = (rawTheme as Record<string, SlotOverride | undefined> | undefined)?.[slot];
			if (merge === cx && !registrySlot && !ctxSlot && !localSlot) continue;
			if (!theme) theme = { ...defaultTheme };
			const defaultSlot = defaultTheme[slot] as ReturnType<typeof cva>;
			theme[slot] = (props?: Record<string, unknown>) => {
				// Instance class/className must land after theme overrides.
				const { class: klass, className, ...variants } = props ?? {};
				return merge(
					override && (registrySlot || ctxSlot || localSlot) ? null : defaultSlot(variants),
					pick(registrySlot, variants),
					pick(ctxSlot, variants),
					pick(localSlot, variants),
					klass as ClassValue,
					className as ClassValue
				);
			};
		}
		return theme ? (theme as T) : defaultTheme;
	};
	return ((rawTheme?: InferComponentTheme<T>, shared?: SharedThemeProps<T>) => {
		const resolved = resolve(rawTheme);
		if (!shared) return resolved;
		const bound: Record<string, SlotFn> = {};
		for (let i = 0; i < slotKeys.length; i++) {
			const slot = slotKeys[i];
			const fn = resolved[slot] as SlotFn;
			bound[slot] = (props) => fn(props ? { ...shared, ...props } : shared);
		}
		return bound as BoundTheme<T>;
	}) as UseComponentTheme<T>;
};

/**
 * One component's entry in the `<Theme components>` registry: the same object a
 * `set<Component>Theme` call takes — class slots plus the reserved `motion` slot.
 */
export type ComponentThemeOverride = {
	/**
	 * Drops the component's own classes instead of merging on top of them. Read from the
	 * highest rung that declares it: instance `theme`, then `set<Component>Theme`, then here.
	 */
	override?: boolean;
	/** Motion preset override for the component. */
	motion?: DeepPartial<MotionSpec>;
	/** Class overrides, one entry per theme slot. */
	[slot: string]: unknown;
};

/** App-wide component theme defaults, keyed by the component's theme context name. */
export type ComponentThemeRegistry = Record<string, ComponentThemeOverride>;

type SlotFn = (props?: Record<string, unknown>) => string;
type SlotProps<S> = S extends (props?: infer P) => string ? NonNullable<P> : never;
type KeysOfUnion<U> = U extends unknown ? keyof U : never;
type ValueIn<U, K> = U extends unknown ? (K extends keyof U ? U[K] : never) : never;
// The class slots of a theme — `motion` resolves a transition, not a string, and drops out.
type ClassSlots<T> = { [K in keyof T as T[K] extends (props?: never) => string ? K : never]: T[K] };
type AnySlotProps<T> = SlotProps<ClassSlots<T>[keyof ClassSlots<T>]>;

/** Every variant any class slot of the theme accepts, each valued as the union the slots take. */
export type SharedThemeProps<T extends ComponentTheme> = {
	[K in Exclude<KeysOfUnion<AnySlotProps<T>>, 'class' | 'className'>]?: ValueIn<AnySlotProps<T>, K>;
};

/** The theme's class slots, each already carrying the shared props. */
export type BoundTheme<T extends ComponentTheme> = {
	[K in keyof ClassSlots<T>]: (props?: SlotProps<ClassSlots<T>[K]>) => string;
};

/**
 * The primitive behind a `use{Component}Theme(theme, shared)` resolver's second argument.
 *
 * Binds a component's variant values to every class slot at once, so a template reads
 * `slots.root()` instead of threading the same props into each call. A slot can still add its
 * own on top — `slots.panel({ placement: 'static' })`, `slots.root({ className })` — and a
 * slot ignores any shared variant it does not declare, exactly as `cva` always has.
 *
 * Every slot now sees every prop, so a theme override keyed on a variant the component used
 * to pass only to its root (`prefix: { color: { primary } }`) reaches the slot it names.
 * Each slot still resolves and merges its own classes; what this removes is the threading.
 */
export const bindTheme = <T extends ComponentTheme>(
	theme: T,
	shared: SharedThemeProps<T>
): BoundTheme<T> => {
	const bound: Record<string, SlotFn> = {};
	for (const slot in theme) {
		if (slot === 'motion') continue;
		const resolve = theme[slot] as SlotFn;
		bound[slot] = (props) => resolve(props ? { ...shared, ...props } : shared);
	}
	return bound as BoundTheme<T>;
};
