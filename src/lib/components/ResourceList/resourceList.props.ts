import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { Colors, Density, Sizes } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Messages } from '$lib/i18n/en.js';
import type { Slot } from '$lib/components/Slot/slot.js';
import type { AvatarItem } from '$lib/components/Avatar/avatar.props.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { ResourceListThemeProps } from './resourceList.theme.js';

/** Selection mode supported by ResourceList. */
export type ResourceListSelectionMode = 'none' | 'single' | 'multiple';

/** Visual container variant of ResourceList. */
export type ResourceListVariant = 'plain' | 'surface' | 'bordered';

/** Semantic status badge or dot displayed on a row. */
export type ResourceListItemStatus = {
	/** Semantic color role for the status dot. Defaults to `neutral`. */
	color?: Colors;
	/** Optional visible and accessible status text. When omitted, `srLabel` (or the color role) is announced to assistive tech. */
	label?: string;
	/** Accessible status text used when `label` is omitted so status is never colour-only. */
	srLabel?: string;
};

/** Action rendered in a row's trailing `⋯` menu. */
export type ResourceListAction<T extends ResourceListItem = ResourceListItem> = {
	/** Stable identifier for this action. */
	id: string;
	/** Visible label in the menu. */
	label: string;
	/** Optional icon snippet or string. */
	icon?: Slot;
	/** Semantic color role (e.g. `danger` for destructive actions). */
	color?: Colors;
	/** Prevents invoking this action. */
	disabled?: boolean;
	/** Invoked when the action is chosen. */
	onSelect?(payload: { item: T; index: number }): void;
};

/** Action rendered in the bulk selection bar or a section header menu. */
export type ResourceListBulkAction<T extends ResourceListItem = ResourceListItem> = {
	/** Stable identifier for this action. */
	id: string;
	/** Visible button or menu label. */
	label: string;
	/** Optional icon snippet or string. */
	icon?: Slot;
	/** Semantic color role (e.g. `danger`). */
	color?: Colors;
	/** Prevents invoking this action. */
	disabled?: boolean;
	/** Invoked with the selected (or section's enabled) item IDs and records. */
	onSelect?(payload: { ids: string[]; items: T[]; sectionId?: string }): void;
};

/** A single record in a ResourceList. */
export type ResourceListItem = {
	/** Stable unique identifier used as the key and selection value. */
	id: string;
	/** Primary display text of the record. */
	label: string;
	/** Optional secondary text shown beneath or beside `label`. */
	description?: string;
	/** Optional avatar rendered in the leading media slot (`name` defaults to `label`). */
	avatar?: Omit<AvatarItem, 'name'> & { name?: string };
	/** Optional icon or slot rendered in the leading media slot when `avatar` is omitted. */
	icon?: Slot;
	/** Short trailing metadata (role, date, count, size). */
	meta?: string;
	/** Semantic status indicator dot and optional label. */
	status?: ResourceListItemStatus;
	/** Optional navigation URL; unsafe schemes (such as `javascript:`, `vbscript:`, and HTML/SVG `data:` URLs) are refused. */
	href?: string;
	/** Anchor `target` when `href` is safe. */
	target?: string;
	/** Anchor `rel` when `href` is safe. */
	rel?: string;
	/** Prevents focus, selection and activation on this record. */
	disabled?: boolean;
	/** Row-level actions shown inside the trailing `⋯` menu. */
	actions?: readonly ResourceListAction[];
};

/** A named group of records in a ResourceList. */
export type ResourceListSection<T extends ResourceListItem = ResourceListItem> = {
	/** Stable unique identifier for the section. */
	id: string;
	/** Section heading text. */
	label: string;
	/** Optional subtitle beside the section heading. */
	description?: string;
	/** Explicit count label; defaults to `items.length` when `showSectionCounts` is true. */
	count?: number | string;
	/** Allow collapsing and expanding the section's items. */
	collapsible?: boolean;
	/** Initial open state when `collapsible` is true. @default true */
	defaultOpen?: boolean;
	/** Records inside this section. */
	items: readonly T[];
	/** Section-level actions shown in a trailing `⋯` menu on the header. */
	actions?: readonly ResourceListBulkAction<T>[];
};

/** Narrow public payload passed to custom item, leading and trailing snippets. */
export type ResourceListItemPayload<T extends ResourceListItem = ResourceListItem> = {
	/** The record being rendered. */
	item: T;
	/** Zero-based index within its section (or flat `items`). */
	index: number;
	/** Section ID when rendered inside `sections`. */
	sectionId?: string;
	/** Whether this item is currently selected. */
	selected: boolean;
	/** Whether this item currently holds the roving keyboard highlight. */
	highlighted: boolean;
	/** Whether this item matches `activeId`. */
	active: boolean;
	/** Whether this item (or the whole list) is disabled. */
	disabled: boolean;
};

/** Narrow public payload passed to a custom `sectionHeader` snippet. */
export type ResourceListSectionPayload<T extends ResourceListItem = ResourceListItem> = {
	/** The section descriptor. */
	section: ResourceListSection<T>;
	/** Whether this section is currently collapsed. */
	collapsed: boolean;
	/** Number of items in this section. */
	count: number;
	/** Number of currently selected items in this section. */
	selectedCount: number;
	/** Toggles collapse state when the section is collapsible. */
	toggleCollapse: () => void;
};

/** Narrow public payload passed to a custom `bulkBar` snippet. */
export type ResourceListBulkBarPayload<T extends ResourceListItem = ResourceListItem> = {
	/** Selected item IDs. */
	ids: string[];
	/** Selected item records in list order. */
	items: T[];
	/** Total number of selected items. */
	count: number;
	/** Clears all selected items. */
	clearSelection: () => void;
	/** Selects every enabled item in currently expanded sections. */
	selectAll: () => void;
};

/** Payload passed to `onActivate`. */
export type ResourceListActivatePayload<T extends ResourceListItem = ResourceListItem> = {
	item: T;
	index: number;
	sectionId?: string;
};

export type ResourceListProps<T extends ResourceListItem = ResourceListItem> = WithAttachments<
	Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'color'> & {
		/** Bindable root element reference. */
		ref?: HTMLElement | null;
		/** Additional CSS classes for the root element. */
		class?: string;
		/** Flat list of records (ignored when `sections` is provided). */
		items?: readonly T[];
		/** Grouped sections of records. Takes precedence over `items`. */
		sections?: readonly ResourceListSection<T>[];
		/** Accessible name of the list (`aria-label`). Defaults to the localized catalog label. */
		label?: string;
		/**
		 * Selection mode: `'none'` (default), `'single'`, or `'multiple'`.
		 * @default 'none'
		 */
		selectionMode?: ResourceListSelectionMode;
		/** Bindable array of selected item IDs. */
		value?: string[];
		/** Initial selected item IDs when `value` is uncontrolled. Read once on mount. */
		defaultValue?: readonly string[];
		/** Fires when the user or an agent changes the selection. Silent on parent updates. */
		onValueChange?: (value: string[]) => void;
		/** Currently active / inspected record ID (sets `aria-current="true"` and `data-active`). */
		activeId?: string | null;
		/** Fires when a row is activated via click or Enter (never when clicking checkboxes or actions). */
		onActivate?: (payload: ResourceListActivatePayload<T>) => void;
		/** Bulk actions shown in the selection bar when `selectionMode === 'multiple'` and items are selected. */
		bulkActions?: readonly ResourceListBulkAction<T>[];
		/**
		 * Typography scale.
		 * @default 'normal'
		 */
		size?: Sizes;
		/**
		 * Internal spacing density. Inherits `Theme.defaultDensity`.
		 */
		density?: Density;
		/**
		 * Accent color role for selection and status defaults. Inherits `Theme.defaultColor`.
		 */
		color?: Colors;
		/**
		 * Surface framing variant.
		 * @default 'bordered'
		 */
		variant?: ResourceListVariant;
		/**
		 * Show item counts in section headers.
		 * @default true
		 */
		showSectionCounts?: boolean;
		/**
		 * Render subtle horizontal dividers between adjacent rows.
		 * @default true
		 */
		dividers?: boolean;
		/** Disables selection, activation and focus interactions across the entire list. */
		disabled?: boolean;
		/** Replaces rows with accessible skeleton placeholders while data loads. */
		loading?: boolean;
		/**
		 * Number of skeleton rows displayed while `loading` is true.
		 * @default 4
		 */
		loadingRows?: number;
		/** WebMCP exposure configuration under `<Theme webmcp>`. Pass `false` to opt out. */
		tool?: WebMCPToolProp;
		/** Per-instance i18n catalog overrides. */
		i18n?: Partial<Messages>;
		/** Per-instance theme overrides. */
		theme?: ResourceListThemeProps;
		/** Custom full row body renderer (replaces default media + title/description + meta/status). */
		item?: Snippet<[ResourceListItemPayload<T>]>;
		/** Custom leading media slot renderer. */
		leading?: Snippet<[ResourceListItemPayload<T>]>;
		/** Custom trailing content renderer placed before row actions. */
		trailing?: Snippet<[ResourceListItemPayload<T>]>;
		/** Custom section header renderer. */
		sectionHeader?: Snippet<[ResourceListSectionPayload<T>]>;
		/** Custom bulk selection bar renderer. */
		bulkBar?: Snippet<[ResourceListBulkBarPayload<T>]>;
		/** Custom empty state renderer when there are no items. */
		empty?: Snippet;
	}
>;
