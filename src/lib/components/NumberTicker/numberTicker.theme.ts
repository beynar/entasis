import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';
const defaultRoot = cva({
	base: 'grid w-full min-w-0 justify-items-center gap-md text-neutral tabular-nums [container-type:inline-size]'
});
const defaultLabel = cva({
	base: 'text-center text-sm font-medium text-neutral/70 [overflow-wrap:anywhere]'
});
const defaultNumber = cva({
	base: 'overflow-clip font-semibold text-color-readable [--animated-number-mask-height:0.22em] text-[length:min(var(--ticker-limit,6rem),calc(100cqw/(var(--ticker-units)+var(--ticker-wheels)*var(--ticker-gap))))]',
	variants: {
		density: {
			compact: '[--ticker-gap:0.05]',
			normal: '[--ticker-gap:0.11]',
			comfortable: '[--ticker-gap:0.18]'
		},
		size: {
			small: '[--ticker-limit:1.5rem]',
			normal: '[--ticker-limit:2.5rem]',
			large: '[--ticker-limit:4rem]'
		}
	}
});
const defaultDigit = cva({
	base: 'mx-[calc(var(--ticker-gap)*0.5em)] w-[0.94em] overflow-clip rounded-md text-center leading-[1.12]',
	variants: {
		variant: {
			soft: 'bg-color/10 text-color-readable',
			solid: 'bg-color text-color-contrast',
			outline: 'bg-surface text-color-readable ring-1 ring-inset ring-color-muted'
		},
		split: {
			true: 'after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:content-[""]'
		}
	},
	compoundVariants: [
		// Moving faces cover the numeral underneath, so the soft tint must be opaque.
		{
			split: true,
			variant: 'soft',
			class: 'bg-[color:color-mix(in_oklab,var(--color)_12%,var(--color-surface))]'
		},
		{
			split: true,
			variant: 'outline',
			class: 'ring-0 after:outline after:-outline-offset-1 after:outline-[color:var(--color-muted)]'
		}
	]
});
const defaultSymbol = cva({
	base: 'text-[length:clamp(var(--text-xs),0.65em,var(--text-5xl))] font-medium'
});
export const numberTickerTheme = {
	root: defaultRoot,
	label: defaultLabel,
	number: defaultNumber,
	digit: defaultDigit,
	symbol: defaultSymbol
};
export type NumberTickerTheme = typeof numberTickerTheme;
export type NumberTickerThemeProps = InferComponentTheme<NumberTickerTheme>;
export const setNumberTickerTheme = setComponentTheme<NumberTickerTheme>('number-ticker');
export const useNumberTickerTheme = useComponentTheme<NumberTickerTheme>(
	'number-ticker',
	numberTickerTheme
);
