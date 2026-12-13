<script lang="ts">
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { safeHref } from '$lib/utils/safeHref.js';
	import Slot from '../Slot/Slot.svelte';
	import type { MenuOptionProps } from './menuOption.props.js';
	import { useMenuOptionTheme } from './menuOption.theme.js';

	let {
		color = 'neutral',
		size = 'normal',
		density: densityProp,
		class: className = '',
		onclick,
		onpointerenter,
		onpointerleave,
		href,
		target,
		rel,
		as,
		role,
		highlighted,
		selected,
		active = false,
		disabled = false,
		closeOnClick = true,
		textValue,
		title,
		description,
		children,
		prefix,
		suffix,
		attrs,
		theme,
		...attachments
	}: MenuOptionProps = $props();

	const density = $derived(useDefaultDensity(densityProp));

	const classes = $derived(useMenuOptionTheme(theme));

	// Determine element type: custom 'as', link if href, button if interactive, otherwise div
	const link = $derived(safeHref(href));
	const elementType = $derived(as || (link ? 'a' : 'button'));

	// Explicit role wins (the listbox family passes 'option'); otherwise derive from the element.
	const resolvedRole = $derived(
		role ?? (elementType === 'button' ? 'button' : elementType === 'a' ? 'link' : 'menuitem')
	);

	const dynamicAttrs = $derived.by(() => {
		const hasDynamic =
			closeOnClick === false || highlighted !== undefined || selected !== undefined || disabled;
		if (!hasDynamic) return attrs;
		const out: Record<string, unknown> = attrs ? { ...attrs } : {};
		if (closeOnClick === false) out['data-menu-keep-open'] = 'true';
		if (highlighted !== undefined) out['data-highlighted'] = highlighted ? 'true' : undefined;
		if (selected !== undefined) {
			if (
				resolvedRole === 'menuitemcheckbox' ||
				resolvedRole === 'menuitemradio' ||
				resolvedRole === 'checkbox' ||
				resolvedRole === 'radio' ||
				resolvedRole === 'switch'
			) {
				out['aria-checked'] = selected;
			} else {
				out['aria-selected'] = selected;
			}
			out['data-selected'] = selected || undefined;
		}
		if (disabled) {
			out['aria-disabled'] = true;
			out['data-disabled'] = '';
			out.onclick = handleClick;
			if (elementType === 'button') out.disabled = true;
			else if (elementType === 'a') {
				out.tabindex = -1;
				out.href = undefined;
			}
		}
		return out;
	});

	function handleClick(event: MouseEvent) {
		if (disabled) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}

		onclick?.(event);
	}
</script>

<svelte:element
	this={elementType}
	type={elementType === 'button' ? 'button' : undefined}
	role={resolvedRole}
	href={elementType === 'a' && disabled ? undefined : link}
	{target}
	{rel}
	data-color={color}
	data-size={size}
	data-density={density}
	data-typeahead={textValue}
	onclick={disabled || onclick ? handleClick : undefined}
	onpointerenter={disabled ? undefined : onpointerenter}
	onpointerleave={disabled ? undefined : onpointerleave}
	class={classes.root({
		color,
		size,
		density,
		disabled,
		highlighted,
		active,
		className
	})}
	{...dynamicAttrs}
	{...attachments}
>
	{#if prefix}
		<Slot
			render={prefix}
			class={classes.prefix({ size, align: title && description ? 'start' : 'center' })}
		/>
	{/if}

	{#if children}
		{#if typeof children === 'string'}{children}{:else}{@render children()}{/if}
	{:else if title || description}
		<div class={classes.content({ density })}>
			{#if title}
				<div class="{classes.title({ size })} leading-none">
					{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
				</div>
			{/if}
			{#if description}
				<div class={classes.description({ size })}>
					{#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
				</div>
			{/if}
		</div>
	{/if}

	{#if suffix}
		<Slot render={suffix} class={classes.suffix({ size })} />
	{/if}
</svelte:element>
