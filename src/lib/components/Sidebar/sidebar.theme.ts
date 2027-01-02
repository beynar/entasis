import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { motion, useComponentMotion } from '$lib/utils/motion/index.js';

// Active rows paint one of three recipes, chosen by the Sidebar's `activeVariant` and read off
// the row's own `data-active-variant` attribute (never a descendant selector): `soft` is the
// shared `selectedSoft` recipe in `src/lib/components/Theme/theme.recipes.ts`
// (`bg-selected-muted text-selected-muted-readable`), `solid` its `selectedSolid` counterpart
// (`bg-selected text-selected-contrast`), and `outline` a bordered surface card on the tinted well.
// The classes are spelled out with the `data-active:` prefix rather than imported, because a
// Tailwind variant prefix only applies to the first class of a string and so cannot be composed
// from a runtime constant.

// The three active recipes, stacked behind `data-active-variant` so only the row's own attribute
// decides which one paints. Shared by the menu rows and the submenu/tree rows.
/**
 * A row out of sight is not laid out while the panel is resized: with hundreds of rows, each step
 * of the drag would otherwise lay all of them out, several frames' work in WebKit. `auto` keeps the
 * height the row last had, so the list does not move. At rest nothing is contained, and the active
 * row never is: a theme may give it a shadow, which containment would clip.
 */
export const skipRowWhileResizing =
	'[contain-intrinsic-block-size:auto_2rem] group-data-[resizing=true]:[content-visibility:auto]';

const activeVariants = {
	// `--sidebar-active-fill`, `-ink` and `-shadow` let a theme paint the soft active row apart from
	// the selection role (an opaque nav pill); unset, they fall back to the same soft recipe.
	soft: 'data-[active-variant=soft]:data-active:bg-selected-muted data-[active-variant=soft]:data-active:text-selected-muted-readable data-[active-variant=soft]:data-active:bg-[color:var(--sidebar-active-fill,color-mix(in_oklab,var(--color-selected,var(--color))_calc(var(--state-selected-opacity)*100%),transparent))] data-[active-variant=soft]:data-active:text-[color:var(--sidebar-active-ink,var(--color-selected-muted-readable,var(--color-muted-readable)))] data-[active-variant=soft]:data-active:shadow-[var(--sidebar-active-shadow,0_0_#0000)]',
	solid:
		'data-[active-variant=solid]:data-active:bg-selected data-[active-variant=solid]:data-active:text-selected-contrast',
	outline:
		'data-[active-variant=outline]:data-active:bg-surface data-[active-variant=outline]:data-active:border data-[active-variant=outline]:data-active:border-neutral-muted data-[active-variant=outline]:data-active:text-neutral'
};

// The `--sidebar-*` properties are INTERNAL: one `size` step publishes the icon, media and
// compact-media dimensions the rows read back, so every part scales together. A consumer
// changes `size`, never one of these properties.
// Icon and leading-media sizes. `size` sets them by default; `iconSize`, declared after it on the
// panel parts, publishes the same variables and wins when a consumer sets it on its own.
const sidebarSizeVariables = {
	// The same tokens the rest of the kit sizes icons and media by, so a `spacing` retune still
	// reaches the sidebar; `iconSize` simply republishes them one step up or down.
	small:
		'[--sidebar-icon-size:var(--icon-size-sm)] [--sidebar-media-size:calc(var(--spacing)*7)] [--sidebar-compact-media-size:calc(var(--spacing)*4)]',
	normal:
		'[--sidebar-icon-size:var(--icon-size-md)] [--sidebar-media-size:calc(var(--spacing)*8)] [--sidebar-compact-media-size:calc(var(--spacing)*5)]',
	large:
		'[--sidebar-icon-size:var(--icon-size-lg)] [--sidebar-media-size:calc(var(--spacing)*9)] [--sidebar-compact-media-size:calc(var(--spacing)*6)]'
};

const sidebarDensityVariables = {
	// The same spacing tokens the group's `p-sm/md/lg` resolve to, so anything positioned from
	// these variables (the group action) stays on the label's midline at every `--spacing`.
	compact: '[--sidebar-group-padding:var(--space-sm)] [--sidebar-section-padding:var(--space-sm)]',
	normal: '[--sidebar-group-padding:var(--space-md)] [--sidebar-section-padding:var(--space-md)]',
	comfortable:
		'[--sidebar-group-padding:var(--space-lg)] [--sidebar-section-padding:var(--space-lg)]'
};

const defaultRoot = cva({
	base: 'group/sidebar-wrapper flex w-full bg-[color:var(--sidebar-fill,var(--color-surface-canvas))] text-neutral',
	variants: {
		variant: {
			admin: '',
			floating: '',
			inset: '',
			split: '',
			framed: ''
		}
	},
	defaultVariants: {
		variant: 'admin'
	}
});

const defaultPanel = cva({
	base: 'flex h-full flex-col text-neutral group-data-[collapsible=icon]:overflow-hidden',
	variants: {
		variant: {
			admin:
				'border-neutral-muted bg-[color:var(--sidebar-fill,var(--color-surface-canvas))] [--sidebar-icon-button-width:calc(var(--sidebar-width-icon)-0.5rem)] data-[side=left]:border-e data-[side=right]:border-s',
			floating:
				'rounded-lg bg-surface raised-1 [--sidebar-icon-button-width:var(--sidebar-width-icon)]',
			inset:
				'border-0 bg-[color:var(--sidebar-fill,var(--color-surface-canvas))] shadow-none [--sidebar-icon-button-width:calc(var(--sidebar-width-icon)-0.5rem)]',
			split:
				'rounded-lg bg-surface raised-1 [--sidebar-icon-button-width:var(--sidebar-width-icon)]',
			// Admin geometry inside a raised card: the well is an inset of the card, not the canvas.
			framed:
				'border-neutral-muted bg-surface-recessed [--sidebar-icon-button-width:calc(var(--sidebar-width-icon)-0.5rem)] data-[side=left]:border-e data-[side=right]:border-s'
		},
		placement: {
			panel: 'w-[var(--sidebar-width)]',
			static: 'w-[var(--sidebar-width)]',
			positioned: 'w-full'
		},
		size: sidebarSizeVariables,
		iconSize: sidebarSizeVariables,
		density: sidebarDensityVariables
	},
	compoundVariants: [
		{ variant: ['floating', 'split'], placement: 'static', class: 'm-md' },
		{
			variant: 'inset',
			placement: 'static',
			class: 'my-md h-[calc(100%-var(--space-md)*2)]'
		}
	],
	defaultVariants: {
		variant: 'admin',
		placement: 'positioned',
		size: 'normal',
		density: 'normal'
	}
});

const defaultStackSection = cva({
	base: 'flex flex-col group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:px-[var(--sidebar-group-padding)] group-data-[collapsible=icon]:py-[calc((var(--sidebar-width-icon)-var(--sidebar-icon-button-width))/2)] group-data-[collapsible=icon]:[&>[data-slot=sidebar-menu-button]]:h-[var(--sidebar-icon-button-width)] group-data-[collapsible=icon]:[&>[data-slot=sidebar-menu-button-row]>[data-slot=sidebar-menu-button]]:h-[var(--sidebar-icon-button-width)]',
	variants: {
		density: {
			compact: 'gap-xs p-sm',
			normal: 'gap-md p-md',
			comfortable: 'gap-lg p-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

// The header section is the stack section, which a theme can turn into the start of a top bar
// (`components.sidebar.headerFill`, `headerInk`, `headerHeight`); unset, it is the stack section.
const defaultHeaderSection = cva({
	base: 'flex flex-col group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:px-[var(--sidebar-group-padding)] group-data-[collapsible=icon]:py-[calc((var(--sidebar-width-icon)-var(--sidebar-icon-button-width))/2)] group-data-[collapsible=icon]:[&>[data-slot=sidebar-menu-button]]:h-[var(--sidebar-icon-button-width)] group-data-[collapsible=icon]:[&>[data-slot=sidebar-menu-button-row]>[data-slot=sidebar-menu-button]]:h-[var(--sidebar-icon-button-width)] justify-center bg-[color:var(--sidebar-header-fill,transparent)] text-[color:var(--sidebar-header-ink,currentColor)] min-h-[var(--sidebar-header-height,0px)]',
	variants: {
		density: {
			compact: 'gap-xs p-sm',
			normal: 'gap-md p-md',
			comfortable: 'gap-lg p-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultNav = cva({
	base: 'scrollbar scrollbar-none flex min-h-0 flex-1 flex-col overflow-auto group-data-[collapsible=icon]:overflow-hidden',
	variants: {
		density: {
			compact: 'gap-xs',
			normal: 'gap-md',
			comfortable: 'gap-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

// With `views`, the panel and the menu inside it are one-cell grids whose layers are the views
// they show: one at rest, two while they slide past each other. The cell clips the slide.
const defaultViewStage = cva({
	base: 'grid min-h-0 flex-1 grid-cols-1 grid-rows-1 overflow-x-clip'
});

// `translate` / `opacity` carry the swipe: they follow the finger with no transition while
// dragging, then ease to rest. The view-change motion animates `transform`, so the two never fight.
const defaultViewLayer = cva({
	base: 'col-start-1 row-start-1 min-w-0 transition-[translate,opacity] ease-enter data-[dragging=true]:transition-none',
	variants: {
		// A body layer is its own scroll container, and `touch-action` only counts up to the nearest
		// one: set on the layer, it leaves vertical scrolling to the browser and horizontal moves to
		// the back swipe.
		swipe: {
			true: 'touch-pan-y',
			false: null
		}
	},
	defaultVariants: {
		swipe: false
	}
});

const defaultGroup = cva({
	base: 'relative flex w-full min-w-0 flex-col',
	variants: {
		density: {
			compact: 'p-sm',
			normal: 'p-md',
			comfortable: 'p-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

// The label text is its own span and truncates on one line; with pinned actions
// (`--sidebar-group-actions-width`, published by the group) it stops before them. A static label
// pads its end; a collapsible one keeps its chevron at the end and spaces the text off the actions.
// A hover peek keeps the title row in place. Titles and menu labels fade in halfway through
// the slide, once the panel has room for them, and fade out as soon as it starts to close.
const defaultGroupLabel = cva({
	base: 'text-[color:var(--sidebar-label-ink,color-mix(in_oklab,var(--color-neutral)_70%,transparent))] flex shrink-0 items-center rounded-sm text-start text-[length:var(--sidebar-label-size,inherit)] font-[number:var(--sidebar-label-weight,var(--font-weight-medium))] outline-none [&>span]:min-w-0 [&>span]:flex-1 [&>span]:truncate transition-[height,margin,padding,opacity] duration-normal ease-linear group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]/hover-expand:!mt-0 disabled:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-[var(--sidebar-icon-size)] group-data-[display-state=collapsed]/hover-expand:duration-fast group-data-[display-state=collapsed]/hover-expand:ease-enter group-data-[peek=true]:delay-[calc(var(--duration-moderate)/3)]',
	variants: {
		interactive: {
			true: 'state-layer hover:text-neutral focus-visible:ring-2 focus-visible:ring-focus/50',
			false: null
		},
		size: {
			small: 'h-control-sm text-xs group-data-[collapsible=icon]:-mt-layout-md',
			normal: 'h-control-md text-sm group-data-[collapsible=icon]:-mt-layout-lg',
			large: 'h-control-lg text-sm group-data-[collapsible=icon]:-mt-layout-lg'
		},
		density: {
			compact: 'px-md',
			normal: 'px-lg',
			comfortable: 'px-lg'
		},
		hasActions: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [
		{
			interactive: false,
			hasActions: true,
			class: 'pe-[calc(var(--sidebar-group-actions-width)+var(--space-md))]'
		},
		{
			interactive: true,
			hasActions: true,
			class: '[&>span]:me-[calc(var(--sidebar-group-actions-width)+var(--space-md))]'
		}
	],
	defaultVariants: {
		interactive: false,
		size: 'normal',
		density: 'normal',
		hasActions: false
	}
});

// The wrapper is placement only: a row of action slots pinned to the label's midline. Each
// trigger carries its own box (`actionSlot`), so a group can pin several affordances at once.
const defaultGroupAction = cva({
	base: 'absolute flex items-center gap-micro group-data-[collapsible=icon]:hidden',
	variants: {
		size: {
			// Centred on the label row's own height token, then pulled up by half its box, so the
			// action stays on the label's midline whatever the spacing or control scale is.
			small: 'top-[calc(var(--sidebar-group-padding)+var(--control-height-sm)/2)] -translate-y-1/2',
			normal:
				'top-[calc(var(--sidebar-group-padding)+var(--control-height-md)/2)] -translate-y-1/2',
			large: 'top-[calc(var(--sidebar-group-padding)+var(--control-height-lg)/2)] -translate-y-1/2'
		},
		// Just inside the label's end. Beside a collapsible label's chevron: the group padding,
		// the label padding, the chevron and a gap, so the two never touch at any icon size.
		density: {
			compact: 'end-2.5',
			normal: 'end-3',
			comfortable: 'end-4'
		},
		hasToggle: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [
		{
			density: 'compact',
			hasToggle: true,
			class:
				'end-[calc(var(--sidebar-group-padding)+var(--space-md)+var(--sidebar-icon-size)+var(--space-xs))]'
		},
		{
			density: ['normal', 'comfortable'],
			hasToggle: true,
			class:
				'end-[calc(var(--sidebar-group-padding)+var(--space-lg)+var(--sidebar-icon-size)+var(--space-xs))]'
		}
	],
	defaultVariants: {
		size: 'normal',
		density: 'normal',
		hasToggle: false
	}
});

const defaultMenu = cva({
	base: 'flex w-full min-w-0 flex-col',
	variants: {
		density: {
			compact: 'gap-0',
			normal: 'gap-micro',
			comfortable: 'gap-xs'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

// Room at a row's end for its pinned action (`menuAction` / `subAction`), so the label and any
// in-flow trailing part (badge, chevron) stop before the action's box. `action` reserves it
// always. `actionBelowMd` is for a row whose last trailing part is its badge: from `md` up the
// badge holds the end column and the action takes its place while it shows, so the room is only
// needed below `md`, where the action is always visible and the badge sits before it.
// `suffix` and `suffixAction` hold a row's `suffix` (see `suffix`), which sits beside the row
// rather than inside it: the row reserves the suffix's measured width (`--sidebar-suffix-width`,
// its maximum width until measured), plus the row's own end padding or the action's box.
// On a two-line row the suffix sits on the description's line, which reserves its width itself
// (`menuDescriptionRow`), so the label's line runs to the row's end: `suffixLine` reserves
// nothing and `suffixLineAction` only the action's box.
const rowEndReserveKeys = {
	none: '',
	action: '',
	actionBelowMd: '',
	suffix: '',
	suffixAction: '',
	suffixLine: '',
	suffixLineAction: ''
};
type RowEndReserve = Exclude<keyof typeof rowEndReserveKeys, 'none'>;
const rowEndReserve: {
	endReserve: RowEndReserve | RowEndReserve[];
	size?: 'large' | ('small' | 'normal')[];
	density?: 'compact' | ('normal' | 'comfortable')[];
	class: string;
}[] = [
	{ endReserve: ['action', 'suffixLineAction'], size: ['small', 'normal'], class: 'pe-layout-lg' },
	{
		endReserve: ['action', 'suffixLineAction'],
		size: 'large',
		class: 'pe-[calc(var(--spacing)*10)]'
	},
	{ endReserve: 'actionBelowMd', size: ['small', 'normal'], class: 'max-md:pe-layout-lg' },
	{ endReserve: 'actionBelowMd', size: 'large', class: 'max-md:pe-[calc(var(--spacing)*10)]' },
	{
		endReserve: 'suffix',
		density: 'compact',
		class: 'pe-[calc(var(--sidebar-suffix-width,40%)+var(--space-sm)*2)]'
	},
	{
		endReserve: 'suffix',
		density: ['normal', 'comfortable'],
		class: 'pe-[calc(var(--sidebar-suffix-width,40%)+var(--space-md)+var(--space-sm))]'
	},
	{
		endReserve: 'suffixAction',
		size: ['small', 'normal'],
		class: 'pe-[calc(var(--sidebar-suffix-width,40%)+var(--layout-space-lg)+var(--space-sm))]'
	},
	{
		endReserve: 'suffixAction',
		size: 'large',
		class: 'pe-[calc(var(--sidebar-suffix-width,40%)+var(--spacing)*10+var(--space-sm))]'
	}
];

// In a hover peek the panel itself is widening. Keep both row widths relative to it:
// interpolating from a fixed icon width to 100% makes the active background fall behind
// the moving edge, then catch up just as the panel stops.
const defaultMenuButton = cva({
	base: 'state-layer peer/menu-button group/menu-button flex w-full items-center overflow-hidden rounded-[var(--sidebar-item-radius,var(--radius-sm))] text-[color:var(--sidebar-item-ink,inherit)] text-start outline-none transition-[background,color,width,height,padding,margin,border-radius] duration-normal ease-linear hover:text-neutral focus-visible:ring-2 focus-visible:ring-focus/50 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-active:font-medium group-data-[collapsible=icon]:[--sidebar-icon-margin:calc((var(--sidebar-width-icon)-var(--sidebar-icon-button-width))/2-var(--sidebar-group-padding))] group-data-[collapsible=icon]:mx-[var(--sidebar-icon-margin)] group-data-[collapsible=icon]:w-[var(--sidebar-icon-button-width)] group-data-[collapsible=icon]/hover-expand:!w-[calc(100%-var(--sidebar-icon-margin)*2)] group-data-[collapsible=icon]/hover-expand:ease-standard group-data-[peek=true]:duration-moderate group-data-[peek=true]:ease-enter group-data-[variant=floating]:group-data-[collapsible=icon]:rounded-none group-data-[variant=split]:group-data-[collapsible=icon]:rounded-none group-data-[collapsible=icon]:![padding-inline:calc((var(--sidebar-icon-button-width)-var(--sidebar-icon-size))/2)] group-data-[collapsible=icon]:ring-inset [&_svg]:shrink-0 [&_svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		activeVariant: activeVariants,
		variant: {
			default: '',
			outline: 'border border-neutral-muted bg-surface'
		},
		size: {
			small: 'text-xs leading-4',
			normal: 'text-sm leading-5',
			large: 'text-base leading-6'
		},
		density: {
			compact: 'gap-sm px-sm',
			normal: 'gap-md px-md',
			comfortable: 'gap-md px-md'
		},
		// itemSize is the row's own scale (a menu entry's `size`); `size` is the Sidebar's.
		itemSize: {
			small: 'text-xs',
			normal: '',
			large: ''
		},
		// What leads the row. Collapsed to icons, a `media` row centres its media box rather than
		// the icon glyph in the icon button.
		lead: {
			icon: '',
			media:
				'group-data-[collapsible=icon]:![padding-inline:calc((var(--sidebar-icon-button-width)-var(--sidebar-media-size))/2)]'
		},
		endReserve: rowEndReserveKeys
	},
	compoundVariants: [
		...rowEndReserve,
		// The suffix covers the row's end, so hovering it keeps the row's hover tint.
		{
			endReserve: ['suffix', 'suffixAction', 'suffixLine', 'suffixLineAction'],
			class:
				'group-has-[[data-sidebar=menu-suffix]:hover]/menu-row:before:opacity-[var(--state-hover-opacity)]'
		},
		{ size: 'small', itemSize: 'small', class: 'h-control-sm' },
		{ size: 'small', itemSize: 'normal', class: 'h-control-md' },
		{ size: 'small', itemSize: 'large', class: 'h-row-lg' },
		{ size: 'normal', itemSize: 'small', class: 'h-control-md' },
		{
			size: 'normal',
			itemSize: 'normal',
			class: 'h-[var(--sidebar-item-height,var(--control-height-lg))]'
		},
		{ size: 'normal', itemSize: 'large', class: 'h-14' },
		{ size: 'large', itemSize: 'small', class: 'h-control-lg' },
		{ size: 'large', itemSize: 'normal', class: 'h-row-md' },
		{ size: 'large', itemSize: 'large', class: 'h-16' }
	],
	defaultVariants: {
		activeVariant: 'soft',
		variant: 'default',
		size: 'normal',
		density: 'normal',
		itemSize: 'normal',
		lead: 'icon',
		endReserve: 'none'
	}
});

const defaultMenuLabel = cva({
	base: 'min-w-0 flex-1 truncate whitespace-nowrap opacity-100 transition-[opacity,transform] duration-normal ease-standard group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:translate-x-1 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]/hover-expand:!translate-x-0 group-data-[display-state=collapsed]/hover-expand:duration-fast group-data-[display-state=collapsed]/hover-expand:ease-enter group-data-[peek=true]:delay-[calc(var(--duration-moderate)/3)]'
});

// The row's own ink at 70%, so a subtitle stays legible wherever the row's ink changes (a
// themed dark sidebar header).
const defaultMenuSecondary = cva({
	base: 'min-w-0 flex-1 truncate font-normal text-[color:color-mix(in_oklab,currentColor_70%,transparent)]',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-xs',
			large: 'text-sm'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// A row with a `description` or a `meta` stacks its text: the label's line (the label, then the
// meta at its end) over the description. The column fades with the labels in icon mode.
const defaultMenuText = cva({
	base: 'grid min-w-0 flex-1 text-start opacity-100 transition-[opacity,transform] duration-normal ease-standard group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:translate-x-1 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]/hover-expand:!translate-x-0 group-data-[display-state=collapsed]/hover-expand:duration-fast group-data-[display-state=collapsed]/hover-expand:ease-enter group-data-[peek=true]:delay-[calc(var(--duration-moderate)/3)]'
});

const defaultMenuTitleRow = cva({
	base: 'flex min-w-0 items-baseline gap-sm whitespace-nowrap'
});

const defaultMenuTitle = cva({
	base: 'min-w-0 flex-1 truncate'
});

// The description's line: the description, then the row's badge. With a `suffix`, the suffix
// sits on this line, so the line reserves its measured width and the label's line does not.
const defaultMenuDescriptionRow = cva({
	base: 'flex min-w-0 items-center gap-sm',
	variants: {
		suffix: {
			false: '',
			true: 'pe-[calc(var(--sidebar-suffix-width,40%)+var(--space-sm))]'
		}
	},
	defaultVariants: {
		suffix: false
	}
});

// A row's `meta`: a short text (a time, « Hier ») at the end of the label's line.
const defaultMenuMeta = cva({
	base: 'text-neutral/70 shrink-0 font-normal tabular-nums group-data-[collapsible=icon]:hidden',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-xs',
			large: 'text-sm'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// A row's `media` (a face, an avatar): a box at the media size, which an `svg` or `img` placed
// directly inside fills, over the row's icon sizing.
const defaultMenuMedia = cva({
	base: 'flex size-[var(--sidebar-media-size)] shrink-0 items-center justify-center [&>img]:size-full [&>img]:object-cover [&>svg]:!size-full'
});

const defaultMenuTrailing = cva({
	base: 'ms-auto shrink-0 opacity-100 transition-[opacity,transform] duration-normal ease-standard group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:translate-x-1 group-data-[collapsible=icon]:opacity-0 [&>svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// Only the start side is indented: a submenu row runs to its parent row's end edge, so badges
// and actions of every level share one end column. The guide line sits on the start edge.
const defaultSubMenu = cva({
	base: 'border-neutral-muted flex min-w-0 flex-col border-s',
	variants: {
		density: {
			compact: 'ms-md gap-micro py-micro ps-md',
			normal: 'ms-lg gap-xs py-micro ps-md',
			comfortable: 'ms-xl gap-sm py-xs ps-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultTreeSubMenu = cva({
	base: 'border-neutral-muted flex min-w-0 flex-col border-s',
	variants: {
		density: {
			compact: 'ms-sm gap-micro py-micro ps-sm',
			normal: 'ms-md gap-xs py-micro ps-md',
			comfortable: 'ms-md gap-sm py-xs ps-md'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultSubButton = cva({
	base: 'state-layer text-neutral/70 hover:text-neutral flex w-full min-w-0 items-center overflow-hidden rounded-sm outline-none transition-[background,color,height,padding] duration-normal ease-linear focus-visible:ring-2 focus-visible:ring-focus/50 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>[data-slot=sidebar-menu-sub-label]]:min-w-0 [&>[data-slot=sidebar-menu-sub-label]]:truncate [&>svg]:shrink-0 [&>svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		activeVariant: activeVariants,
		size: {
			small: 'h-6 text-xs leading-4',
			normal: 'h-control-sm text-sm leading-5',
			large: 'h-control-md text-base leading-6'
		},
		// The start padding indents the sub row's content; the end padding matches a top-level
		// row's (`menuButton`), so badges and chevrons of every level end on one column.
		density: {
			compact: 'gap-sm ps-md pe-sm',
			normal: 'gap-md ps-lg pe-md',
			comfortable: 'gap-md ps-lg pe-md'
		},
		itemSize: {
			small: 'text-xs',
			normal: '',
			large: ''
		},
		// Room at the row's end for a pinned action, as on a top-level row. `none` adds nothing: a
		// plain row keeps its exact classes.
		endReserve: rowEndReserveKeys,
		// A row with a `description` or a `media` takes the two-line height.
		tall: {
			false: '',
			true: ''
		}
	},
	compoundVariants: [
		...rowEndReserve,
		{ tall: true, size: 'small', class: 'h-row-md' },
		{ tall: true, size: 'normal', class: 'h-row-lg' },
		{ tall: true, size: 'large', class: 'h-14' },
		{
			endReserve: ['suffix', 'suffixAction', 'suffixLine', 'suffixLineAction'],
			class:
				'group-has-[[data-sidebar=menu-sub-suffix]:hover]/menu-sub-item:before:opacity-[var(--state-hover-opacity)]'
		}
	],
	defaultVariants: {
		activeVariant: 'soft',
		size: 'normal',
		density: 'normal',
		itemSize: 'normal',
		endReserve: 'none',
		tall: false
	}
});

// A row's pinned action is a real small icon button: one box per Sidebar `size`, shared by menu
// and submenu rows so every level's action sits in the same end column. The box leaves the
// row's own height around it (32/36/40 rows, 24/28/32 submenu rows) and holds the dots at the
// sidebar icon size. `end-*` keeps it on the row's end edge in either direction.
const rowActionSize = {
	small: 'size-5',
	normal: 'size-6',
	large: 'size-7'
};

const rowTrailingEnd = {
	compact: 'end-0.5',
	normal: 'end-1',
	comfortable: 'end-1.5'
};

const defaultMenuAction = cva({
	base: 'state-layer text-neutral hover:text-neutral peer-hover/menu-button:text-neutral absolute top-1/2 flex aspect-square -translate-y-1/2 items-center justify-center rounded-sm p-0 opacity-100 outline-none transition group-data-[collapsible=icon]:hidden focus-visible:ring-2 focus-visible:ring-focus/50 md:opacity-0 group-focus-within/menu-row:opacity-100 group-hover/menu-row:opacity-100 has-[[aria-expanded=true]]:opacity-100 [&>svg]:shrink-0 [&>svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		size: rowActionSize,
		density: rowTrailingEnd
	},
	defaultVariants: {
		size: 'normal',
		density: 'normal'
	}
});

// A submenu row's pinned action: the `menuAction` recipe keyed to the sub row's own
// `group/menu-sub-item`, at the same box so it lines up with its parent's action. Hidden until the
// row is hovered or focused from `md` up, kept while its menu is open, always shown below `md`.
const defaultSubAction = cva({
	base: 'state-layer text-neutral hover:text-neutral absolute top-1/2 flex aspect-square -translate-y-1/2 items-center justify-center rounded-sm p-0 opacity-100 outline-none transition group-data-[collapsible=icon]:hidden focus-visible:ring-2 focus-visible:ring-focus/50 md:opacity-0 group-focus-within/menu-sub-item:opacity-100 group-hover/menu-sub-item:opacity-100 has-[[aria-expanded=true]]:opacity-100 [&>svg]:shrink-0 [&>svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		size: rowActionSize,
		density: rowTrailingEnd
	},
	defaultVariants: {
		size: 'normal',
		density: 'normal'
	}
});

// A row's `suffix`: consumer content (a count, a Chip, a status dot, its own menu trigger) beside
// the row's link or button rather than inside it, so it may hold controls. It sits at the row's
// end, before the pinned action's box when the row has one, and stays visible while the action
// shows. Its width is bounded, so a wide suffix clips instead of pushing the label out; the row
// reserves its measured width (`endReserve`), so the label truncates before it. Hidden with the
// labels in icon-collapsed mode.
const defaultSuffix = cva({
	base: 'text-neutral/70 absolute top-1/2 flex max-w-[40%] min-w-0 -translate-y-1/2 items-center justify-end gap-xs overflow-x-clip [overflow-clip-margin:var(--space-xs)] [&>*]:min-w-0 group-data-[collapsible=icon]:hidden',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm',
			large: 'text-sm'
		},
		density: {
			compact: '',
			normal: '',
			comfortable: ''
		},
		// Whether the row also pins an `action`: the suffix then ends before the action's box.
		action: {
			none: '',
			action: ''
		},
		// Which line the suffix is centred on. A row with a description centres it on the
		// description's line, half the label's line height below the row's middle.
		line: {
			one: '',
			two: ''
		}
	},
	compoundVariants: [
		{ line: 'two', size: 'small', class: 'top-[calc(50%+0.5rem)]' },
		{ line: 'two', size: 'normal', class: 'top-[calc(50%+0.625rem)]' },
		{ line: 'two', size: 'large', class: 'top-[calc(50%+0.75rem)]' },
		{ action: 'none', density: 'compact', class: 'end-[var(--space-sm)]' },
		{ action: 'none', density: ['normal', 'comfortable'], class: 'end-[var(--space-md)]' },
		{ action: 'action', size: ['small', 'normal'], class: 'end-[var(--layout-space-lg)]' },
		{ action: 'action', size: 'large', class: 'end-[calc(var(--spacing)*10)]' }
	],
	defaultVariants: {
		size: 'normal',
		density: 'normal',
		action: 'none',
		line: 'one'
	}
});

// One icon-only ghost button box. `size` follows the descriptor, defaulting to the Sidebar size,
// so a group's `+` lands at row scale instead of at the group label's scale.
const defaultActionSlot = cva({
	base: 'state-layer text-neutral hover:text-neutral flex aspect-square shrink-0 items-center justify-center rounded-sm p-0 outline-none transition focus-visible:ring-2 focus-visible:ring-focus/50 [&>svg]:shrink-0 [&>svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		size: {
			small: 'h-control-sm',
			normal: 'h-control-md',
			large: 'h-control-lg'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// The leading icon of a menu entry when it carries a role tint or a tile. The tint is the row's
// own `data-color`, so the colour comes from the role scale rather than from ad-hoc markup.
const defaultMenuIcon = cva({
	base: 'flex shrink-0 items-center justify-center',
	variants: {
		variant: {
			bare: 'text-color',
			tile: 'bg-color-muted text-color-muted-readable rounded-sm'
		},
		size: {
			small: '',
			normal: '',
			large: ''
		},
		// Where the icon sits. A top-level row sizes every nested glyph itself; a submenu row only
		// sizes its direct glyph, so a bare wrapped icon there carries the row's icon size.
		placement: {
			row: '',
			sub: ''
		}
	},
	compoundVariants: [
		{ variant: 'bare', placement: 'sub', class: '[&_svg]:size-[var(--sidebar-icon-size)]' },
		{ variant: 'tile', size: 'small', class: 'size-icon-lg [&_svg]:size-icon-xs' },
		{ variant: 'tile', size: 'normal', class: 'size-icon-xl [&_svg]:size-icon-sm' },
		{ variant: 'tile', size: 'large', class: 'size-icon-xl [&_svg]:size-icon-md' }
	],
	defaultVariants: {
		variant: 'bare',
		size: 'normal',
		placement: 'row'
	}
});

// A large menu row that carries its own trailing action: the row and the action are siblings, so
// each stays separately clickable instead of nesting a button inside a button.
const defaultButtonRow = cva({
	base: 'flex w-full min-w-0 items-center gap-micro'
});

const defaultActionTrigger = cva({
	base: 'flex size-full items-center justify-center rounded-sm bg-transparent outline-none [&>svg]:shrink-0 [&>svg]:size-[var(--sidebar-icon-size)]',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

// A badge is the row's last in-flow trailing part before any chevron, so the label truncates
// before it whatever its width. It shares the row's end column with the row's pinned action and
// the two never overlap: from `md` up the action only shows while the row is hovered, focused or
// has its menu open, and the badge steps aside for exactly that time (its box is at least the
// action's, so the action covers only its place). Below `md` the action is always shown and the
// row reserves its box (`endReserve`), so the badge sits just before it.
const defaultBadge = cva({
	base: 'text-neutral/70 [:hover>&]:text-current [[data-active]>&]:text-current pointer-events-none ms-auto flex shrink-0 items-center justify-center rounded-sm px-xs font-medium tabular-nums transition-opacity select-none group-data-[collapsible=icon]:hidden',
	variants: {
		size: {
			small: 'h-4 min-w-5 text-xs',
			normal: 'h-5 min-w-6 text-sm',
			large: 'h-6 min-w-7 text-sm'
		},
		// Which row's action the badge makes way for; `none` when the row pins no action.
		// The open menu is read with a hand-written `:has()`: Tailwind's `group-has-*` puts the pair in
		// an `:is()`, and Safari then walks the whole page each time a node comes or goes anywhere.
		action: {
			none: '',
			row: 'md:group-focus-within/menu-row:opacity-0 md:group-hover/menu-row:opacity-0 md:[:where([data-sidebar=menu-item]):has([data-sidebar=menu-action]_[aria-expanded=true])_&]:opacity-0',
			sub: 'md:group-focus-within/menu-sub-item:opacity-0 md:group-hover/menu-sub-item:opacity-0 md:[:where([data-sidebar=menu-sub-item]):has([data-sidebar=menu-sub-action]_[aria-expanded=true])_&]:opacity-0'
		}
	},
	defaultVariants: {
		size: 'normal',
		action: 'none'
	}
});

const defaultSearchContainer = cva({
	base: 'relative w-full opacity-100 transition-[height,margin,opacity] duration-normal ease-linear',
	variants: {
		size: {
			small: 'h-control-md',
			normal: 'h-control-lg',
			large: 'h-row-md'
		},
		collapsed: {
			true: 'pointer-events-none h-0 !m-0 overflow-hidden opacity-0',
			false: 'overflow-visible'
		}
	},
	defaultVariants: {
		size: 'normal',
		collapsed: false
	}
});

const defaultSearch = cva({
	base: 'border-[color:var(--field-border,var(--color-neutral-muted))] bg-[color:var(--field-fill,var(--color-surface-raised))] text-neutral placeholder:text-neutral/70 w-full rounded-sm border shadow-none outline-none transition-[color,background-color,border-color,box-shadow] focus:ring-2 focus:ring-focus/50',
	variants: {
		// The left padding clears the absolutely positioned magnifier (its `left` offset plus its
		// box plus a gap) so the placeholder never starts on top of the icon.
		size: {
			small: 'h-control-md ps-layout-md text-xs',
			normal: 'h-control-lg ps-layout-lg text-sm',
			large: 'h-row-md ps-layout-xl text-base'
		},
		density: {
			compact: 'pe-layout-md',
			normal: 'pe-layout-lg',
			comfortable: 'pe-layout-lg'
		}
	},
	defaultVariants: {
		size: 'normal',
		density: 'normal'
	}
});

const defaultSearchIcon = cva({
	base: 'pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center justify-center text-neutral/45 select-none [&_svg]:size-full',
	variants: {
		size: {
			small: 'size-3.5',
			normal: 'size-4',
			large: 'size-5'
		},
		density: {
			compact: 'start-1.5',
			normal: 'start-2',
			comfortable: 'start-2.5'
		}
	},
	defaultVariants: {
		size: 'normal',
		density: 'normal'
	}
});

const defaultSeparator = cva({
	base: 'bg-neutral-muted h-px w-auto shrink-0',
	variants: {
		density: {
			compact: 'mx-sm',
			normal: 'mx-md',
			comfortable: 'mx-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultRail = cva({
	base: 'absolute z-20 hidden w-4 outline-none transition-[transform,translate] duration-normal ease-linear group-data-[peek=true]:duration-moderate group-data-[peek=true]:ease-standard after:absolute after:left-1/2 after:-translate-x-1/2 after:transition-[height,width,background-color,opacity] after:duration-normal focus-visible:after:opacity-100 sm:flex',
	variants: {
		variant: {
			admin: 'inset-y-0',
			floating: 'inset-y-[var(--space-md)]',
			inset: 'inset-y-[var(--space-md)]',
			split: 'inset-y-[var(--space-md)]',
			framed: 'inset-y-0'
		},
		// A peek widens the panel without widening the reserved column, so the rail has to travel
		// the difference to stay on the panel's inner edge instead of being buried under it.
		side: {
			left: 'end-0 cursor-w-resize rtl:cursor-e-resize group-data-[peek=true]:z-40 group-data-[peek=true]:translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_+_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_+_50%)]',
			right:
				'start-0 cursor-e-resize rtl:cursor-w-resize group-data-[peek=true]:z-40 group-data-[peek=true]:translate-x-[calc(var(--sidebar-width-icon)_-_var(--sidebar-width)_-_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width-icon)_-_var(--sidebar-width)_-_50%)]'
		},
		appearance: {
			line: 'after:inset-y-0 after:w-px after:bg-transparent hover:after:bg-neutral-muted',
			thumb:
				'cursor-pointer after:top-1/2 after:h-8 after:w-1 after:-translate-y-1/2 after:rounded-full after:bg-neutral/15 after:opacity-0 group-hover:after:opacity-100 hover:after:h-10 hover:after:bg-neutral/35'
		}
	},
	compoundVariants: [
		{
			variant: ['admin', 'framed', 'inset'],
			side: 'left',
			class: 'translate-x-1/2 rtl:-translate-x-1/2'
		},
		{
			variant: ['admin', 'framed', 'inset'],
			side: 'right',
			class: '-translate-x-1/2 rtl:translate-x-1/2'
		},
		{
			variant: ['floating', 'split'],
			side: 'left',
			class: 'end-[var(--space-md)] translate-x-1/2 rtl:-translate-x-1/2'
		},
		{
			variant: ['floating', 'split'],
			side: 'right',
			class: 'start-[var(--space-md)] -translate-x-1/2 rtl:translate-x-1/2'
		},
		// Floating and split reserve two extra gutters (`--space-md` each side) while collapsed, so
		// their peek travel is that much shorter.
		{
			variant: ['floating', 'split'],
			side: 'left',
			class:
				'group-data-[peek=true]:translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_-_var(--space-md)*2_+_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_-_var(--space-md)*2_+_50%)]'
		},
		{
			variant: ['floating', 'split'],
			side: 'right',
			class:
				'group-data-[peek=true]:translate-x-[calc(var(--sidebar-width-icon)_+_var(--space-md)*2_-_var(--sidebar-width)_-_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width-icon)_+_var(--space-md)*2_-_var(--sidebar-width)_-_50%)]'
		}
	],
	defaultVariants: {
		variant: 'admin',
		side: 'left',
		appearance: 'line'
	}
});

const defaultResizeHandle = cva({
	base: 'absolute inset-y-0 z-30 hidden w-2 cursor-col-resize touch-none outline-none transition-opacity group-data-[display-state=collapsed]/hover-expand:transition-[opacity,translate] group-data-[collapsible=icon]/hover-expand:duration-normal group-data-[collapsible=icon]/hover-expand:ease-linear group-data-[peek=true]:duration-moderate group-data-[peek=true]:ease-standard md:block after:absolute after:left-1/2 after:-translate-x-1/2 after:transition-[height,width,background-color,opacity] after:duration-normal focus-visible:after:bg-neutral focus-visible:after:opacity-100 data-[dragging=true]:after:bg-neutral data-[dragging=true]:after:opacity-100',
	variants: {
		variant: {
			admin: '',
			floating: 'inset-y-[var(--space-md)]',
			inset: 'inset-y-[var(--space-md)]',
			split: 'inset-y-[var(--space-md)]',
			framed: ''
		},
		side: {
			left: 'end-0 group-data-[edge-revealed=true]:translate-x-[calc(var(--sidebar-width)_+_50%)] rtl:group-data-[edge-revealed=true]:-translate-x-[calc(var(--sidebar-width)_+_50%)] group-data-[peek=true]:z-40 group-data-[peek=true]:translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_+_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_+_50%)]',
			right:
				'start-0 group-data-[edge-revealed=true]:translate-x-[calc(0px_-_var(--sidebar-width)_-_50%)] rtl:group-data-[edge-revealed=true]:-translate-x-[calc(0px_-_var(--sidebar-width)_-_50%)] group-data-[peek=true]:z-40 group-data-[peek=true]:translate-x-[calc(var(--sidebar-width-icon)_-_var(--sidebar-width)_-_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width-icon)_-_var(--sidebar-width)_-_50%)]'
		},
		appearance: {
			line: 'after:inset-y-0 after:w-px after:bg-transparent hover:after:bg-neutral/45',
			thumb:
				'after:top-1/2 after:h-8 after:w-1 after:-translate-y-1/2 after:rounded-full after:bg-neutral/15 after:opacity-0 group-hover:after:opacity-100 hover:after:h-10 hover:after:bg-neutral/35'
		},
		dragging: {
			true: 'after:bg-neutral',
			false: ''
		},
		disabled: {
			true: 'pointer-events-none opacity-0',
			false: ''
		},
		combined: {
			true: 'w-6',
			false: 'w-2'
		}
	},
	compoundVariants: [
		{
			variant: ['admin', 'framed', 'inset'],
			side: 'left',
			class: 'translate-x-1/2 rtl:-translate-x-1/2'
		},
		{
			variant: ['admin', 'framed', 'inset'],
			side: 'right',
			class: '-translate-x-1/2 rtl:translate-x-1/2'
		},
		{
			variant: ['floating', 'split'],
			side: 'left',
			class: 'end-[var(--space-md)] translate-x-1/2 rtl:-translate-x-1/2'
		},
		{
			variant: ['floating', 'split'],
			side: 'right',
			class: 'start-[var(--space-md)] -translate-x-1/2 rtl:translate-x-1/2'
		},
		{
			variant: ['floating', 'split'],
			side: 'left',
			class:
				'group-data-[peek=true]:translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_-_var(--space-md)*2_+_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width)_-_var(--sidebar-width-icon)_-_var(--space-md)*2_+_50%)]'
		},
		{
			variant: ['floating', 'split'],
			side: 'right',
			class:
				'group-data-[peek=true]:translate-x-[calc(var(--sidebar-width-icon)_+_var(--space-md)*2_-_var(--sidebar-width)_-_50%)] rtl:group-data-[peek=true]:-translate-x-[calc(var(--sidebar-width-icon)_+_var(--space-md)*2_-_var(--sidebar-width)_-_50%)]'
		}
	],
	defaultVariants: {
		variant: 'admin',
		side: 'left',
		appearance: 'line',
		dragging: false,
		disabled: false,
		combined: false
	}
});

// `--page-shell-edge-inset` is INTERNAL: the main column publishes how far the page is inset from
// the shell edge so PageShell's own parts can match it. Variants drive it, consumers do not set it.
const defaultMain = cva({
	base: 'relative z-0 flex h-full min-h-0 min-w-0 flex-1 flex-col bg-transparent [--page-shell-edge-inset:0px] transition-[transform,translate,padding,border-radius] duration-normal ease-linear',
	variants: {
		variant: {
			admin: 'bg-surface',
			floating: 'bg-surface-canvas',
			inset: 'bg-[color:var(--sidebar-fill,var(--color-surface-canvas))] md:py-md',
			split: 'bg-surface-canvas md:py-md md:rounded-lg',
			framed: 'bg-surface'
		},
		side: {
			left: '',
			right: ''
		},
		displayState: {
			expanded: '',
			collapsed: '',
			hidden: ''
		},
		edgeRevealed: {
			true: '',
			false: ''
		},
		// Nothing of the sidebar is left beside the page: the panel is hidden and there is no
		// activity bar. Only then does an inset or split page drop its frame and fill the edge; with
		// an activity bar the rail stays on screen, so the page keeps its framed form.
		flush: {
			true: '',
			false: ''
		}
	},
	compoundVariants: [
		{
			variant: ['inset', 'split'],
			flush: false,
			class: 'md:[--page-shell-edge-inset:var(--space-md)]'
		},
		{
			variant: 'inset',
			side: 'left',
			class: 'md:rounded-s-[var(--panel-radius,var(--radius-lg))]'
		},
		{
			variant: 'inset',
			side: 'right',
			class: 'md:rounded-e-[var(--panel-radius,var(--radius-lg))]'
		},
		{
			variant: 'split',
			side: 'left',
			class: 'md:pe-md md:ps-0'
		},
		{
			variant: 'split',
			side: 'right',
			class: 'md:pe-0 md:ps-md'
		},
		{
			variant: ['inset', 'split'],
			flush: true,
			class: 'md:p-0 md:rounded-none'
		},
		// A hidden split panel no longer separates the page from the activity bar's card: the page
		// takes the gutter on that side itself, so the two cards stay apart.
		{
			variant: 'split',
			displayState: 'hidden',
			flush: false,
			side: 'left',
			class: 'md:ps-md'
		},
		{
			variant: 'split',
			displayState: 'hidden',
			flush: false,
			side: 'right',
			class: 'md:pe-md'
		}
	],
	defaultVariants: {
		variant: 'admin',
		side: 'left',
		displayState: 'expanded',
		edgeRevealed: false,
		flush: false
	}
});

const defaultEdgeTrigger = cva({
	base: 'absolute inset-y-0 z-50 hidden w-3 bg-transparent outline-none md:block after:absolute after:inset-y-0 after:w-px after:bg-transparent after:transition-[background-color] after:duration-normal after:ease-standard hover:after:bg-neutral/45 focus-visible:ring-2 focus-visible:ring-focus/50 data-[side=left]:start-0 data-[side=left]:cursor-e-resize rtl:data-[side=left]:cursor-w-resize data-[side=left]:after:start-0 data-[side=right]:end-0 data-[side=right]:cursor-w-resize rtl:data-[side=right]:cursor-e-resize data-[side=right]:after:end-0'
});

const defaultOverlay = cva({
	base: 'fixed inset-0 z-40 bg-black/40 md:hidden dark:bg-black/60'
});

const defaultMobilePanel = cva({
	base: 'flex h-full min-h-0 w-[var(--sidebar-width-mobile)] flex-col bg-surface-floating text-neutral md:hidden',
	variants: {
		side: {
			left: '',
			right: ''
		},
		size: sidebarSizeVariables,
		iconSize: sidebarSizeVariables,
		density: sidebarDensityVariables
	},
	defaultVariants: {
		side: 'left',
		size: 'normal',
		density: 'normal'
	}
});

const defaultMedia = cva({
	base: 'bg-neutral text-neutral-contrast flex aspect-square shrink-0 items-center justify-center rounded-sm',
	variants: {
		itemSize: {
			normal: 'text-xs size-[var(--sidebar-compact-media-size)]',
			large: `size-[var(--sidebar-media-size)] [&_svg]:size-[var(--sidebar-icon-size)]`
		},
		size: {
			small: '',
			normal: '',
			large: ''
		}
	},
	compoundVariants: [
		{ itemSize: 'normal', size: 'small', class: '[&_svg]:size-icon-xs' },
		{ itemSize: 'normal', size: 'normal', class: '[&_svg]:size-icon-xs' },
		{ itemSize: 'normal', size: 'large', class: '[&_svg]:size-icon-sm' }
	],
	defaultVariants: {
		itemSize: 'large',
		size: 'normal'
	}
});

const defaultAvatar = cva({
	base: 'bg-neutral-muted text-neutral-muted-readable flex shrink-0 items-center justify-center overflow-hidden rounded-sm font-medium size-[var(--sidebar-media-size)]',
	variants: {
		size: {
			small: 'text-xs',
			normal: 'text-sm',
			large: 'text-sm'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultActivityBar = cva({
	base: 'flex shrink-0 text-neutral',
	variants: {
		orientation: {
			vertical: 'h-full w-[var(--sidebar-width-activity)] flex-col',
			horizontal: 'w-full flex-row items-center border-b border-neutral-muted bg-surface-canvas'
		},
		// Beside the panel the rail wears that variant's panel surface (see the compounds); in the
		// mobile drawer it is the admin column whatever the variant.
		variant: {
			admin: '',
			floating: '',
			inset: '',
			split: '',
			framed: ''
		},
		placement: {
			positioned: '',
			static: ''
		},
		density: {
			compact: 'gap-xs p-xs',
			normal: 'gap-xs p-xs',
			comfortable: 'gap-sm p-sm'
		}
	},
	compoundVariants: [
		// A hairline column on the panel's fill, beside admin's panel.
		{
			orientation: 'vertical',
			variant: 'admin',
			class:
				'bg-[color:var(--sidebar-fill,var(--color-surface-canvas))] border-neutral-muted data-[side=left]:border-e data-[side=right]:border-s'
		},
		// In the card's recessed well with framed's panel, not on the canvas outside the card.
		{
			orientation: 'vertical',
			variant: 'framed',
			class:
				'bg-surface-recessed border-neutral-muted data-[side=left]:border-e data-[side=right]:border-s'
		},
		// Borderless on the shell's fill, like inset's panel: a theme that tints the sidebar
		// (`components.sidebar.fill`) would otherwise leave the rail a lighter strip, short of the
		// screen edges by the shell's vertical gutter.
		{
			orientation: 'vertical',
			variant: 'inset',
			class: 'bg-[color:var(--sidebar-fill,var(--color-surface-canvas))]'
		},
		// A card of its own, the same card as the panel.
		{
			orientation: 'vertical',
			variant: ['floating', 'split'],
			class: 'rounded-lg bg-surface raised-1'
		},
		// Without the desktop container's gutters (`collapsible="none"`), the margins the static
		// panel takes.
		{
			orientation: 'vertical',
			variant: ['floating', 'split'],
			placement: 'static',
			class: 'my-md data-[side=left]:ms-md data-[side=right]:me-md'
		},
		{
			orientation: 'vertical',
			variant: 'inset',
			placement: 'static',
			class: 'my-md h-[calc(100%-var(--space-md)*2)]'
		}
	],
	defaultVariants: {
		orientation: 'vertical',
		variant: 'admin',
		placement: 'positioned',
		density: 'normal'
	}
});

const defaultActivityBarList = cva({
	base: 'scrollbar scrollbar-none m-0 flex min-h-0 min-w-0 flex-1 list-none items-center p-0 outline-none',
	variants: {
		orientation: {
			vertical: 'flex-col overflow-y-auto',
			horizontal: 'flex-row overflow-x-auto'
		},
		density: {
			compact: 'gap-xs',
			normal: 'gap-xs',
			comfortable: 'gap-sm'
		}
	},
	defaultVariants: {
		orientation: 'vertical',
		density: 'normal'
	}
});

const defaultActivityBarItem = cva({
	base: 'state-layer relative flex aspect-square shrink-0 items-center justify-center rounded-md outline-none transition-[background,color] duration-normal ease-linear focus-visible:ring-2 focus-visible:ring-focus/50 data-active:bg-selected-muted data-active:text-selected-muted-readable data-active:font-medium [&_svg]:shrink-0',
	variants: {
		size: {
			small: 'h-control-sm [&_svg]:size-icon-sm',
			normal: 'h-control-md [&_svg]:size-icon-md',
			large: 'h-control-lg [&_svg]:size-icon-lg'
		},
		density: {
			compact: 'gap-xs',
			normal: 'gap-xs',
			comfortable: 'gap-sm'
		},
		active: {
			true: null,
			false: 'text-neutral/70 hover:text-neutral'
		},
		disabled: {
			true: 'pointer-events-none opacity-50',
			false: null
		}
	},
	defaultVariants: {
		size: 'normal',
		density: 'normal',
		active: false,
		disabled: false
	}
});

const defaultActivityBarBadge = cva({
	base: 'bg-color text-color-readable pointer-events-none absolute flex items-center justify-center rounded-full px-xs font-medium tabular-nums select-none',
	variants: {
		size: {
			small: 'top-0 end-0 h-3.5 min-w-3.5 text-xs',
			normal: 'top-0 end-0 h-4 min-w-4 text-xs',
			large: 'top-0 end-0 h-4.5 min-w-4.5 text-xs'
		},
		dot: {
			true: 'h-2 min-w-2 px-0',
			false: null
		}
	},
	defaultVariants: {
		size: 'normal',
		dot: false
	}
});

const defaultActivityBarHeader = cva({
	base: 'flex shrink-0 items-center justify-center',
	variants: {
		orientation: {
			vertical: 'w-full',
			horizontal: 'h-full'
		},
		density: {
			compact: 'pb-xs',
			normal: 'pb-xs',
			comfortable: 'pb-sm'
		}
	},
	defaultVariants: {
		orientation: 'vertical',
		density: 'normal'
	}
});

const defaultActivityBarFooter = cva({
	base: 'mt-auto flex shrink-0 items-center justify-center',
	variants: {
		orientation: {
			vertical: 'w-full',
			horizontal: 'mt-0 ms-auto h-full'
		},
		density: {
			compact: 'pt-xs',
			normal: 'pt-xs',
			comfortable: 'pt-sm'
		}
	},
	defaultVariants: {
		orientation: 'vertical',
		density: 'normal'
	}
});

// Motion preset for the reversible height collapses inside the panel: collapsible groups,
// inline submenus, and tree branches all slide open on the y axis. `duration` / `easing`
// stay tokens, so a `<Theme motion>` retune and a reduced-motion preference reach them.
export const defaultSidebarMotion = motion({
	base: {
		in: { axis: 'y', x: 0, y: 0, scale: 1, opacity: 0.2 },
		out: { axis: 'y', x: 0, y: 0, scale: 1, opacity: 0.2 },
		duration: 'moderate',
		easing: 'enter'
	},
	variants: {
		part: {
			collapse: {},
			// The pager between views: the arriving view comes from the inline end and the leaving
			// one goes to the start, side by side, each travelling `x` while it fades between
			// `opacity` and 1. `enter` easing moves on the first frame; an in-out curve would sit
			// still for the first and last fifth and squeeze the whole swap into a blink.
			view: {
				in: { axis: 'x', x: '100%', opacity: 0 },
				out: { axis: 'x', x: '100%', opacity: 0 },
				duration: 'slow',
				easing: 'enter'
			}
		}
	},
	defaultVariants: {
		part: 'collapse'
	}
});

export const sidebarTheme = {
	motion: defaultSidebarMotion,
	root: defaultRoot,
	panel: defaultPanel,
	header: defaultHeaderSection,
	nav: defaultNav,
	viewStage: defaultViewStage,
	viewLayer: defaultViewLayer,
	footer: defaultStackSection,
	group: defaultGroup,
	groupLabel: defaultGroupLabel,
	groupAction: defaultGroupAction,
	groupContent: cva({
		base: 'w-full',
		variants: {
			size: {
				small: 'text-xs',
				normal: 'text-sm',
				large: 'text-base'
			}
		},
		defaultVariants: {
			size: 'normal'
		}
	}),
	menu: defaultMenu,
	menuItem: cva({ base: 'group/menu-item relative' }),
	menuButton: defaultMenuButton,
	menuLabel: defaultMenuLabel,
	menuSecondary: defaultMenuSecondary,
	menuText: defaultMenuText,
	menuTitleRow: defaultMenuTitleRow,
	menuTitle: defaultMenuTitle,
	menuDescriptionRow: defaultMenuDescriptionRow,
	menuMeta: defaultMenuMeta,
	menuMedia: defaultMenuMedia,
	menuTrailing: defaultMenuTrailing,
	subMenu: defaultSubMenu,
	treeSubMenu: defaultTreeSubMenu,
	subButton: defaultSubButton,
	menuAction: defaultMenuAction,
	subAction: defaultSubAction,
	suffix: defaultSuffix,
	actionSlot: defaultActionSlot,
	actionTrigger: defaultActionTrigger,
	menuIcon: defaultMenuIcon,
	buttonRow: defaultButtonRow,
	badge: defaultBadge,
	searchContainer: defaultSearchContainer,
	search: defaultSearch,
	searchIcon: defaultSearchIcon,
	separator: defaultSeparator,
	rail: defaultRail,
	activityBar: defaultActivityBar,
	activityBarList: defaultActivityBarList,
	activityBarItem: defaultActivityBarItem,
	activityBarBadge: defaultActivityBarBadge,
	activityBarHeader: defaultActivityBarHeader,
	activityBarFooter: defaultActivityBarFooter,
	resizeHandle: defaultResizeHandle,
	edgeTrigger: defaultEdgeTrigger,
	overlay: defaultOverlay,
	mobilePanel: defaultMobilePanel,
	main: defaultMain,
	media: defaultMedia,
	avatar: defaultAvatar
};

export type SidebarTheme = typeof sidebarTheme;
export type SidebarThemeProps = InferComponentTheme<SidebarTheme>;
export const setSidebarTheme = setComponentTheme<SidebarTheme>('sidebar');
export const useSidebarTheme = useComponentTheme<SidebarTheme>('sidebar', sidebarTheme);
export const useSidebarMotion = () => useComponentMotion('sidebar', defaultSidebarMotion);
