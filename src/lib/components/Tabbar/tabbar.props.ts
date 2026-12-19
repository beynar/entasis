import type { Sizes, Colors } from '$lib/types/theme.js';
import type { Snippet } from 'svelte';
import type { WithAttachments } from '$lib/types/props.js';
import type { TabbarThemeProps } from './tabbar.theme.js';
import type { HTMLAttributes } from 'svelte/elements';

/**
 * Why a Tabbar reported a change: `user` for a click, arrow key, Enter, Space or menu entry,
 * `initial`, `disabled` or `missing` when the Tabbar selected an enabled tab by itself.
 */
export type TabbarValueChangeReason = 'user' | 'initial' | 'disabled' | 'missing';

/** Payload of Tabbar's `onValueChange`. */
export type TabbarValueChangePayload = {
	/** The new active tab's value. */
	value: string;
	reason: TabbarValueChangeReason;
};

export type TabAlignment = 'start' | 'center' | 'end';
export type TabOrientation = 'horizontal' | 'vertical';
export type TabbarPosition = 'top' | 'bottom' | 'left' | 'right';
export type TabbarVariant = 'underline' | 'pill';

/**
 * A tab item can be either:
 * - A simple string (label only)
 * - An object with label, optional prefix/suffix snippets, optional href, and optional disabled state
 */
export type TabItem =
	| string
	| {
			/**
			 * Stable identifier used as the tab's `value`. Defaults to the string label, or the
			 * item's index when the label is a snippet.
			 */
			value?: string;
			/**
			 * The label of the tab. Can be a string or a Snippet for custom rendering.
			 */
			label: string | Snippet;
			/**
			 * Optional prefix content (typically an icon).
			 */
			prefix?: Snippet;
			/**
			 * Optional suffix content (typically an icon or badge).
			 */
			suffix?: Snippet;
			/**
			 * Optional URL to navigate to. If provided, the tab renders as a link.
			 */
			/** With `javascript:`, `vbscript:` or a `data:` document the tab is a button; any other address is a link. */
			href?: string;
			/**
			 * Whether this tab is disabled.
			 * @default false
			 */
			disabled?: boolean;
			/**
			 * Link target attribute (only used when href is provided).
			 */
			target?: string;
			/**
			 * Link rel attribute (only used when href is provided).
			 */
			rel?: string;
			/**
			 * Entries shown in a popover menu opened by this tab (overflow pattern).
			 * Selecting an entry activates this tab and displays the entry's label on
			 * it; the tab's own label is used as the menu header.
			 */
			menu?: string[];
			/**
			 * Called with the selected entry index when a menu entry is picked
			 * (only used when menu is provided).
			 */
			onSelect?: (menuIndex: number) => void;
	  };

// The tablist owns its own ARIA: `role`, `aria-orientation` (from `orientation`), and the
// accessible name (from `label`). Callers describe meaning; the component writes the attributes.
type TabbarRootAttributes = Omit<
	HTMLAttributes<HTMLDivElement>,
	'children' | 'class' | 'role' | 'id' | `aria-${string}`
>;

/** The value a tab item resolves to: `value`, else a string label, else its index. */
export const getTabValue = (item: TabItem, index: number): string =>
	typeof item === 'string'
		? item
		: (item.value ?? (typeof item.label === 'string' ? item.label : String(index)));

export type TabbarProps = WithAttachments<
	TabbarRootAttributes & {
		/** Bindable reference to the tab list element. */
		ref?: HTMLDivElement | null;
		/**
		 * Items to render as tabs. Each item can be a simple string or an object with label, prefix, suffix, href, and disabled properties.
		 */
		items: TabItem[];
		/**
		 * The `value` of the active tab (a string label resolves to itself). Bindable.
		 * A value you set is never rewritten: one naming a disabled tab shows that tab, and one
		 * naming no tab selects nothing. When the selected tab is removed or disabled, an enabled
		 * tab is selected instead, written back here and reported through `onValueChange`.
		 * @default the first enabled tab's value
		 */
		value?: string;
		/**
		 * Initial active tab value when `value` is omitted. One that names a disabled or unknown
		 * tab selects the first enabled tab on mount, reported through `onValueChange`.
		 */
		defaultValue?: string;
		/**
		 * Called once per change of the active tab with its value: a click, an arrow key, a menu
		 * entry, or the Tabbar moving the selection to an enabled tab by itself because
		 * `defaultValue` named no enabled tab or the selected tab was removed or disabled. Not
		 * called when the current tab is re-selected or when `value` is changed externally. The
		 * payload is `{ value, reason }`: `reason` is `user`, or `initial`, `disabled` or `missing`
		 * for a selection the Tabbar made by itself.
		 */
		onValueChange?: (payload: TabbarValueChangePayload) => void;
		/**
		 * Whether moving focus with the arrow keys, Home or End also selects the tab. Set `false`
		 * for manual activation: the keys only move focus, and Enter or Space (or a click) selects
		 * the focused tab. Use it when selecting a tab is costly, for example when each panel
		 * mounts lazily, so arrowing across the list does not build every panel on the way.
		 * @default true
		 */
		activateOnFocus?: boolean;
		/** DOM id prefix for tab elements (`{id}-tab-{index}`); `aria-controls` targets `{id}-panel-{index}`. */
		id?: string;
		/**
		 * Accessible name for the tab list, so a page with more than one set of tabs tells them
		 * apart in a screen reader's list of controls. Applied as `aria-label`.
		 */
		label?: string;
		/**
		 * When true, each tab gets `aria-controls` pointing at `{id}-panel-{index}`; a function gives
		 * each tab's panel id itself, or `undefined` for a tab with no panel.
		 * Set by `Tabs`, which renders the matching panels or links the caller's.
		 */
		controlsPanels?: boolean | ((index: number) => string | undefined);
		/**
		 * The size of the tabs.
		 * @default 'normal'
		 */
		size?: Sizes;
		/**
		 * The orientation of the tabbar.
		 * @default 'horizontal'
		 */
		orientation?: TabOrientation;
		/**
		 * The color scheme of the tabs.
		 * @default 'primary'
		 */
		color?: Colors;
		/**
		 * The alignment of the tabs within the container.
		 * @default 'start'
		 */
		alignment?: TabAlignment;
		/**
		 * The position of the tabbar (affects underline indicator placement).
		 * @default 'top'
		 */
		position?: TabbarPosition;
		/**
		 * Visual variant: 'underline' shows a sliding bar along the tab edge;
		 * 'pill' renders a rounded track where the active tab is a raised pill that
		 * slides between tabs with the same animation.
		 * @default 'underline'
		 */
		variant?: TabbarVariant;
		/**
		 * Additional CSS classes for the tabbar container.
		 */
		class?: string;
		/**
		 * Custom theme overrides.
		 */
		theme?: TabbarThemeProps;

		/**
		 * Whether the tabbar should be full width.
		 * @default false
		 */
		fullWidth?: boolean;
		/**
		 * Applies the shared scroll-fade utility when the tab list overflows.
		 * @default true
		 */
		scrollFade?: boolean;
		/** A shared key lets a replacement tab bar animate from its predecessor during client-side navigation. */
		indicatorKey?: string;
	}
>;
