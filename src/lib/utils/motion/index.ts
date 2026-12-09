import { useTheme } from '$lib/components/Theme/theme.state.svelte.js';
import type { ResponsiveProps } from '$lib/components/Theme/theme.js';
import { resolveMotionTokens, type DeepPartial, type MotionTokens } from '$lib/tailwind/scales.js';
import { easingFunctions, type Easing } from '$lib/transitions/easingFunctions.js';
import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
import type { FSOParams, FSOProps } from '$lib/transitions/transition.js';
import { getContext } from 'svelte';

export type { DeepPartial, MotionTokens };
export type { MotionDurationToken, MotionEasingToken } from '$lib/tailwind/scales.js';
export { defaultMotionTokens, resolveMotionTokens } from '$lib/tailwind/scales.js';

/**
 * One direction of a motion spec: FSO params whose `scale` may also be `'surface'`, the Theme's
 * `surfaceScale` token (what popovers and dialogs grow from).
 */
export type MotionSide = Omit<FSOParams, 'scale'> & { scale?: number | 'surface' };

/** One component's motion: the two directions plus the tokens they resolve against. */
export type MotionSpec = {
	in: MotionSide;
	out: MotionSide;
	/**
	 * Duration token name, or an explicit value in ms, for the way in. Defaults to `normal`. The
	 * way out lasts the Theme's `exitRatio` of it (0.8) unless its side names its own duration.
	 */
	duration?: keyof MotionTokens['duration'] | number;
	/**
	 * Easing role name, or an easing function name. Unset, or the `enter` role, the way in takes
	 * the `enter` role and the way out the `exit` role; anything else drives both directions.
	 */
	easing?: keyof MotionTokens['easing'] | Easing;
};

/** A resolved preset: FSO params whose `duration` is in ms and `easing` is a function name. */
export type ResolvedMotion = { in: FSOParams; out: FSOParams };

/** What the resolver needs from a Theme. `ThemeState` satisfies it. */
export type MotionTheme = {
	/** The resolved global motion scale. */
	motion: MotionTokens;
	/** When true every resolved duration is 0. */
	preferReducesMotion: boolean;
};

export type MotionVariantShape = Record<string, Record<string, DeepPartial<MotionSpec>>>;
export type MotionVariantSchema<V extends MotionVariantShape> = {
	[Variant in keyof V]?: keyof V[Variant] | undefined;
};
export type MotionConfig<V extends MotionVariantShape> = {
	base: MotionSpec;
	variants?: V;
	defaultVariants?: MotionVariantSchema<V>;
};
export type MotionOverride = DeepPartial<MotionSpec> | undefined | null;
export type MotionResolveOptions = {
	/** Theme whose tokens resolve `duration` / `easing`; defaults to the library scale. */
	theme?: MotionTheme;
	/** Partial specs deep-merged after base + variants, lowest priority first. */
	overrides?: MotionOverride | readonly MotionOverride[];
	/**
	 * An instance transition prop, already resolved for the current breakpoint. A side
	 * it names replaces the merged one; the flat form replaces both directions (the
	 * behaviour `ThemeState.splitTransition` has).
	 */
	transition?: FSOProps;
};
export type MotionResolver<V extends MotionVariantShape = MotionVariantShape> = (
	props?: MotionVariantSchema<V>,
	options?: MotionResolveOptions
) => ResolvedMotion;
export type AnyMotionResolver = (...args: never[]) => ResolvedMotion;

const fallbackTokens = resolveMotionTokens();
const fallbackTheme: MotionTheme = { motion: fallbackTokens, preferReducesMotion: false };

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => !!v && typeof v === 'object' && !Array.isArray(v);

const mergeInto = (target: Dict, source?: unknown): Dict => {
	if (!isDict(source)) return target;
	for (const k in source) {
		const v = source[k];
		if (v === undefined) continue;
		target[k] = isDict(v) ? mergeInto(isDict(target[k]) ? { ...target[k] } : {}, v) : v;
	}
	return target;
};

const transitionSide = (t: FSOProps | undefined, dir: 'in' | 'out') =>
	!t
		? undefined
		: 'in' in t || 'out' in t
			? (t as { in?: FSOParams; out?: FSOParams })[dir]
			: (t as FSOParams);

const resolveSide = (
	params: MotionSide,
	spec: MotionSpec,
	theme: MotionTheme,
	dir: 'in' | 'out'
): FSOParams => {
	const tokens = theme.motion;
	const baseDur =
		typeof spec.duration === 'number' ? spec.duration : tokens.duration[spec.duration ?? 'normal'];
	const ease =
		spec.easing === undefined || spec.easing === 'enter'
			? dir === 'in'
				? 'enter'
				: 'exit'
			: spec.easing;
	return {
		...params,
		scale: params.scale === 'surface' ? tokens.surfaceScale : params.scale,
		duration: theme.preferReducesMotion
			? 0
			: (params.duration ?? (dir === 'out' ? Math.round(baseDur * tokens.exitRatio) : baseDur)),
		easing:
			params.easing ??
			(ease in tokens.easing
				? tokens.easing[ease as keyof MotionTokens['easing']]
				: (ease as Easing))
	};
};

export const motion =
	<const V extends MotionVariantShape>(config: MotionConfig<V>): MotionResolver<V> =>
	(props, options) => {
		const theme = options?.theme ?? fallbackTheme;
		const spec = mergeInto({}, config.base) as MotionSpec;
		if (config.variants) {
			for (const variant in config.variants) {
				const selected = props?.[variant] ?? config.defaultVariants?.[variant];
				if (selected !== undefined) mergeInto(spec, config.variants[variant][selected as string]);
			}
		}
		const overrides = options?.overrides;
		for (const o of Array.isArray(overrides) ? overrides : [overrides]) mergeInto(spec, o);
		return {
			in: resolveSide(
				transitionSide(options?.transition, 'in') ?? spec.in ?? {},
				spec,
				theme,
				'in'
			),
			out: resolveSide(
				transitionSide(options?.transition, 'out') ?? spec.out ?? {},
				spec,
				theme,
				'out'
			)
		};
	};

export type ComponentMotionOverrides = {
	motion?: DeepPartial<MotionSpec>;
	transition?: ResponsiveProps<FSOProps>;
};
export type ComponentMotion<V extends MotionVariantShape = MotionVariantShape> = (
	props?: MotionVariantSchema<V>,
	overrides?: ComponentMotionOverrides
) => ResolvedMotion;

export const useComponentMotion = <V extends MotionVariantShape>(
	component: string,
	defaultMotion: MotionResolver<V>
): ComponentMotion<V> => {
	const theme = useTheme() as MotionTheme & {
		componentThemes?: Record<string, { motion?: DeepPartial<MotionSpec> } | undefined>;
		resolveResponsiveProps: <T>(props?: ResponsiveProps<T>, defaultValue?: T) => T;
	};
	const context = getContext<{ motion?: DeepPartial<MotionSpec> } | undefined>(`${component}Theme`);
	return (props, overrides) =>
		defaultMotion(props, {
			theme,
			overrides: [theme.componentThemes?.[component]?.motion, context?.motion, overrides?.motion],
			transition:
				overrides?.transition === undefined
					? undefined
					: theme.resolveResponsiveProps(overrides.transition)
		});
};

export const defaultRevealMotion = motion({
	base: {
		in: { axis: 'y', x: 0, y: 0, scale: 1, opacity: 0 },
		out: { axis: 'y', x: 0, y: 0, scale: 1, opacity: 0 },
		duration: 'moderate'
	}
});

export const useRevealSlide = () => {
	const theme = getContext<MotionTheme | undefined>('entasisTheme');
	const side = ({ duration, easing }: FSOParams) => ({
		duration,
		easing: easingFunctions[easing ?? 'cubicOut']
	});
	return () => {
		const r = defaultRevealMotion(undefined, {
			theme: theme ?? { motion: fallbackTokens, preferReducesMotion: prefersReducedMotion() }
		});
		return { in: side(r.in), out: side(r.out) };
	};
};
