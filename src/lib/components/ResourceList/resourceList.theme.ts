import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

const defaultRoot = cva({
	base: '@container/resource-list relative flex w-full min-w-0 flex-col text-neutral',
	variants: {
		variant: {
			plain: 'bg-transparent',
			surface: 'overflow-hidden rounded-md bg-surface-raised',
			bordered: 'overflow-hidden rounded-md border border-neutral-muted bg-surface'
		},
		disabled: {
			true: 'opacity-60',
			false: ''
		}
	},
	defaultVariants: {
		variant: 'bordered',
		disabled: false
	}
});

const defaultBulkBar = cva({
	base: 'flex flex-wrap items-center justify-between gap-sm border-b border-neutral-muted bg-selected-muted text-sm',
	variants: {
		density: {
			compact: 'px-sm py-xs',
			normal: 'px-md py-sm',
			comfortable: 'px-lg py-md'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultBulkCount = cva({
	base: 'text-xs font-medium text-selected-muted-readable tabular-nums'
});

const defaultBulkActions = cva({
	base: 'flex flex-wrap items-center gap-xs'
});

const defaultList = cva({
	base: 'flex flex-col outline-none'
});

const defaultSection = cva({
	base: 'flex flex-col [&:not(:first-child)]:border-t [&:not(:first-child)]:border-neutral-muted/60'
});

const defaultSectionHeader = cva({
	base: 'flex items-center justify-between gap-sm bg-surface-canvas/70 text-xs text-neutral/70',
	variants: {
		density: {
			compact: 'px-sm py-xs',
			normal: 'px-md py-sm',
			comfortable: 'px-lg py-md'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultSectionLead = cva({
	base: 'flex min-w-0 flex-1 items-center gap-sm outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-focus/50'
});

const defaultSectionToggle = cva({
	base: 'state-layer inline-flex min-w-0 cursor-pointer items-center gap-xs rounded-sm px-xs py-micro text-start text-xs font-semibold text-neutral outline-none focus-visible:ring-2 focus-visible:ring-focus/50'
});

const defaultSectionChevron = cva({
	base: 'inline-flex shrink-0 text-neutral/70 transition-transform duration-normal ease-standard motion-reduce:transition-none',
	variants: {
		collapsed: {
			true: '-rotate-90 rtl:rotate-90',
			false: 'rotate-0'
		}
	},
	defaultVariants: {
		collapsed: false
	}
});

const defaultSectionTitle = cva({
	base: 'truncate font-semibold text-neutral'
});

const defaultSectionDescription = cva({
	base: 'truncate text-xs font-normal text-neutral/70'
});

const defaultSectionTrail = cva({
	base: 'flex shrink-0 items-center gap-xs'
});

const defaultSectionCount = cva({
	base: 'shrink-0 text-xs text-neutral/70 tabular-nums'
});

const defaultSectionItems = cva({
	base: 'flex flex-col'
});

const defaultRow = cva({
	base: "group/resource-row state-layer relative flex items-stretch transition-colors duration-fast ease-standard before:pointer-events-none before:absolute before:inset-y-xs before:start-0 before:w-0.5 before:rounded-full before:bg-selected before:transition-opacity before:duration-fast before:content-[''] motion-reduce:transition-none motion-reduce:before:transition-none",
	variants: {
		dividers: {
			true: '[&:not(:first-child)]:border-t [&:not(:first-child)]:border-neutral-muted/50',
			false: ''
		},
		selected: {
			true: 'bg-selected-muted',
			false: ''
		},
		active: {
			true: 'before:opacity-100',
			false: 'before:opacity-0'
		},
		disabled: {
			true: 'pointer-events-none opacity-50',
			false: ''
		}
	},
	compoundVariants: [
		{
			selected: false,
			active: true,
			class: 'bg-selected-muted/50'
		}
	],
	defaultVariants: {
		dividers: true,
		selected: false,
		active: false,
		disabled: false
	}
});

const defaultOption = cva({
	base: 'flex min-w-0 flex-1 items-center gap-md rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-focus/50 focus-visible:ring-inset',
	variants: {
		density: {
			compact: 'px-sm py-xs',
			normal: 'px-md py-sm',
			comfortable: 'px-lg py-md'
		},
		interactive: {
			true: 'cursor-pointer',
			false: 'cursor-default'
		}
	},
	defaultVariants: {
		density: 'normal',
		interactive: true
	}
});

const defaultCheckbox = cva({
	base: 'inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-[background-color,border-color,color,transform] duration-fast ease-standard active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-focus/50 motion-reduce:transition-none',
	variants: {
		checked: {
			true: 'border-selected bg-selected text-selected-contrast',
			false: 'border-neutral-muted bg-surface text-transparent'
		},
		disabled: {
			true: 'cursor-not-allowed opacity-50 active:scale-100',
			false: ''
		}
	},
	defaultVariants: {
		checked: false,
		disabled: false
	}
});

const defaultMedia = cva({
	base: 'inline-flex shrink-0 items-center justify-center text-neutral/70'
});

const defaultContent = cva({
	base: 'flex min-w-0 flex-1 flex-col gap-micro @lg/resource-list:flex-row @lg/resource-list:items-center @lg/resource-list:justify-between @lg/resource-list:gap-md'
});

const defaultTextGroup = cva({
	base: 'flex min-w-0 flex-1 flex-col gap-micro @lg/resource-list:basis-40'
});

const defaultMetaGroup = cva({
	base: 'flex min-w-0 max-w-full flex-wrap items-center gap-x-md gap-y-micro @lg/resource-list:max-w-2/5 @lg/resource-list:flex-nowrap @lg/resource-list:justify-end'
});

const defaultTitle = cva({
	base: 'truncate font-medium text-neutral',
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
});

const defaultDescription = cva({
	base: 'truncate text-neutral/70',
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

const defaultMeta = cva({
	base: 'min-w-0 shrink-[1000] truncate text-neutral/70 tabular-nums',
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

const defaultStatus = cva({
	base: 'inline-flex min-w-0 max-w-full shrink items-center gap-xs text-xs text-neutral/70'
});

const defaultStatusDot = cva({
	base: 'size-2 shrink-0 rounded-full bg-color'
});

const defaultActions = cva({
	base: 'flex shrink-0 items-center gap-xs',
	variants: {
		density: {
			compact: 'pe-sm',
			normal: 'pe-md',
			comfortable: 'pe-lg'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

const defaultEmpty = cva({
	base: 'px-md py-xl'
});

const defaultSkeleton = cva({
	base: 'flex items-center gap-md [&:not(:first-child)]:border-t [&:not(:first-child)]:border-neutral-muted/50',
	variants: {
		density: {
			compact: 'px-sm py-xs',
			normal: 'px-md py-sm',
			comfortable: 'px-lg py-md'
		}
	},
	defaultVariants: {
		density: 'normal'
	}
});

export const resourceListTheme = {
	root: defaultRoot,
	bulkBar: defaultBulkBar,
	bulkCount: defaultBulkCount,
	bulkActions: defaultBulkActions,
	list: defaultList,
	section: defaultSection,
	sectionHeader: defaultSectionHeader,
	sectionLead: defaultSectionLead,
	sectionToggle: defaultSectionToggle,
	sectionChevron: defaultSectionChevron,
	sectionTitle: defaultSectionTitle,
	sectionDescription: defaultSectionDescription,
	sectionTrail: defaultSectionTrail,
	sectionCount: defaultSectionCount,
	sectionItems: defaultSectionItems,
	row: defaultRow,
	option: defaultOption,
	checkbox: defaultCheckbox,
	media: defaultMedia,
	content: defaultContent,
	textGroup: defaultTextGroup,
	metaGroup: defaultMetaGroup,
	title: defaultTitle,
	description: defaultDescription,
	meta: defaultMeta,
	status: defaultStatus,
	statusDot: defaultStatusDot,
	actions: defaultActions,
	empty: defaultEmpty,
	skeleton: defaultSkeleton
};

export type ResourceListTheme = typeof resourceListTheme;
export type ResourceListThemeProps = InferComponentTheme<ResourceListTheme>;

export const setResourceListTheme = setComponentTheme<ResourceListTheme>('resource-list');
export const useResourceListTheme = useComponentTheme<ResourceListTheme>(
	'resource-list',
	resourceListTheme
);
