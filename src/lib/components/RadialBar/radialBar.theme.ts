import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
const defaultRoot = cva({
	base: 'flex w-full min-w-0 flex-wrap items-center justify-center gap-lg text-neutral tabular-nums'
});
const defaultDial = cva({
	base: 'relative w-full min-w-0 [container-type:inline-size]',
	variants: {
		fluid: { true: 'grow basis-48' },
		size: { small: 'max-w-32', normal: 'max-w-48', large: 'max-w-64' }
	}
});
const defaultSvg = cva({ base: 'block w-full fill-none' });
const defaultTrack = cva({ base: 'stroke-current text-color opacity-10' });
const defaultRing = cva({
	base: 'stroke-current text-color transition-[stroke-dashoffset] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: {
		indicatorStyle: {
			soft: 'text-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]',
			striped: '',
			solid: ''
		}
	}
});
const defaultCenter = cva({
	base: 'pointer-events-none absolute inset-1/4 flex min-w-0 flex-col items-center justify-center gap-xs text-neutral/70 text-[length:min(7cqw,var(--text-sm))] leading-none'
});
const defaultValue = cva({
	base: 'font-semibold tracking-tight text-neutral text-[length:min(16cqw,var(--text-4xl))]'
});
const defaultLegend = cva({ base: 'grid min-w-0 w-full max-w-48 gap-sm text-sm' });
const defaultItem = cva({
	base: 'data-highlighted:font-semibold data-highlighted:underline underline-offset-4 grid grid-cols-[auto_minmax(0,1fr)_fit-content(45%)] items-center gap-sm [overflow-wrap:anywhere]'
});
const defaultSwatch = cva({ base: 'size-2.5 rounded-full bg-color' });
export const radialBarTheme = {
	root: defaultRoot,
	dial: defaultDial,
	svg: defaultSvg,
	track: defaultTrack,
	ring: defaultRing,
	center: defaultCenter,
	value: defaultValue,
	legend: defaultLegend,
	item: defaultItem,
	swatch: defaultSwatch
};
export type RadialBarTheme = typeof radialBarTheme;
export type RadialBarThemeProps = InferComponentTheme<RadialBarTheme>;
export const setRadialBarTheme = setComponentTheme<RadialBarTheme>('radial-bar');
export const useRadialBarTheme = useComponentTheme<RadialBarTheme>('radial-bar', radialBarTheme);
