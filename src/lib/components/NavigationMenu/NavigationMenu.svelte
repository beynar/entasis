<script lang="ts" generics="Value extends string = string">
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import type { Attachment } from 'svelte/attachments';
	import Button from '../Button/Button.svelte';
	import { useDefaultColor, useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { composeHandlers } from '$lib/utils/handlers.js';
	import {
		openStateAttributes,
		transitionStatusAttributes,
		presence
	} from '$lib/utils/stateAttributes.js';
	import Stepper from '../Stepper/Stepper.svelte';
	import NavigationMenuContent from './NavigationMenuContent.svelte';
	import NavigationMenuTrigger from './NavigationMenuTrigger.svelte';
	import type { NavigationMenuProps } from './navigationMenu.props.js';
	import {
		setNavigationMenuState,
		useNavigationMenuState,
		type NavigationMenuState
	} from './navigationMenu.state.svelte.js';
	import { useNavigationMenuTheme } from './navigationMenu.theme.js';

	let {
		items,
		label,
		ref = $bindable(null),
		value = $bindable(),
		defaultValue = null,
		onValueChange,
		openOnHover = true,
		delay = 50,
		closeDelay = 100,
		keepMounted = false,
		onAfterOpen,
		onAfterClose,
		size = 'normal',
		density: densityProp,
		color,
		dir,
		transition,
		class: className = '',
		theme,
		tool,
		...attachments
	}: NavigationMenuProps<Value> = $props();

	const density = $derived(useDefaultDensity(densityProp));

	const id = $props.id();
	const classes = $derived(useNavigationMenuTheme(theme));
	const resolvedColor = $derived(useDefaultColor(color));

	const valueState = createBindableValue<Value | null>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);

	const menu = useNavigationMenuState<Value>({
		id,
		items: () => items,
		value: () => valueState.value,
		setValue: (next) => {
			valueState.value = next;
		},
		onValueChange: () => onValueChange,
		openOnHover: () => openOnHover,
		delay: () => delay,
		closeDelay: () => closeDelay,
		keepMounted: () => keepMounted,
		dir: () => dir,
		transition: () => transition,
		motion: () => theme?.motion,
		onAfterOpen: () => onAfterOpen,
		onAfterClose: () => onAfterClose
	});
	setNavigationMenuState(menu as unknown as NavigationMenuState<string>);

	// The current page: `aria-current` is not a Button prop, so it is written on the element.
	const ariaCurrent =
		(current: boolean): Attachment<HTMLElement> =>
		(node) => {
			if (!current) return;
			node.setAttribute('aria-current', 'page');
			return () => node.removeAttribute('aria-current');
		};

	// Keys that matter for a stable list: panels by value, links by position.
	const itemKey = (item: (typeof items)[number], index: number) =>
		item.type === 'panel' ? `panel:${item.value}` : `link:${index}`;

	useWebMCPExposure(() => import('./navigationMenu.webmcp.js'), {
		get tool() {
			return tool;
		},
		// Out of agents' reach while it sits in a `data-webmcp-off` zone.
		get root() {
			return ref;
		},
		get items() {
			return items;
		}
	});
</script>

<nav
	bind:this={ref}
	aria-label={label}
	{dir}
	data-color={resolvedColor}
	data-size={size}
	data-density={density}
	{...openStateAttributes(menu.isOpen)}
	class={classes.root({ size, className })}
	onfocusout={menu.handleFocusOut}
	{@attach menu.root}
	{...attachments}
>
	<ul class={classes.list({ size })} {@attach menu.list}>
		{#each items as item, index (itemKey(item, index))}
			<li class={classes.item()}>
				{#if item.type === 'panel'}
					<NavigationMenuTrigger {item} {size} color={resolvedColor} {classes} />
				{:else}
					{@const link = item}
					<Button
						tool={false}
						href={link.href}
						target={link.target}
						rel={link.rel}
						variant="ghost"
						{size}
						color={resolvedColor}
						disabled={link.disabled}
						label={link.iconOnly && typeof link.label === 'string' ? link.label : undefined}
						prefix={link.prefix}
						children={link.iconOnly ? undefined : link.label}
						data-slot="navigation-menu-link"
						data-selected={presence(link.active)}
						data-disabled={presence(link.disabled)}
						class={classes.link({ active: !!link.active })}
						onclick={composeHandlers(link.onclick, menu.pressLink)}
						{@attach ariaCurrent(!!link.active)}
					/>
				{/if}
			</li>
		{/each}
	</ul>

	{#if menu.rendered}
		<div
			{@attach menu.viewport}
			hidden={!menu.visible}
			data-side="bottom"
			data-align="start"
			{...openStateAttributes(menu.isOpen)}
			class={classes.viewport({ switching: menu.activationDirection !== null })}
			style:top="var(--navigation-menu-anchor-bottom, 100%)"
			style:z-index={menu.layer.zIndex}
			style:translate={menu.direction === 'rtl'
				? 'clamp(var(--navigation-menu-min-x), calc(var(--navigation-menu-anchor-end) - 100%), calc(var(--navigation-menu-max-x) - 100%))'
				: 'clamp(var(--navigation-menu-min-x), var(--navigation-menu-anchor-start), calc(var(--navigation-menu-max-x) - 100%))'}
		>
			<div
				{@attach menu.popup}
				data-side="bottom"
				data-align="start"
				{...openStateAttributes(menu.isOpen)}
				{...transitionStatusAttributes(menu.status)}
				class={classes.popup({ density })}
			>
				<!-- From one panel to the next the popup stays: a Stepper slides from the old panel to
				     the new one and tweens the popup's width and height, while the popup glides to the
				     new trigger. Each panel keeps its own width. -->
				<Stepper
					items={menu.panels}
					value={menu.panelIndex(menu.displayValue)}
					fit="content"
					mount={keepMounted ? 'eager' : 'lazy'}
					panelRole={null}
					panelAriaLabelledby={false}
					panelId={(index) => menu.panelId(menu.panels[index].value)}
					transition={menu.panelTransition}
					class={classes.stage()}
				>
					{#snippet children({ item: panel })}
						{@const active = panel.value === menu.displayValue && menu.isOpen}
						<div
							data-activation-direction={active
								? (menu.activationDirection ?? undefined)
								: undefined}
							{...openStateAttributes(active)}
							class={classes.panel({ density })}
							{@attach menu.panel(panel.value)}
						>
							<NavigationMenuContent item={panel} {size} {density} {classes} />
						</div>
					{/snippet}
				</Stepper>
			</div>
		</div>
	{/if}
</nav>
