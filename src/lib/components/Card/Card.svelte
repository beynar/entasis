<script lang="ts">
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { safeHref } from '$lib/utils/safeHref.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { POPUP_CONTROL } from '$lib/utils/trigger.js';
	import Slot from '../Slot/Slot.svelte';
	import Button from '../Button/Button.svelte';
	import type { CardProps, CardActionSlot } from './card.props.js';
	import type { ButtonProps } from '../Button/button.props.js';
	import { useCardTheme } from './card.theme.js';

	let {
		ref = $bindable(),
		class: className,
		disabled = false,
		color = 'neutral',
		variant = 'solid',
		elevation = 1,
		size = 'normal',
		density: densityProp,
		href,
		target,
		rel,
		onclick = null,
		onpointerenter = null,
		onpointerleave = null,
		showBorders = false,
		theme,
		cover,
		header,
		media,
		title,
		description,
		action,
		content,
		footer,
		children,
		...attachments
	}: CardProps = $props();

	const density = $derived(useDefaultDensity(densityProp));

	const classes = $derived(useCardTheme(theme));

	const hasHeader = $derived(!!(header || media || title || description || action));
	const hasMedia = $derived(!!media);
	const hasContent = $derived(!!(content || children));
	const hasFooter = $derived(!!footer);
	const hasHeaderBorder = $derived(showBorders && hasHeader && hasContent);
	const hasFooterBorder = $derived(showBorders && hasFooter && (hasHeader || hasContent));
	const hasAction = $derived(!!action);

	const link = $derived(safeHref(href));
	const element = $derived(link ? 'a' : 'div');
	const role = $derived(link ? 'link' : onclick ? 'button' : undefined);
	const clickable = $derived(!disabled && (!!link || !!onclick));

	// Interactive descendants (footer buttons, the header action, links, form
	// controls…) must keep working inside a clickable card: a click on them must
	// not ALSO trigger the card's own click handler / navigation.
	const INTERACTIVE_SELECTOR = `${POPUP_CONTROL}, label, audio[controls], video[controls], [role="radio"], [role="slider"], [role="spinbutton"], [role="textbox"], [role="searchbox"], [contenteditable=""], [contenteditable="true" i], [contenteditable="plaintext-only" i]`;

	const hitsInnerInteractive = (event: Event): boolean => {
		for (const node of event.composedPath()) {
			if (node === event.currentTarget) break;
			if (node instanceof Element && node.matches(INTERACTIVE_SELECTOR)) return true;
		}
		return false;
	};

	const handleClick = (event: MouseEvent) => {
		if (disabled) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		if (event.defaultPrevented) return;
		if (hitsInnerInteractive(event)) {
			// Inner control owns this click; on link cards also stop the navigation.
			if (link) event.preventDefault();
			return;
		}
		onclick?.(event);
	};
	// A role="button" div is not keyboard-operable by itself: make it focusable
	// and activate on Enter/Space like a real button (links handle their own).
	// Only when the card itself is focused — keystrokes on inner controls bubble
	// here too and must not re-trigger the card.
	const handleKeydown = (event: KeyboardEvent) => {
		if (link || !onclick || disabled || event.defaultPrevented || isCompositionKey(event)) return;
		if (event.target !== event.currentTarget) return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			if (event.currentTarget instanceof HTMLElement) event.currentTarget.click();
		}
	};
	const handleEnter = (event: PointerEvent) => {
		if (!disabled) onpointerenter?.(event);
	};
	const handleLeave = (event: PointerEvent) => {
		if (!disabled) onpointerleave?.(event);
	};

	const isButtonProps = (value: CardActionSlot | undefined): value is Omit<ButtonProps, 'as'> => {
		if (!value) return false;
		// Snippets are functions, strings are strings
		if (typeof value === 'function' || typeof value === 'string') return false;
		// Objects with Button-like properties are ButtonProps
		return typeof value === 'object' && value !== null;
	};
</script>

<svelte:element
	this={element}
	bind:this={ref}
	data-slot="card"
	data-color={color}
	data-size={size}
	data-density={density}
	data-variant={variant}
	data-elevation={elevation}
	data-clickable={clickable}
	href={link && !disabled ? link : undefined}
	{target}
	{rel}
	{role}
	tabindex={link ? (disabled ? -1 : undefined) : onclick && !disabled ? 0 : undefined}
	class={classes.root({
		color,
		variant,
		size,
		density,
		clickable,
		disabled,
		elevation,
		hasCover: !!cover,
		className
	})}
	onclick={handleClick}
	onkeydown={handleKeydown}
	onpointerenter={handleEnter}
	onpointerleave={handleLeave}
	aria-disabled={disabled || undefined}
	{...attachments}
>
	<Slot render={cover} class={classes.cover()} />

	<Slot
		renderIf={hasHeader}
		render={header}
		attrs={{
			'data-color': color
		}}
		class={classes.header({ density, hasAction, hasMedia, hasBorder: hasHeaderBorder, variant })}
	>
		<Slot render={media} class={classes.media({ twoLines: !!(title && description) })} />
		<Slot render={title} class={classes.title({ size, variant, hasMedia })} />
		<Slot render={description} class={classes.description({ size, variant, hasMedia })} />

		{#if action}
			{#if isButtonProps(action)}
				{@const actionClass = classes.action({ hasMedia, class: action.class })}
				{@const actionWithoutClass = { ...action, class: undefined }}
				<Button size="small" variant="ghost" {...actionWithoutClass} class={actionClass} />
			{:else}
				<Slot render={action} class={classes.action({ hasMedia })} />
			{/if}
		{/if}
	</Slot>

	<Slot
		renderIf={hasContent}
		render={content}
		class={classes.content({ density, hasBorderBottom: false, hasBorderTop: false })}
	>
		<Slot render={children} />
	</Slot>

	<Slot render={footer} class={classes.footer({ density, hasBorder: hasFooterBorder })} />
</svelte:element>
