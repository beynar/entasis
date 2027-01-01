<script lang="ts" module>
	// Clicks are refused from the first instant; the spinner waits this long, so that a copy or a
	// cached answer never makes the button blink.
	const SPINNER_DELAY = 150;
</script>

<script lang="ts">
	import { BROWSER } from 'esm-env';
	import { safeHref } from '$lib/utils/safeHref.js';
	import type { Attachment } from 'svelte/attachments';
	import { lazySpinnerOverlay } from '$lib/attachments/spinnerOverlay.lazy.svelte.js';
	import type { ButtonInternalProps } from './button.props.js';
	import { useButtonTheme } from './button.theme.js';
	import { useDefaultColor } from '../Theme/theme.state.svelte.js';
	import {
		getModelContext,
		startExposure,
		useWebMCPConfig
	} from '$lib/utils/webmcp/webmcp.registry.js';

	let {
		loading: loadingProp,
		onclick = null,
		onpointerenter = null,
		onpointerleave = null,
		onclickcapture = null,
		href,
		squared,
		class: className,
		color,
		prefix,
		suffix,
		children,
		variant = 'solid',
		type,
		tabindex,
		size = 'normal',
		ref = $bindable(),
		fullWidth = false,
		disabled = false,
		focusableWhenDisabled = false,
		theme,
		rel,
		target,
		download,
		label,
		role,
		haspopup,
		expanded,
		controls,
		selected,
		pressed,
		'data-active': dataActive,
		'data-highlighted': dataHighlighted,
		'data-slot': dataSlot,
		tool,
		...attachments
	}: ButtonInternalProps = $props();

	// The work `onclick` started is running, and has lasted long enough to be shown.
	let working = false;
	let showsWork = $state(false);
	// Everything the template reads, in one derived: a page holds hundreds of buttons, and each
	// derived of its own costs every one of them.
	const view = $derived.by(() => {
		const link = safeHref(href);
		const isAnchor = !!link;
		const loading = loadingProp ?? showsWork;
		const inactive = disabled || loading;
		const resolvedColor = useDefaultColor(color);
		return {
			link,
			isAnchor,
			loading,
			inactive,
			resolvedColor,
			// Before hydration a native disabled submitter also blocks implicit submission with Enter.
			// Once the capture listener takes over, loading and opt-in disabled buttons can keep focus.
			nativeDisabled:
				!isAnchor &&
				((disabled && !focusableWhenDisabled) || (!BROWSER && inactive && type !== 'button')),
			// An inactive anchor drops its `href`: refusing the click from script cannot stop a middle
			// click (`auxclick` opens a new tab) or a click before hydration. Without `href` only a
			// tabindex keeps it focusable: a loading link keeps its place like a loading button, a
			// disabled one leaves the tab order unless it is `focusableWhenDisabled`.
			tabindex:
				isAnchor && disabled
					? focusableWhenDisabled
						? (tabindex ?? 0)
						: -1
					: isAnchor && loading
						? (tabindex ?? 0)
						: tabindex,
			// One set of variant values for every slot; the template reads `classes.x()`.
			classes: useButtonTheme(theme, {
				color: resolvedColor,
				squared: squared ?? (!children && !prefix !== !suffix),
				variant,
				size,
				loading,
				disabled,
				focusable: focusableWhenDisabled,
				fullWidth
			})
		};
	});

	// Enter and Space still dispatch `click` on a focusable loading button. A capture listener on
	// the element cancels that click before anything else sees it: listeners attached to the
	// button itself (`{@attach popover.trigger}`), Svelte's delegated `onclick` handlers, and a
	// router listening on <html>, which runs before them for content portaled outside the app
	// root. Cancelling it also stops a submit button from submitting and an anchor from
	// navigating. The listener is registered once and reads its state on each click.
	const refuseInactiveActivation: NonNullable<ButtonInternalProps['onclickcapture']> = (event) => {
		onclickcapture?.(event);
		if (!view.inactive && !working) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	};

	// Most buttons never load, so the overlay attaches from the first time this one does (it stays
	// attached afterwards, to fade out), and its code is fetched the first time any host loads.
	let hasLoaded = false;
	const loadingOverlay = () => {
		hasLoaded ||= view.loading;
		return hasLoaded ? lazySpinnerOverlay({ loading: view.loading, size }) : undefined;
	};

	// Unless the app holds `loading`, the button follows the promise its handler returns. Only a
	// real promise counts: reading `then` on a lazy query object would run the query.
	const handleClick: NonNullable<ButtonInternalProps['onclick']> = (event) => {
		const node = event.currentTarget;
		const result: unknown = onclick?.(event);
		if (loadingProp !== undefined || !(result instanceof Promise)) return;
		working = true;
		let timer: ReturnType<typeof setTimeout>;
		const showWork = () => {
			if (!node.isConnected) return;
			// Behind a modal its click opened, such as `confirmation()`, the button waits for a
			// person, not for work: the spinner starts once they have answered.
			if (node.closest('[inert]')) wait();
			else showsWork = true;
		};
		const wait = () => (timer = setTimeout(showWork, SPINNER_DELAY));
		wait();
		// `finally` hands a rejection on, so a failure the handler left alone is still reported.
		void result.finally(() => {
			clearTimeout(timer);
			working = showsWork = false;
		});
	};

	const webmcp = useWebMCPConfig();

	// It reads what decides that, so a button that gets disabled leaves the list; without the
	// option it stops at the first line.
	const offerToAgents: Attachment<HTMLElement> = (node) => {
		const options = webmcp.options;
		if (!options || tool === false || view.inactive || !getModelContext()) return;
		const button = {
			node,
			danger: view.resolvedColor === 'danger',
			tool: typeof tool === 'object' ? tool : undefined,
			webmcp: options,
			surface: webmcp.surface
		};
		return startExposure(
			() => import('./button.webmcp.js'),
			({ expose }) => expose(button)
		);
	};

	// One attachment for what most buttons never need: each `{@attach}` costs every button on the
	// page an effect of its own, even one that attaches nothing.
	const extras = (): Attachment<HTMLElement> | undefined => {
		const overlay = loadingOverlay();
		const offer = webmcp.options && tool !== false && !view.inactive ? offerToAgents : undefined;
		if (!overlay || !offer) return overlay ?? offer;
		return (node) => {
			const undo = [overlay(node), offer(node)];
			return () => undo.forEach((off) => off?.());
		};
	};

	// A focusable disabled button keeps its pointer events, so hover callbacks (a tooltip) still fire.
	const handlePointerEnter: NonNullable<ButtonInternalProps['onpointerenter']> = (event) => {
		if (!disabled || focusableWhenDisabled) onpointerenter?.(event);
	};

	const handlePointerLeave: NonNullable<ButtonInternalProps['onpointerleave']> = (event) => {
		if (!disabled || focusableWhenDisabled) onpointerleave?.(event);
	};
</script>

<svelte:element
	this={view.isAnchor ? 'a' : 'button'}
	aria-label={label}
	aria-haspopup={haspopup}
	aria-expanded={expanded}
	aria-controls={controls}
	aria-selected={selected}
	aria-pressed={pressed}
	aria-disabled={view.inactive && !view.nativeDisabled ? true : undefined}
	aria-busy={view.loading ? true : undefined}
	role={role ?? (view.isAnchor ? 'link' : 'button')}
	href={view.isAnchor && !view.inactive ? view.link : undefined}
	{rel}
	{target}
	{download}
	type={href && !view.link ? 'button' : type}
	tabindex={view.tabindex}
	bind:this={ref}
	data-active={dataActive}
	data-highlighted={dataHighlighted}
	data-slot={dataSlot}
	data-color={view.resolvedColor}
	disabled={view.nativeDisabled ? true : undefined}
	class={view.classes.root({ className })}
	onclickcapture={refuseInactiveActivation}
	{@attach extras()}
	onclick={onclick ? handleClick : undefined}
	onpointerenter={onpointerenter ? handlePointerEnter : undefined}
	onpointerleave={onpointerleave ? handlePointerLeave : undefined}
	{...attachments}
>
	<!-- Most buttons have neither: an absent prefix or suffix mounts nothing and resolves no class. -->
	{#if prefix}
		<span class={view.classes.prefix()}>
			{#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}
		</span>
	{/if}
	{#if typeof children === 'string'}{children}{:else if children}{@render children()}{/if}
	{#if suffix}
		<span class={view.classes.suffix()}>
			{#if typeof suffix === 'string'}{suffix}{:else}{@render suffix()}{/if}
		</span>
	{/if}
</svelte:element>
