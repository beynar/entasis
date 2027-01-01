<!-- The rows of a palette, grouped. Command and the suggestions of RichTextInput share it. -->
<script lang="ts" generics="Value extends string = string">
	import { linkClickStaysOnPage, safeHref } from '$lib/utils/safeHref.js';
	import { splitByRanges } from '$lib/utils/matchRank.js';
	import type { TextRange } from '$lib/utils/listFilter.js';
	import type { CommandGroup, CommandItem, CommandProps } from './command.props.js';
	import type { useCommandTheme } from './command.theme.js';
	import { caretRightIcon } from '../Icons/caretRight.js';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';

	type Props = Pick<CommandProps<Value>, 'item' | 'size' | 'density'> & {
		groups: CommandGroup<Value>[];
		/** Where the search was found in the labels, by item value. */
		labels?: ReadonlyMap<Value, readonly TextRange[]>;
		highlighted: Value | undefined;
		/** Off for a page that is sliding away: it answers nothing and carries no ids. */
		active?: boolean;
		/** Accessible name of the listbox. */
		label: string;
		classes: ReturnType<typeof useCommandTheme>;
		command: {
			listId: string;
			optionId: (value: Value) => string;
			groupKey: (group: CommandGroup<Value>) => unknown;
			pointerHighlight: (value: Value, event: PointerEvent) => void;
			select: (item: CommandItem<Value>) => void;
		};
	};

	let {
		groups,
		labels,
		highlighted: highlight,
		active = true,
		label,
		item,
		size,
		density,
		classes,
		command
	}: Props = $props();

	const color = $derived(useDefaultColor());
</script>

{#snippet optionRow(it: CommandItem<Value>, found?: readonly TextRange[])}
	{@const highlighted = highlight === it.value}
	{#snippet foundLabel()}
		{#each splitByRanges(it.label, found ?? []) as part, index (index)}{#if part.match}<span
					class={classes.match()}
				>
					{part.text}
				</span>{:else}{part.text}{/if}{/each}
	{/snippet}
	{#snippet nextPage()}
		{@render caretRightIcon({ class: 'rtl:rotate-180 size-4' })}
	{/snippet}
	{#snippet shortcut()}
		<span class={classes.shortcut({ size, highlighted })}>{it.shortcut}</span>
	{/snippet}
	{#snippet customRow()}
		{@render item?.(it)}
	{/snippet}
	<MenuOption
		as={!it.children && safeHref(it.href) ? 'a' : 'div'}
		role="option"
		href={it.children ? undefined : it.href}
		{color}
		{size}
		{density}
		title={item ? undefined : found ? foundLabel : it.label}
		description={item || !it.description ? undefined : it.description}
		prefix={item ? undefined : it.icon}
		suffix={it.children ? nextPage : item || !it.shortcut ? undefined : shortcut}
		children={item ? customRow : undefined}
		{highlighted}
		selected={highlighted}
		disabled={!!it.disabled}
		class={classes.item({ size, highlighted, class: it.class })}
		onclick={(event: MouseEvent) => {
			if (!active) return;
			if (!it.children && safeHref(it.href) && linkClickStaysOnPage(event)) return;
			command.select(it);
		}}
		attrs={{
			id: active ? command.optionId(it.value) : undefined,
			'data-value': it.value,
			tabindex: -1,
			onpointermove: (event: PointerEvent) => {
				if (active && !it.disabled) command.pointerHighlight(it.value, event);
			}
		}}
	/>
{/snippet}

<!-- Kept mounted while empty (hidden) so `aria-controls`/`aria-activedescendant` ids on the
	     combobox input always resolve; `hidden` keeps it out of the flex layout. -->
<div
	id={active ? command.listId : undefined}
	role="listbox"
	aria-label={label}
	class={classes.list({ size })}
	hidden={groups.length === 0}
>
	{#if groups.length > 0}
		{#each groups as group, groupIndex (command.groupKey(group))}
			{#if groupIndex > 0}
				<!-- Decorative divider between groups: `role="presentation"` keeps it out of the
					     listbox's required-children set (the groups already convey the structure). -->
				<div role="presentation" class={classes.separator({ size })}></div>
			{/if}
			<div
				role="group"
				aria-label={group.heading}
				class={classes.group({ size, class: group.class })}
			>
				{#if group.heading}
					<div aria-hidden="true" class={classes.groupHeading({ size })}>
						{group.heading}
					</div>
				{/if}
				{#each group.items as it (it.value)}
					{@render optionRow(it, labels?.get(it.value))}
				{/each}
			</div>
		{/each}
	{/if}
</div>
