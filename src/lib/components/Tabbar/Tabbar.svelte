<script lang="ts">
	import { getI18nDirection } from '$lib/i18n/context.svelte.js';
	import { linkClickStaysOnPage, safeHref, targetOpensElsewhere } from '$lib/utils/safeHref.js';
	import Slot from '../Slot/Slot.svelte';
	import PopupMenu from '../PopupMenu/PopupMenu.svelte';
	import { caretDownIcon } from '../Icons/caretDown.js';
	import { caretUpIcon } from '../Icons/caretUp.js';
	import { checkIcon } from '../Icons/check.js';
	import { getTabValue, type TabbarProps } from './tabbar.props.js';
	import {
		getDefaultTabValue,
		getTabValueOrigin,
		isTabDisabled,
		useTabSelection
	} from './tabbar.selection.svelte.js';
	import { useTabbarTheme } from './tabbar.theme.js';
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import { useOverflowObserver } from '$lib/utils/useOverflowObserver.svelte.js';
	import {
		measureIndicatorBox,
		useSlidingIndicator
	} from '$lib/utils/useSlidingIndicator.svelte.js';
	import { untrack, type Snippet } from 'svelte';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';

	let {
		ref = $bindable(null),
		items,
		defaultValue,
		value = $bindable(),
		id: customId,
		label,
		controlsPanels = false,
		onValueChange,
		activateOnFocus = true,
		size = 'normal',
		orientation = 'horizontal',
		color,
		alignment = 'start',
		position = 'top',
		variant = 'underline',
		class: className = '',
		theme,
		fullWidth = false,
		scrollFade = true,
		indicatorKey,
		...attachments
	}: TabbarProps = $props();
	const origin = untrack(() => getTabValueOrigin(value, defaultValue));
	const valueState = createBindableValue(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue ?? getDefaultTabValue(items)
	);

	const generatedId = $props.id();
	const id = $derived(customId ?? generatedId);
	const classes = $derived(useTabbarTheme(theme));
	const resolvedColor = $derived(useDefaultColor(color));
	const tabValues = $derived(items.map(getTabValue));
	// Removing or disabling the selected tab moves the selection to an enabled one, written back
	// and reported; a value the parent set that names no enabled tab is shown as it is.
	const selection = useTabSelection({
		items: () => items,
		value: () => valueState.value,
		origin,
		onFallback: (next, { reason }) => {
			valueState.value = next;
			if (reason) onValueChange?.({ value: next, reason });
		}
	});
	/** Index of the active tab; -1 when no tab is selected. */
	const selectedIndex = $derived(selection.index);
	const tabId = (index: number) => `${id}-tab-${index}`;
	const panelId = (index: number) =>
		typeof controlsPanels === 'function'
			? controlsPanels(index)
			: controlsPanels
				? `${id}-panel-${index}`
				: undefined;
	// Every path into a selection (click, focus-follows-selection, menu entry) lands here, so a
	// disabled tab can never be selected even when a key reaches it while it holds DOM focus.
	const select = (index: number) => {
		if (selectedIndex === index || isTabDisabled(items[index])) return;
		const next = tabValues[index];
		valueState.value = next;
		onValueChange?.({ value: next, reason: 'user' });
	};

	type NormalizedTab = {
		label: string | Snippet;
		prefix?: Snippet;
		suffix?: Snippet;
		href?: string;
		disabled: boolean;
		target?: string;
		rel?: string;
		menu?: string[];
		onSelect?: (menuIndex: number) => void;
	};

	// Normalize tab items to always work with objects
	const normalizedTabs = $derived(
		items.map((tab): NormalizedTab =>
			typeof tab === 'string'
				? { label: tab, prefix: undefined, suffix: undefined, href: undefined, disabled: false }
				: {
						label: tab.label,
						prefix: tab.prefix,
						suffix: tab.suffix,
						href: safeHref(tab.href),
						disabled: tab.disabled ?? false,
						target: tab.target,
						rel: tab.rel,
						menu: tab.menu,
						onSelect: tab.onSelect
					}
		)
	);

	// Selected entry per menu tab (index into tab.menu). The trigger shows the
	// selected entry's label; until one is picked it shows the tab's own label.
	let menuSelections = $state<Record<number, number>>({});
	const overflow = useOverflowObserver({
		axis: () => (orientation === 'horizontal' ? 'x' : 'y'),
		selector: '[role="tab"]'
	});
	const isOverflowing = $derived(overflow.overflowing);
	const scrollFadeAxis = $derived(
		scrollFade && isOverflowing ? (orientation === 'horizontal' ? 'x' : 'y') : 'none'
	);

	const selectMenuEntry = (index: number, tab: NormalizedTab, menuIndex: number) => {
		menuSelections[index] = menuIndex;
		select(index);
		tab.onSelect?.(menuIndex);
		navigation.focusItem(index);
	};

	const menuItemsFor = (index: number, tab: NormalizedTab) =>
		(tab.menu ?? []).map((label, menuIndex) => ({
			type: 'option' as const,
			title: label,
			suffix: menuSelections[index] === menuIndex ? checkIcon : undefined,
			onclick: () => selectMenuEntry(index, tab, menuIndex)
		}));

	// Navigation hook for keyboard support
	const navigation = useNavigation({
		orientation: () => orientation,
		loop: true,
		id: generatedId,
		enableHoverFocus: false,
		onKeyboardMove: (index) => {
			// Selection follows arrow keys, Home and End (never pointer focus from a click, so a
			// modified link click cannot select on mousedown). Menu tabs and links that open
			// elsewhere (`target="_blank"`) never activate by focus alone; with
			// `activateOnFocus={false}` no tab activates by focus.
			const tab = normalizedTabs[index];
			if (
				activateOnFocus &&
				index !== selectedIndex &&
				tab &&
				!tab.menu &&
				!(tab.href && targetOpensElsewhere(tab.target))
			) {
				select(index);
			}
		},
		defaultFocusedIndex: () => (selectedIndex >= 0 ? selectedIndex : null),
		renderedItems: () => ({
			count: normalizedTabs.length,
			isUnfocusable: (index) => normalizedTabs[index]?.disabled ?? true
		})
	});

	function handleTabClick(event: MouseEvent, index: number, tab: NormalizedTab) {
		if (tab.disabled) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		// A link click that opens elsewhere (Cmd/Ctrl/Shift/Alt+click, middle click,
		// `target="_blank"`, `download`) or was already prevented leaves this page's selection and
		// indicator alone without interfering with native browser behaviour.
		if (tab.href && linkClickStaysOnPage(event, { target: tab.target })) return;
		select(index);
		if (!tab.href) navigation.focusItem(index);
	}

	// Enter on an anchor already dispatches a click; Space does not, so a link tab selects on it
	// here (and keeps the page from scrolling), matching button tabs.
	function handleTabKeydown(event: KeyboardEvent, index: number, tab: NormalizedTab) {
		if (
			event.key !== ' ' ||
			!tab.href ||
			tab.disabled ||
			event.defaultPrevented ||
			event.metaKey ||
			event.ctrlKey ||
			event.altKey ||
			event.shiftKey ||
			targetOpensElsewhere(tab.target)
		) {
			return;
		}
		event.preventDefault();
		select(index);
	}

	const direction = getI18nDirection();
	const indicator = useSlidingIndicator({
		activeIndex: () => selectedIndex,
		continuityKey: () =>
			indicatorKey && JSON.stringify([indicatorKey, variant, position, orientation]),
		observe: () => [
			items,
			// A page that turns to the other writing direction moves every item and resizes none.
			direction?.(),
			indicatorKey,
			size,
			variant,
			position,
			orientation,
			alignment,
			fullWidth,
			// A menu selection swaps the trigger label, changing the tab's width.
			Object.values(menuSelections)
		],
		getStyle: (element) => {
			const { x, y, width, height } = measureIndicatorBox(element);

			if (variant === 'pill') {
				return `transform:translate(${x}px, ${y}px);width:${width}px;height:${height}px`;
			}
			// The underline's thickness is the theme's `tabs.indicatorSize`, 2px unset.
			const size = 'var(--tabs-indicator-size,2px)';
			if (position === 'bottom') {
				return `transform:translate(${x}px, ${y}px);width:${width}px;height:${size}`;
			}
			if (position === 'left') {
				return `transform:translate(calc(${x + width}px - ${size}), ${y}px);width:${size};height:${height}px`;
			}
			if (position === 'right') {
				return `transform:translate(${x}px, ${y}px);width:${size};height:${height}px`;
			}
			return `transform:translate(${x}px, calc(${y + height}px - ${size}));width:${width}px;height:${size}`;
		}
	});
</script>

<div
	bind:this={ref}
	data-slot="tabbar"
	data-overflowing={isOverflowing ? 'true' : 'false'}
	data-scroll-fade={scrollFadeAxis === 'none' ? undefined : scrollFadeAxis}
	class={classes.root({
		orientation,
		alignment,
		size,
		variant,
		className,
		fullWidth,
		scrollFade: scrollFadeAxis
	})}
	{id}
	role="tablist"
	aria-label={label}
	aria-orientation={orientation}
	data-sliding={indicator.isSliding || undefined}
	{@attach overflow.attachment}
	{@attach navigation.containerReference}
	{@attach indicator.containerReference}
	{...attachments}
>
	{#if indicator.isHydrated}
		<!-- Measured, animated indicator (client only). -->
		<div
			data-slot="tabbar-indicator"
			{@attach indicator.indicatorReference}
			class={classes.indicator({ variant })}
			style={indicator.style}
			data-color={resolvedColor}
			data-ready={indicator.isReady ? 'true' : 'false'}
			hidden={!indicator.isVisible}
			aria-hidden="true"
		></div>
	{/if}
	{#each normalizedTabs as tab, index (index)}
		{@const isActive = selectedIndex === index}
		{@const isFocused = navigation.focusedIndex === index}
		{@const elementType = tab.href ? 'a' : 'button'}

		{#if tab.menu}
			{#snippet menuHeader()}
				{#if typeof tab.label === 'string'}
					<span class="text-neutral/50 px-2 py-1 text-sm">{tab.label}</span>
				{/if}
			{/snippet}
			<PopupMenu
				{size}
				position="bottom-start"
				menu={{ items: menuItemsFor(index, tab), header: menuHeader, size }}
			>
				{#snippet trigger(popover)}
					<button
						data-slot="tabbar-tab"
						type="button"
						role="tab"
						id={tabId(index)}
						aria-selected={isActive}
						aria-controls={panelId(index)}
						aria-disabled={tab.disabled}
						disabled={tab.disabled}
						{...popover.triggerAttributes}
						tabindex={navigation.tabIndexAt(index)}
						data-color={resolvedColor}
						data-active={isActive ? 'true' : 'false'}
						data-focused={isFocused ? 'true' : 'false'}
						data-orientation={orientation}
						class={classes.tab({
							size,
							color: resolvedColor,
							active: isActive,
							focused: isFocused,
							disabled: tab.disabled,
							orientation,
							position,
							variant,
							fullWidth
						})}
						onclick={() => !tab.disabled && popover.toggle()}
						{@attach popover.reference}
						{@attach navigation.itemReference}
						{@attach indicator.itemReference(index)}
					>
						{#if !indicator.isHydrated && isActive}
							<span
								data-slot="tabbar-indicator"
								class={classes.staticIndicator({ variant, position })}
								aria-hidden="true"
							></span>
						{/if}
						<Slot render={tab.prefix} class={classes.prefix({ size })} />

						{#if menuSelections[index] != null}
							{tab.menu?.[menuSelections[index]]}
						{:else if typeof tab.label === 'string'}
							{tab.label}
						{:else}
							<Slot render={tab.label} />
						{/if}

						<Slot
							render={popover.isOpen ? caretUpIcon : caretDownIcon}
							class={classes.suffix({ size })}
						/>
					</button>
				{/snippet}
			</PopupMenu>
		{:else}
			<svelte:element
				this={elementType}
				data-slot="tabbar-tab"
				role="tab"
				id={tabId(index)}
				aria-selected={isActive}
				aria-controls={panelId(index)}
				aria-disabled={tab.disabled}
				disabled={!tab.href && tab.disabled ? true : undefined}
				href={tab.disabled ? undefined : tab.href}
				target={tab.target}
				tabindex={navigation.tabIndexAt(index)}
				rel={tab.rel}
				data-color={resolvedColor}
				data-active={isActive ? 'true' : 'false'}
				data-focused={isFocused ? 'true' : 'false'}
				data-orientation={orientation}
				class={classes.tab({
					size,
					color: resolvedColor,
					active: isActive,
					focused: isFocused,
					disabled: tab.disabled,
					orientation,
					position,
					variant,
					fullWidth
				})}
				onclick={(event: MouseEvent) => handleTabClick(event, index, tab)}
				onkeydown={(event: KeyboardEvent) => handleTabKeydown(event, index, tab)}
				{@attach navigation.itemReference}
				{@attach indicator.itemReference(index)}
			>
				{#if !indicator.isHydrated && isActive}
					<!-- CSS-only indicator for SSR / pre-hydration, positioned by layout. -->
					<span
						data-slot="tabbar-indicator"
						class={classes.staticIndicator({ variant, position })}
						aria-hidden="true"
					></span>
				{/if}
				<Slot render={tab.prefix} class={classes.prefix({ size })} />

				{#if typeof tab.label === 'string'}
					{tab.label}
				{:else}
					<Slot render={tab.label} />
				{/if}

				<Slot render={tab.suffix} class={classes.suffix({ size })} />
			</svelte:element>
		{/if}
	{/each}
</div>
