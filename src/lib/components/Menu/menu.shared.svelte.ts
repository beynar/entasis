// What the flying menu (MenuFloating) and the sheet menu (MenuStacked) do alike.
import { onMount, tick, type Snippet } from 'svelte';
import { useDirection } from '$lib/utils/useDirection.svelte.js';
import type { useNavigation } from '$lib/utils/useNavigation.svelte.js';
import type { PopoverState } from '../Popover/popover.state.svelte.js';
import { HIGHLIGHT_VALUE_ATTRIBUTE } from './menu.filter.svelte.js';
import type { MenuItem, MenuProps } from './menu.props.js';
import { menuItemValue } from './menuTree.js';

/**
 * The reading direction of a menu, taken from its trigger. The panel is portaled out of the
 * trigger's subtree, so it does not inherit a `dir` set there: a menu opened from a right-to-left
 * subtree carries that direction itself (`panel`), which also keeps the arrow keys, the carets and
 * the text of its rows reading the way the trigger does.
 */
export const useMenuDirection = (popover: PopoverState | null) => {
	const direction = useDirection(() => {
		const reference = popover?.referenceElement;
		return reference instanceof HTMLElement ? reference : null;
	});
	const panel = $derived.by(() => {
		if (!popover || typeof document === 'undefined') return undefined;
		const own = direction();
		const inherited = getComputedStyle(document.body).direction === 'rtl' ? 'rtl' : 'ltr';
		return own === inherited ? undefined : own;
	});
	return {
		get current() {
			return direction();
		},
		/** The `dir` the panel needs, when it reads another way than the page. */
		get panel() {
			return panel;
		}
	};
};

/** Places focus as `focusOnMount` says, once the rows are there. */
export const focusMenuOnMount = (options: {
	focusOnMount: () => MenuProps['focusOnMount'];
	navigation: ReturnType<typeof useNavigation>;
	/** Whether a search field holds focus, the rows being only highlighted. */
	searchable: () => boolean;
	searchField: () => HTMLInputElement | null;
}) =>
	onMount(() => {
		void (async () => {
			await tick();
			const focusOnMount = options.focusOnMount();
			const { navigation } = options;
			if (options.searchable()) {
				// A hover open (`false`) leaves focus where it was, even when the field could take it.
				if (focusOnMount === false) return;
				options.searchField()?.focus({ preventScroll: true });
				if (focusOnMount === 'last') navigation.focusLast();
				else if (focusOnMount === true) navigation.focusFirst();
				return;
			}
			if (focusOnMount === 'container') navigation.focusContainer();
			else if (focusOnMount === 'last') navigation.focusLast();
			else if (focusOnMount) navigation.focusFirst();
		})();
	});

/** The value a row reports to `onHighlightChange`, written on it only when something reads it. */
export const createRowValues = (tracked: () => boolean) => ({
	valueAttrs: (item: MenuItem): Record<string, unknown> => {
		const value = tracked() ? menuItemValue(item) : undefined;
		return value === undefined ? {} : { [HIGHLIGHT_VALUE_ATTRIBUTE]: value };
	},
	radioValueAttrs: (radio: { value: string }): Record<string, unknown> =>
		tracked() ? { [HIGHLIGHT_VALUE_ATTRIBUTE]: radio.value } : {},
	/** The row with these attributes added. */
	withValue: <T extends { attrs?: Record<string, unknown> }>(
		attrs: Record<string, unknown>,
		row: T
	): T => (tracked() ? { ...row, attrs: { ...row.attrs, ...attrs } } : row)
});

/** A copy without the listed keys: what a row passes on, without what the menu itself reads. */
export const omitKeys = <T extends object, K extends string>(
	source: T,
	keys: readonly K[]
): Omit<T, K> => {
	const result = { ...source } as Record<string, unknown>;
	for (const key of keys) delete result[key];
	return result as Omit<T, K>;
};

/** A submenu row. `popoverClass` is what a menu's own code may add, never a public prop. */
export type SubmenuItem = Extract<MenuItem, { type: 'submenu' }> & { popoverClass?: string };

/** What `MenuRows` hands to the snippet that draws a submenu row. */
export type SubmenuRow = {
	/** The key of the row in its menu. */
	key: string;
	/** The icon that says the row opens a level. */
	caret: Snippet;
	/** The attributes that carry the row's value, when something reads it. */
	attrs: Record<string, unknown>;
};

/** The fields of a submenu row the menu itself reads: the rest goes to the row. */
export const submenuFields = [
	'type',
	'key',
	'value',
	'menu',
	'openOnHover',
	'openOnClick',
	'delay',
	'closeOnMouseLeave',
	'debugSafeArea',
	'filter',
	'onHighlightChange',
	'popoverClass',
	'closeOnClick',
	'onclick',
	'suffix',
	'attrs'
] as const;
