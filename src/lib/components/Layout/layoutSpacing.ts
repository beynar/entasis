export type LayoutSpacing = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const spacingValues = {
	none: {
		paddingInline: 'px-0',
		paddingBlock: 'py-0',
		css: '0px'
	},
	xs: {
		paddingInline: 'px-xs',
		paddingBlock: 'py-xs',
		css: 'var(--space-xs)'
	},
	sm: {
		paddingInline: 'px-sm',
		paddingBlock: 'py-sm',
		css: 'var(--space-sm)'
	},
	md: {
		paddingInline: 'px-md',
		paddingBlock: 'py-md',
		css: 'var(--space-md)'
	},
	lg: {
		paddingInline: 'px-lg',
		paddingBlock: 'py-lg',
		css: 'var(--space-lg)'
	},
	xl: {
		paddingInline: 'px-xl',
		paddingBlock: 'py-xl',
		css: 'var(--space-xl)'
	}
} as const satisfies Record<
	LayoutSpacing,
	{
		paddingInline: string;
		paddingBlock: string;
		css: string;
	}
>;

const selectSpacingValues = <Key extends keyof (typeof spacingValues)[LayoutSpacing]>(key: Key) =>
	Object.fromEntries(
		Object.entries(spacingValues).map(([spacing, values]) => [spacing, values[key]])
	) as Record<LayoutSpacing, (typeof spacingValues)[LayoutSpacing][Key]>;

export const layoutPaddingInlineClasses = selectSpacingValues('paddingInline');
export const layoutPaddingBlockClasses = selectSpacingValues('paddingBlock');
export const layoutSpacingCssValues = selectSpacingValues('css');

/** A size as CSS writes it: a number is a count of pixels. */
export const cssSize = (value: number | string | undefined) =>
	typeof value === 'number' ? (Number.isFinite(value) ? `${value}px` : undefined) : value;
