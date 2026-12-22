<script lang="ts">
	import { untrack } from 'svelte';
	import Button from '../Button/Button.svelte';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import type { Colors, Sizes } from '$lib/types/theme.js';
	import { useHoverAction } from '$lib/utils/useHoverAction.svelte.js';
	import { popupTriggerAttributes, presence } from '$lib/utils/stateAttributes.js';
	import { getNavigationMenuState } from './navigationMenu.state.svelte.js';
	import type { NavigationMenuPanel } from './navigationMenu.props.js';
	import type { useNavigationMenuTheme } from './navigationMenu.theme.js';

	type Classes = ReturnType<typeof useNavigationMenuTheme>;

	let {
		item,
		size,
		color,
		classes
	}: {
		item: NavigationMenuPanel<string>;
		size: Sizes;
		color: Colors;
		classes: Classes;
	} = $props();

	const menu = getNavigationMenuState();
	const open = $derived(menu.isOpenFor(item.value));

	// Resting the pointer on the trigger opens its panel; once a panel is open, moving on to
	// another trigger switches at once. A touch tap and a disabled trigger never hover.
	const hover = useHoverAction({
		isActive: () => menu.openOnHover && !menu.isOpenFor(item.value),
		onMouseEnter: (event) => menu.hoverTrigger(item.value, event),
		delay: () => (menu.isOpen ? 0 : menu.delay)
	});
	// A hover that began before the open panel changed another way (a press, Escape, a key) must
	// not undo that change when its delay runs out, such as reopening a panel a press just closed.
	$effect(() => {
		void menu.value;
		untrack(() => hover.cancel());
	});

	function press(event: MouseEvent) {
		hover.cancel();
		menu.pressTrigger(item.value, event);
	}
</script>

{#snippet caret()}
	<span aria-hidden="true" class={classes.caret({ open })}>
		{@render caretDownIcon({ size: 16 })}
	</span>
{/snippet}

<Button
	type="button"
	tool={Array.isArray(item.content) ? false : undefined}
	id={menu.triggerId(item.value)}
	variant="ghost"
	{size}
	{color}
	disabled={item.disabled}
	label={item.iconOnly && typeof item.label === 'string' ? item.label : undefined}
	prefix={item.prefix}
	children={item.iconOnly ? undefined : item.label}
	suffix={caret}
	expanded={open}
	controls={menu.hasPanel(item.value) ? menu.panelId(item.value) : undefined}
	data-slot="navigation-menu-trigger"
	{...popupTriggerAttributes(open)}
	data-disabled={presence(item.disabled)}
	class={classes.trigger({ open })}
	onclick={press}
	{@attach menu.trigger(item.value)}
	{@attach hover.reference}
	{@attach open ? menu.safeArea.anchorReference : undefined}
/>
