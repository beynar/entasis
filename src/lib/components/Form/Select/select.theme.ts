import { menuTheme } from '../../Menu/menu.theme.js';
import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { type InferComponentTheme, cva } from '$lib/utils/cva/index.js';

const defaultInput = cva({
	base: "outline-none flex h-full w-full flex-1 cursor-pointer items-center justify-between gap-sm bg-transparent text-left leading-normal select-none before:absolute before:inset-0 before:content-['']",
	variants: {
		size: {
			small: 'text-xs [font-size:var(--control-text-sm,var(--text-xs))]',
			normal: 'text-sm',
			large: 'text-sm'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultInputContainer = cva({
	// A select only opens on click, so it hovers like the buttons beside it (`state-layer`), unlike
	// the typed inputs that share this container shape.
	base: 'state-layer flex w-full cursor-pointer items-center border border-[color:var(--select-border,var(--field-border,var(--color-neutral-muted)))] bg-[color:var(--select-fill,var(--field-fill,var(--color-surface-raised)))] shadow-[var(--select-shadow,0_0_#0000)] px-lg text-neutral transition-[color,background-color,border-color,box-shadow] rounded-[var(--select-radius,var(--radius-md))] outline-none focus-within:ring-2 focus-within:ring-focus/50',
	variants: {
		size: {
			small: 'h-control-sm text-xs [font-size:var(--control-text-sm,var(--text-xs))]',
			normal: 'h-control-md text-sm',
			large: 'h-control-lg text-sm'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultValue = cva({
	base: 'line-clamp-1 flex-1 text-left',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		},
		placeholder: {
			true: 'text-neutral/70',
			false: 'text-neutral'
		}
	},
	defaultVariants: {
		size: 'normal',
		placeholder: false
	}
});

const defaultTriggerIcon = cva({
	base: 'text-neutral/70 pointer-events-none shrink-0',
	variants: {
		size: {
			small: 'size-icon-sm',
			normal: 'size-icon-md',
			large: 'size-icon-lg'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultContent = cva({
	base: 'flex flex-col',
	variants: {
		filter: { true: 'max-h-[calc(var(--available-height,100dvh)_-_2*var(--space-xs))]' },
		size: {
			small: '',
			normal: '',
			large: ''
		}
	}
});

// The scrolling list inside the panel. A dropdown (`alignItemWithTrigger={false}`, or a list
// opened by touch) is capped at 240px or the room left beside the trigger; an item-aligned list
// is sized by the viewport instead, and honours any `max-height` a theme puts here.
const defaultList = cva({
	base: 'flex flex-col',
	variants: {
		dropdown: {
			true: 'max-h-[min(240px,calc(var(--available-height,100dvh)_-_2*var(--space-xs)))]',
			false: ''
		}
	},
	defaultVariants: {
		dropdown: false
	}
});

// The scrolling viewport is the listbox itself: it takes the keyboard-driven focus ring away and
// keeps the highlighted option clear of the padded edges when it scrolls into view.
const defaultListbox = cva({
	base: 'scroll-py-xs outline-none'
});

const defaultGroup = cva({
	base: 'flex scroll-my-1 flex-col p-xs',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		}
	}
});

const defaultGroupLabel = cva({
	base: 'text-neutral/70',
	variants: {
		size: {
			small: 'px-sm py-xs text-xs',
			normal: 'px-sm py-xs text-xs',
			large: 'px-sm py-xs text-xs'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultSeparator = cva({
	// Flush: the separator sits directly in the scroll content with no padding to
	// bleed into, so a negative margin would overflow the viewport and trigger a spurious X bar.
	base: 'bg-neutral-muted my-xs h-px',
	variants: {
		size: {
			small: '',
			normal: '',
			large: ''
		}
	}
});

export const selectTheme = {
	sheetClose: cva({
		base: 'h-control-md state-layer w-full rounded-md text-sm font-medium focus-visible:ring-2 focus-visible:ring-focus/50'
	}),
	input: defaultInput,
	inputContainer: defaultInputContainer,
	value: defaultValue,
	triggerIcon: defaultTriggerIcon,
	content: defaultContent,
	search: menuTheme.search,
	searchIcon: menuTheme.searchIcon,
	searchInput: menuTheme.searchInput,
	empty: menuTheme.empty,
	list: defaultList,
	listbox: defaultListbox,
	group: defaultGroup,
	groupLabel: defaultGroupLabel,
	separator: defaultSeparator
};

export type SelectTheme = typeof selectTheme;
export type SelectThemeProps = InferComponentTheme<SelectTheme>;
export const setSelectTheme = setComponentTheme<SelectTheme>('select');
export const useSelectTheme = useComponentTheme('select', selectTheme);
