import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

// Vega look: a quiet surface (subtle ring + lift-1 instead of a heavy raised
// shadow), medium-weight title, muted description. `size` scales typography
// only; `density` owns paddings and gaps ('comfortable' matches vega's default
// 6-scale, 'normal' its sm 4-scale).
//
// Nesting needs no declaration here: the `rounded-lg py-*` root publishes its radius and vertical
// gap to the header/content/footer wrappers, and each wrapper's own `px-*` publishes the
// horizontal one to what it holds, so anything flush inside a part computes the right corner from
// `rounded-<step>-concentric`. Nothing the Card ships reads it — a Card-shaped child, a Stat
// inside one, is `rounded-lg` like the Card itself and so reads as equal rather than concentric
// (12/12 at the default radius preset, 30/30 at `round`). That is deliberate: it floats in the
// padding instead of sitting flush against it.
const defaultCard = cva({
	base: 'group/card text-neutral flex flex-col rounded-lg tabular-nums transition-[color,background-color,box-shadow,translate,opacity]',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm',
			large: 'text-base'
		},
		density: {
			compact: 'py-lg gap-lg',
			normal: 'py-xl gap-[var(--card-gap,var(--space-xl))]',
			comfortable: 'py-layout-md gap-layout-md'
		},
		// The color itself flows through the data-color attribute (bg-color /
		// ring-color / text-color-contrast resolve against it); the axis stays for
		// per-color theme overrides.
		color: {
			primary: '',
			secondary: '',
			neutral: '',
			danger: '',
			success: '',
			warning: '',
			info: ''
		},
		// Text color follows the SURFACE: contrast tone on a solid color fill,
		// plain foreground on transparent/tinted surfaces (contrast text there is
		// unreadable — it's meant for a color-filled background).
		variant: {
			// `--card-ring` lets a theme draw the card edge apart from the kit's hairline.
			solid:
				'bg-color text-color-contrast ring-1 ring-[color:var(--card-ring,var(--color-neutral-muted))]',
			outline: 'bg-transparent text-color-readable ring-1 ring-color',
			// Every role's muted tint, the soft fill, sits one fixed step off the page, and so does
			// `neutral-muted`, the hairline outline Buttons, Chips and fields draw. On a soft card
			// that edge matched the fill and vanished (1.00:1), so the card's contents draw it one
			// step stronger: 6% toward the ink, the hairline's page contrast again (light 1.14:1).
			soft: 'bg-color-muted text-color-muted-readable [--card-soft-hairline:color-mix(in_oklab,var(--color-neutral-muted),var(--color-neutral)_6%)] *:[--color-neutral-muted:var(--card-soft-hairline)]',
			// No ! on bg-transparent: it would also defeat the clickable hover bg.
			ghost: 'bg-transparent text-neutral'
		},
		// Internal: set when the card has an onclick or href — interactive cards
		// get cursor, hover, press and keyboard-focus treatment.
		clickable: {
			true: 'state-layer cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-focus/50 active:translate-y-px',
			false: ''
		},
		disabled: {
			true: 'opacity-50 cursor-not-allowed *:pointer-events-none',
			false: null
		},
		// A cover sits flush against the top edge, so the card drops its top padding.
		hasCover: {
			true: 'pt-0',
			false: ''
		},
		// Elevation step of a solid card; only solid casts a shadow (compound variants below).
		elevation: {
			1: '',
			2: '',
			3: '',
			4: '',
			5: ''
		}
	},
	defaultVariants: {
		hasCover: false,
		size: 'normal',
		density: 'normal',
		color: 'neutral',
		variant: 'solid',
		clickable: false,
		disabled: false,
		elevation: 1
	},
	compoundVariants: [
		// Solid cards lift by their elevation step; a clickable one rises one step on hover. The
		// shared state layer owns transient fill feedback for every clickable surface.
		{ variant: 'solid', elevation: 1, class: 'lift-1' },
		{ variant: 'solid', elevation: 2, class: 'lift-2' },
		{ variant: 'solid', elevation: 3, class: 'lift-3' },
		{ variant: 'solid', elevation: 4, class: 'lift-4' },
		{ variant: 'solid', elevation: 5, class: 'lift-5' },
		{ clickable: true, variant: 'solid', elevation: 1, class: 'hover:lift-2' },
		{ clickable: true, variant: 'solid', elevation: 2, class: 'hover:lift-3' },
		{ clickable: true, variant: 'solid', elevation: 3, class: 'hover:lift-4' },
		{ clickable: true, variant: 'solid', elevation: 4, class: 'hover:lift-5' },
		// Neutral card: an elevated surface distinct from the page background
		// (bg-surface would blend in, especially in dark mode).
		{
			color: 'neutral',
			variant: 'solid',
			class: 'bg-surface-raised text-neutral'
		},
		{
			color: 'neutral',
			variant: 'outline',
			class: 'ring-neutral-muted text-neutral'
		},
		// Neutral soft card: plain ink, not the grey `muted-readable` (titles and figures came out
		// lighter than `text-neutral/70` body copy). Its fill is the neutral tint lifted 40% toward
		// the floating surface, off the shared muted step every role's tint and the hairline sit on,
		// so a primary-muted tile or avatar on it stays visible instead of matching it (1.00:1).
		{
			color: 'neutral',
			variant: 'soft',
			class:
				'bg-[color:color-mix(in_oklab,var(--color-neutral-muted)_60%,var(--color-surface-floating))] text-neutral'
		}
	]
});

const defaultCardHeader = cva({
	base: 'grid auto-rows-min items-start',
	variants: {
		density: {
			compact: 'px-lg gap-micro',
			normal: 'px-xl gap-xs',
			comfortable: 'px-layout-md gap-sm'
		},
		hasAction: {
			true: 'grid-cols-[1fr_auto]',
			false: ''
		},
		hasMedia: {
			true: 'gap-x-md grid-cols-[auto_1fr]',
			false: ''
		},
		hasBorder: {
			true: 'border-b border-neutral-muted',
			false: ''
		},
		variant: {
			solid: '',
			outline: '',
			soft: '',
			ghost: ''
		}
	},
	defaultVariants: {
		density: 'normal',
		hasAction: false,
		hasMedia: false,
		hasBorder: false
	},
	compoundVariants: [
		{ hasMedia: true, hasAction: true, class: 'grid-cols-[auto_1fr_auto]' },
		{ hasBorder: true, density: 'compact', class: 'pb-lg' },
		{ hasBorder: true, density: 'normal', class: 'pb-xl' },
		{ hasBorder: true, density: 'comfortable', class: 'pb-layout-md' }
	]
});

const defaultCardTitle = cva({
	base: 'font-medium [font-weight:var(--title-weight,var(--font-weight-medium))] leading-normal',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm',
			large: 'text-base'
		},
		variant: {
			solid: 'text-color-contrast group-data-[color=neutral]/card:text-neutral',
			outline: 'text-color-readable group-data-[color=neutral]/card:text-neutral',
			soft: 'text-color-muted-readable group-data-[color=neutral]/card:text-neutral',
			ghost: 'text-color-readable group-data-[color=neutral]/card:text-neutral'
		},
		hasMedia: {
			true: 'col-start-2 min-w-0 self-center',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		hasMedia: false
	}
});

const defaultCardDescription = cva({
	base: 'text-neutral/70 leading-normal',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-xs',
			large: 'text-sm'
		},
		variant: {
			solid: 'text-color-contrast group-data-[color=neutral]/card:text-neutral/70',
			outline: '',
			soft: 'text-color-muted-readable group-data-[color=neutral]/card:text-neutral/70',
			ghost: ''
		},
		hasMedia: {
			true: 'col-start-2 min-w-0',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		hasMedia: false
	}
});

const defaultCardAction = cva({
	base: 'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
	variants: {
		hasMedia: {
			true: 'col-start-3',
			false: ''
		}
	},
	defaultVariants: {
		hasMedia: false
	}
});

// An image or a block across the top of the card, flush with its edges and its top corners.
const defaultCardCover = cva({
	base: 'overflow-hidden rounded-t-[inherit] *:block *:w-full'
});

// A face, an icon or a thumbnail before the title, centred on the title and description beside it.
const defaultCardMedia = cva({
	base: 'col-start-1 row-start-1 flex shrink-0 items-center self-center',
	variants: {
		twoLines: {
			true: 'row-span-2',
			false: ''
		}
	},
	defaultVariants: {
		twoLines: false
	}
});

const defaultCardContent = cva({
	base: '',
	variants: {
		density: {
			compact: 'px-lg',
			normal: 'px-xl',
			comfortable: 'px-layout-md'
		},
		hasBorderTop: {
			true: '',
			false: ''
		},
		hasBorderBottom: {
			true: '',
			false: ''
		}
	},
	defaultVariants: {
		density: 'normal'
	},
	compoundVariants: []
});

const defaultCardFooter = cva({
	base: 'flex flex-wrap items-center',
	variants: {
		density: {
			compact: 'px-lg gap-md',
			normal: 'px-xl gap-md',
			comfortable: 'px-layout-md gap-lg'
		},
		hasBorder: {
			true: 'border-t border-neutral-muted',
			false: ''
		}
	},
	defaultVariants: {
		density: 'normal',
		hasBorder: false
	},
	compoundVariants: [
		{ hasBorder: true, density: 'compact', class: 'pt-lg' },
		{ hasBorder: true, density: 'normal', class: 'pt-xl' },
		{ hasBorder: true, density: 'comfortable', class: 'pt-layout-md' }
	]
});

export const cardTheme = {
	root: defaultCard,
	header: defaultCardHeader,
	cover: defaultCardCover,
	media: defaultCardMedia,
	title: defaultCardTitle,
	description: defaultCardDescription,
	action: defaultCardAction,
	content: defaultCardContent,
	footer: defaultCardFooter
};

export type CardTheme = typeof cardTheme;
export type CardThemeProps = InferComponentTheme<CardTheme>;
export const setCardTheme = setComponentTheme<CardTheme>('card');
export const useCardTheme = useComponentTheme<CardTheme>('card', cardTheme);
