import type { Snippet } from 'svelte';
import type { Density, Sizes } from '$lib/types/index.js';
import type { Slot, WithSlot } from '../Slot/slot.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { CommandThemeProps } from './command.theme.js';
import type { OpenChangeHandler } from '$lib/utils/openChange.js';
import type { ListLoop } from '$lib/utils/useListNavigation.svelte.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';

/** A selectable command. `value` is the filter key + `onSelect` payload; `label` is the visible
 *  (and searchable) text. For rich rows (avatars, etc.) pass an `item` snippet to `<Command>`. */
export type CommandItem<Value extends string = string> = {
	/** Unique value — used for filtering, the option id, and the `onSelect` payload. */
	value: Value;
	/** Visible label. Also matched against the search query (alongside `value`/`keywords`). */
	label: string;
	/** Secondary line under the label (a command's summary, a file's path). Not searched. */
	description?: string;
	/** Leading icon — a string or a snippet (typically an icon snippet from `$lib/components/Icons`). */
	icon?: Slot;
	/** Trailing keybind hint, e.g. `⌘K`. */
	shortcut?: string;
	/** Extra terms to match against the search query. */
	keywords?: string[];
	/** Disable selection/highlight. */
	disabled?: boolean;
	/** Open a page of groups. Only leaf items follow href, update value and fire onSelect. */
	children?:
		CommandGroup<Value>[] | ((request: { signal: AbortSignal }) => Promise<CommandGroup<Value>[]>);
	/** Render the row as a link. */
	href?: string;
	/** Fires when this item is chosen (click or Enter). */
	onSelect?: (value: Value) => void;
	/** Extra classes for the row. */
	class?: string;
};

/** A labelled group of commands. Omit `heading` for an unlabelled group. */
export type CommandGroup<Value extends string = string> = {
	/** Group heading rendered above the group's items. */
	heading?: string;
	/** The items of the group. */
	items: CommandItem<Value>[];
	/** Extra classes for the group container. */
	class?: string;
};

/** Payload passed to the `trigger`, `footer`, and `empty` slots. */
export type CommandSlotPayload = {
	/**
	 * Opens the palette dialog (dialog mode only). Pass it straight to `onclick`: the click is
	 * reported as the change's event, with the reason `'trigger-press'`.
	 */
	open: (event?: Event) => void;
	/** Closes the palette dialog (dialog mode only). */
	close: (event?: Event) => void;
};

export type CommandProps<Value extends string = string> = WithAttachments<
	WithSlot<
		{
			/**
			 * The class name applied to the command root element.
			 */
			class?: string;
			/**
			 * The commands, grouped.
			 */
			items: CommandGroup<Value>[];
			/**
			 * Render the palette inside a modal Dialog instead of inline.
			 */
			dialog?: boolean;
			/** How this appears to AI agents under `<Theme webmcp>`: nothing to set for it to work, options to refine it, `false` to keep it from agents. */
			tool?: WebMCPToolProp;
			/**
			 * Dialog open state. Bindable. Dialog mode only.
			 */
			open?: boolean;
			/** Initial dialog open state when `open` is omitted. */
			defaultOpen?: boolean;
			/**
			 * Called before a library action opens or closes the dialog, with the requested state and
			 * the change details: `reason` (`'trigger-press'` for the shortcut and the trigger,
			 * `'item-press'` after a selection, `'escape-key'`, `'outside-press'`,
			 * `'imperative-action'`…), the originating `event`, the `interaction` type and `cancel()`.
			 * Calling `details.cancel()` keeps the dialog as it is. External `open` updates are silent.
			 * Dialog mode only.
			 */
			onOpenChange?: OpenChangeHandler;
			/** Called after the palette dialog has opened, including when motion is reduced. */
			onAfterOpen?: () => void;
			/** Called after the palette closes and restores its root page. */
			onAfterClose?: () => void;
			/**
			 * ⌘/Ctrl + this key toggles the dialog (e.g. `'k'`). `false` disables. Dialog mode only.
			 */
			shortcut?: string | false;
			/**
			 * Accessible (visually hidden) dialog title announced by screen readers. Dialog mode only.
			 */
			title?: string;
			/**
			 * Close the dialog when an item is selected. Dialog mode only.
			 */
			closeOnSelect?: boolean;
			/**
			 * Value of the selected command. Bindable; set by every selection (click or Enter).
			 */
			value?: Value | null;
			/** Initial selected command value when `value` is omitted. */
			defaultValue?: Value | null;
			/**
			 * Fires once after a selection changes the selected value. Re-selecting the
			 * current value and external updates stay silent; use `onSelect` for activations.
			 */
			onValueChange?: (value: Value | null) => void;
			/**
			 * Search query. Bindable.
			 */
			search?: string;
			/** Initial search query when `search` is omitted. */
			defaultSearch?: string;
			/**
			 * Fires once after user input changes the search query. External updates are silent.
			 */
			onSearchChange?: (search: string) => void;
			/**
			 * Search input placeholder.
			 */
			placeholder?: string;
			/**
			 * Render the search input row. Set `false` for externally controlled palettes.
			 */
			showInput?: boolean;
			/**
			 * Filter items by the search query internally. Set `false` to filter externally.
			 */
			shouldFilter?: boolean;
			/**
			 * Custom match predicate. Defaults to a case- and accent-insensitive substring match on
			 * `label` + `keywords` + `value`, compared with `Intl.Collator` in the active I18n locale,
			 * so "eclair" finds "Éclair". The items it keeps stay in the order given.
			 */
			filter?: (item: CommandItem<Value>, search: string) => boolean;
			/**
			 * Puts the best answers to the search first, marks the letters that answered, and when
			 * nothing matches, falls back on words in another order, abbreviations ("btn" for
			 * "Button") and typing slips ("setings" for "Settings"). `false` keeps the order given
			 * and literal matches only. A custom `filter` decides alone, without it.
			 * @default true
			 */
			rank?: boolean;
			/**
			 * Shows at most this many items (across groups), the best ones when they are ranked.
			 * With `rank={false}` or a custom `filter`, matching stops once the limit is reached, so
			 * the rest of a long list is never compared. Applies while `shouldFilter` is on.
			 */
			limit?: number;
			/**
			 * Which item is highlighted without keyboard input. `'always'` (default) keeps the first
			 * match highlighted; `true` does so only while a search is typed; `false` highlights
			 * nothing until an arrow key or the pointer moves it, so Enter does nothing until then.
			 * @default 'always'
			 */
			autoHighlight?: boolean | 'always';
			/**
			 * What moving past either end of the list does: `'wrap'` continues at the other end,
			 * `'input'` lands on no highlight first (focus stays in the input) and wraps from there,
			 * `false` stops at the end.
			 * @default 'wrap'
			 */
			loop?: ListLoop;
			/**
			 * Activation callback: fires for every selected item, after the item's own
			 * `onSelect`, including when the same item is selected again.
			 */
			onSelect?: (value: Value) => void;
			/**
			 * Fires when keyboard, pointer, or item changes move the highlighted option.
			 */
			onHighlightChange?: (value: Value | undefined) => void;
			/**
			 * Custom row renderer — receives the item. Overrides the default icon/label/shortcut layout.
			 */
			item?: Snippet<[CommandItem<Value>]>;
			/**
			 * The size of the command palette (typography and spacing).
			 */
			size?: Sizes;
			/**
			 * Spacing density forwarded to the option rows (paddings, gaps, min-height).
			 * Inherits `Theme.defaultDensity`.
			 */
			density?: Density;
			/**
			 * Theme overrides for the command palette parts (command, input, list, group, item, ...).
			 */
			theme?: CommandThemeProps;
		},
		'empty' | 'trigger' | 'footer',
		CommandSlotPayload
	>
>;
