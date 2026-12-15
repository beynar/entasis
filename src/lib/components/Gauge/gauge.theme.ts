import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

const defaultGaugeRoot = cva({
	base: 'inline-block w-full max-w-full align-middle text-neutral tabular-nums [container-type:inline-size]',
	variants: { size: { small: 'max-w-40', normal: 'max-w-60', large: 'max-w-80' } }
});

const defaultGaugeDial = cva({ base: 'relative' });

const defaultGaugeSvg = cva({ base: 'block w-full h-auto fill-none' });

const defaultGaugeTrack = cva({ base: 'stroke-neutral/10' });

const defaultGaugeIndicator = cva({
	base: 'stroke-current text-color transition-[stroke-dashoffset,color] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: {
		indicatorStyle: {
			soft: 'text-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]',
			striped: '',
			solid: ''
		}
	}
});

const defaultGaugeBand = cva({
	base: 'stroke-current text-color',
	variants: {
		indicatorStyle: {
			soft: 'text-[color:color-mix(in_oklab,var(--color)_40%,var(--color-surface))]',
			striped: '',
			solid: ''
		}
	}
});

const defaultGaugeTick = cva({ base: 'stroke-neutral/35' });

const defaultGaugePointer = cva({
	base: 'stroke-current fill-surface transition-[transform,color] duration-slower ease-standard motion-reduce:transition-none [html[data-entasis-reduce-motion]_&]:transition-none',
	variants: { pointerType: { ring: 'text-color', pill: 'text-color', line: 'text-neutral' } }
});

const defaultGaugeOutline = cva({ base: 'stroke-surface' });

const defaultGaugeValue = cva({
	base: 'absolute bottom-[3cqw] inset-x-1/4 text-center font-semibold tracking-tighter text-[length:min(20cqw,var(--text-7xl))] leading-none flex justify-center'
});

const defaultGaugeFooter = cva({
	base: 'grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-baseline text-center text-neutral/70 text-[length:clamp(0.625rem,5cqw,0.875rem)] leading-tight break-words'
});

const defaultGaugeLabel = cva({
	base: 'col-start-2 text-[length:clamp(0.75rem,6cqw,1rem)] font-medium text-neutral/70'
});

const defaultGaugeLimit = cva({ base: 'min-w-0 last:col-start-3' });

export const gaugeTheme = {
	root: defaultGaugeRoot,
	status: cva({ base: 'text-center text-xs text-neutral/70 [overflow-wrap:anywhere]' }),
	dial: defaultGaugeDial,
	svg: defaultGaugeSvg,
	track: defaultGaugeTrack,
	indicator: defaultGaugeIndicator,
	band: defaultGaugeBand,
	tick: defaultGaugeTick,
	pointer: defaultGaugePointer,
	outline: defaultGaugeOutline,
	value: defaultGaugeValue,
	footer: defaultGaugeFooter,
	label: defaultGaugeLabel,
	limit: defaultGaugeLimit
};
export type GaugeTheme = typeof gaugeTheme;
export type GaugeThemeProps = InferComponentTheme<GaugeTheme>;
export const setGaugeTheme = setComponentTheme<GaugeTheme>('gauge');
export const useGaugeTheme = useComponentTheme<GaugeTheme>('gauge', gaugeTheme);
