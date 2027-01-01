<script lang="ts">
	// The rows of a menu, as the flying menu and the sheet menu both draw them. They differ by what
	// a row is wired to (`rowAttach`) and by what a submenu row opens (`submenu`).
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { Colors, Density, Sizes } from '$lib/types/theme.js';
	import Button from '../Button/Button.svelte';
	import { caretRightIcon } from '../Icons/caretRight.js';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import Separator from '../Separator/Separator.svelte';
	import Slot from '../Slot/Slot.svelte';
	import MenuCheckboxItem from './MenuCheckboxItem.svelte';
	import MenuMirroredIcon from './MenuMirroredIcon.svelte';
	import MenuRadioGroup from './MenuRadioGroup.svelte';
	import type { MenuItem } from './menu.props.js';
	import {
		createRowValues,
		omitKeys,
		type SubmenuItem,
		type SubmenuRow
	} from './menu.shared.svelte.js';
	import { useMenuTheme, type MenuThemeProps } from './menu.theme.js';
	import { createMenuKeys } from './menuTree.js';

	let {
		items,
		id,
		density,
		size,
		color,
		theme,
		trackHighlight,
		rowAttach,
		submenu
	}: {
		items: MenuItem[];
		/** Prefix of the ids the group labels take. */
		id: string;
		density: Density;
		size: Sizes;
		color?: Colors;
		theme?: MenuThemeProps;
		/** Whether something reads the highlighted row's value. */
		trackHighlight: boolean;
		/** Registers a row with the menu's navigation. */
		rowAttach: Attachment<HTMLElement>;
		submenu: Snippet<[SubmenuItem, SubmenuRow]>;
	} = $props();

	const classes = $derived(useMenuTheme(theme));
	const { valueAttrs, radioValueAttrs, withValue } = createRowValues(() => trackHighlight);

	// One key tracker per list of rows (the root, each group), so a row that changes its own text
	// keeps its node.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- plain memo of the previous render; nothing reads it reactively
	const keyTrackers = new Map<string, ReturnType<typeof createMenuKeys>>();
	const keysFor = (scope: string, entries: readonly MenuItem[]) => {
		let track = keyTrackers.get(scope);
		if (!track) keyTrackers.set(scope, (track = createMenuKeys()));
		return track(entries);
	};
</script>

{#snippet caret()}
	<MenuMirroredIcon icon={caretRightIcon} />
{/snippet}

{#snippet rows(entries: MenuItem[], scope: string)}
	{@const keys = keysFor(scope, entries)}
	{#each entries as item, index (keys[index])}
		{@const groupId = `${id}-group-${scope}${index}`}
		{#if item.type === 'button'}
			<Button
				type="button"
				role="menuitem"
				{...omitKeys(item, ['type', 'key', 'value', 'closeOnClick'])}
				{...item.closeOnClick === false ? { 'data-menu-keep-open': 'true' } : {}}
				{...valueAttrs(item)}
				data-disabled={item.disabled ? '' : undefined}
				theme={theme?.button}
				{@attach rowAttach}
			/>
		{:else if item.type === 'option'}
			{@const optionProps = omitKeys(item, ['type', 'key', 'value'])}
			<MenuOption
				role={optionProps.selected !== undefined ? 'menuitemradio' : 'menuitem'}
				{density}
				{size}
				{...color ? { color } : {}}
				{...optionProps}
				attrs={{ ...optionProps.attrs, ...valueAttrs(item) }}
				theme={theme?.option}
				{@attach rowAttach}
			/>
		{:else if item.type === 'checkbox'}
			<MenuCheckboxItem
				item={withValue(valueAttrs(item), item)}
				{density}
				{size}
				{color}
				{theme}
				{rowAttach}
			/>
		{:else if item.type === 'radio-group'}
			<MenuRadioGroup
				item={trackHighlight
					? { ...item, items: item.items.map((radio) => withValue(radioValueAttrs(radio), radio)) }
					: item}
				id={groupId}
				{density}
				{size}
				{color}
				{theme}
				{rowAttach}
			/>
		{:else if item.type === 'group'}
			<div
				role="group"
				aria-labelledby={item.label ? groupId : undefined}
				class={classes.group({ density })}
			>
				{#if item.label}
					<div id={groupId} aria-hidden="true" class={classes.groupLabel({ density })}>
						<Slot render={item.label} />
					</div>
				{/if}
				{@render rows(item.items, `${scope}${keys[index]}/`)}
			</div>
		{:else if item.type === 'separator'}
			<Separator {...omitKeys(item, ['key'])} theme={theme?.separator} />
		{:else if item.type === 'submenu'}
			{@render submenu(item, {
				key: `${scope}${keys[index]}`,
				caret,
				attrs: valueAttrs(item)
			})}
		{/if}
	{/each}
{/snippet}

{@render rows(items, '')}
