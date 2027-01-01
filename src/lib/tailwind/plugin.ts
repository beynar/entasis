// What the plugins that take a bare value (`shimmer-spread-8`, `scroll-fade-t-4`) share.
export type CssRule = {
	[key: string]: string | string[] | CssRule | CssRule[];
};

export type UtilityRules = Record<string, CssRule | CssRule[]>;

export type BareValue = {
	value: string;
};

type MatchUtilityValues = Record<string, string> & {
	__BARE_VALUE__?: (value: BareValue) => string | undefined;
};

export const withBareValue = (
	values: Record<string, string>,
	getBareValue: (value: BareValue) => string | undefined
) => {
	// Tailwind declares __BARE_VALUE__ beside a string index signature; this hook is
	// valid at runtime but impossible to express without a narrow assertion.
	return {
		...values,
		__BARE_VALUE__: getBareValue
	} as MatchUtilityValues;
};

export const isInteger = (value: string) => {
	const number = Number(value);
	return Number.isInteger(number) && number >= 0 && String(number) === value;
};

export const spacingValue = ({ value }: BareValue) =>
	isInteger(value) ? `calc(var(--spacing) * ${value})` : undefined;
