<script lang="ts" module>
	import type { Attachment } from 'svelte/attachments';

	const POPOVER_I18N = { close: 'Close' } as const;
	// `fitTrigger` panels grow past the trigger only up to the size cap, and a trigger wider than
	// the cap keeps its own width (min-width would otherwise beat the class max-width silently).
	const FIT_TRIGGER_CAP = { small: '16rem', normal: '20rem', large: '24rem' } as const;

	type MobileSheetComponent = typeof import('./PopoverMobileSheet.svelte').default;
	let loadedMobileSheet: MobileSheetComponent | null = null;
	let loadingMobileSheet: Promise<MobileSheetComponent> | null = null;
	const loadMobileSheet = () =>
		(loadingMobileSheet ??= import('./PopoverMobileSheet.svelte').then(
			(mod) => (loadedMobileSheet = mod.default),
			(err) => {
				loadingMobileSheet = null;
				throw err;
			}
		));

	// A `topLayer` panel stays where it renders and is promoted to the browser's top layer, shown
	// before it is first placed (floating-ui then places it against the viewport). The attribute is
	// written with the call that shows it, so the panel is never hidden by `[popover]` meanwhile.
	const showInTopLayer: Attachment<HTMLElement> = (node) => {
		if (typeof node.showPopover !== 'function') return;
		node.setAttribute('popover', 'manual');
		node.showPopover();
		return () => {
			if (node.matches(':popover-open')) node.hidePopover();
			node.removeAttribute('popover');
		};
	};
</script>

<script lang="ts" generics="Payload = unknown">
	// Everything only an open popover renders: its session, the panel, the mobile sheet. A closed one
	// is its trigger and the state that answers it, and a page mounts dozens of those.
	import { BROWSER } from 'esm-env';
	import { onMount } from 'svelte';
	import type { PopoverProps } from './popover.props.js';
	import { arrowCurves } from './popover.geometry.js';
	import { usePopoverTheme } from './popover.theme.js';
	import type { PopoverState } from './popover.state.svelte.js';
	import { popoverEngine } from './popover.engine.svelte.js';
	import PopoverSession from './PopoverSession.svelte';
	import { fso } from '$lib/transitions/transition.js';
	import { portal } from '$lib/attachments/portal.js';
	import { getThemeScope, themeScopeVariables } from '../Theme/theme.scope.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	let {
		popover,
		children,
		size,
		transition,
		trigger,
		inline = false,
		topLayer = false,
		mobileSheet = false,
		mobileSheetSizeTransition = true,
		closeOnEscape = true,
		closeOnClickOutside = true,
		focusOnClose,
		dismissible = true,
		onDismissAttempt,
		label,
		labelledBy,
		theme,
		class: className,
		attachments
	}: Omit<PopoverProps<Payload>, 'open'> & {
		popover: PopoverState<Payload>;
		attachments: Record<string, unknown>;
	} = $props();

	const t = $derived(useScopedI18n(POPOVER_I18N));
	const arrowShape = $derived(popover.arrow === true ? 'triangle' : popover.arrow);

	const classes = $derived(usePopoverTheme(theme));

	// Wrapped so the lifecycle knows when the panel's transition plays (and when none does).
	// A morph moves its own layers: the transition only keeps the panel in the page meanwhile.
	const appear = fso();
	const panelTransition = popover.lifecycle.transition(((node, params) =>
		popover.isMorphing ? { duration: params.duration } : appear(node, params)) as typeof appear);

	// A local transition plays for a block that turns true, not for one already true when its
	// component is created: the panel waits for this component to have mounted.
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});
	const visible = $derived(
		popover.isOpen &&
			popover.contentsLoaded &&
			(inline ||
				popover.isMobileSheet ||
				(ready && popoverEngine.current && (popover.referenceElement || popover.externalRef)))
	);

	// Floating panels portal to the body layer, or stay in place in the top layer (`topLayer`);
	// inline ones stay in normal document flow.
	const maybePortal: Attachment<HTMLElement> = $derived(
		inline ? () => {} : topLayer ? showInTopLayer : portal()
	);
	// Out of the page, the panel no longer inherits the corners of the `<ThemeScope>` around it.
	const scope = getThemeScope();
	// The browser's `[popover]` styles the wrapper does not already reset (its overflow and colour).
	const topLayerClass = $derived(topLayer && !inline ? 'overflow-visible text-inherit' : undefined);

	// The sheet's Dialog has no title to name it by: the sheet's content names the dialog around it.
	const nameSheet: Attachment<HTMLElement> = (node) => {
		const dialog = node.closest('[role="dialog"]');
		if (!dialog || (!label && !labelledBy)) return;
		if (label) dialog.setAttribute('aria-label', label);
		if (labelledBy) dialog.setAttribute('aria-labelledby', labelledBy);
		return () => {
			dialog.removeAttribute('aria-label');
			dialog.removeAttribute('aria-labelledby');
		};
	};

	let MobileSheet = $state.raw<MobileSheetComponent | null>(loadedMobileSheet);
	if (loadedMobileSheet) popover.mobileSheetReady = true;
	if (BROWSER) {
		$effect(() => {
			if (!mobileSheet || !popover.isMobileSheet) return;
			if (MobileSheet) {
				popover.mobileSheetReady = true;
				return;
			}
			void loadMobileSheet().then(
				(Comp) => {
					MobileSheet = Comp;
					popover.mobileSheetReady = true;
				},
				() => {}
			);
		});
	}
</script>

{#if popover.sessionActive}
	<PopoverSession {popover} />
{/if}{#snippet floatingPanel()}
	<!-- The panel is a child of the wrapper, so it is never re-parented mid-transition (which would
	     break the intro). It carries the visuals, transform-origin, and animation. -->
	<div
		{@attach popover.panel}
		{...popover.panelAttributes}
		class={classes.popover({
			size: popover.computedSize,
			mode: popover.computedMode,
			arrow: !!arrowShape && popover.computedMode === 'floating',
			className
		})}
		style:transform-origin={popover.transformOrigin}
		style:min-width={popover.triggerWidth != null ? `${popover.triggerWidth}px` : undefined}
		style:width={popover.triggerWidth != null ? 'max-content' : undefined}
		style:max-width={popover.triggerWidth != null
			? `max(${FIT_TRIGGER_CAP[popover.computedSize]}, ${popover.triggerWidth}px)`
			: undefined}
		in:panelTransition={popover.computedTransition.in}
		out:panelTransition={popover.computedTransition.out}
		onintroend={popover.lifecycle.introEnd}
		onoutroend={popover.lifecycle.outroEnd}
	>
		{#if arrowShape && popover.computedMode === 'floating'}
			<div
				{@attach popover.arrowRef}
				aria-hidden="true"
				data-arrow={arrowShape}
				class={classes.arrow({ shape: arrowShape })}
			>
				{#if arrowShape !== 'triangle'}
					{@const curve = arrowCurves[arrowShape]}
					<!-- Paint the surface under the full stroke so a translucent outline
					     never doubles up with the panel's ring where the two curves meet. -->
					<svg viewBox="0 0 24 24" class="size-full" focusable="false">
						<path d={curve + 'V24H0Z'} stroke="currentColor" vector-effect="non-scaling-stroke" />
						<path d={curve + 'V24H0Z'} fill="var(--elevation-tint-3)" stroke="none" />
						<path d={curve} fill="none" vector-effect="non-scaling-stroke" />
					</svg>
				{/if}
			</div>
		{/if}
		{@render children?.(popover)}
		{#if popover.isModal && (closeOnEscape || closeOnClickOutside)}
			<!-- The page behind a modal panel is inert and its Escape and outside press are no use to
			     a screen reader's virtual cursor: a Close button at the end of the panel is. Out of
			     the Tab order, which the panel's own controls own. -->
			<button
				type="button"
				class="sr-only"
				tabindex="-1"
				data-autofocus-skip
				onclick={(event) => popover.close({ reason: 'close-press', event })}
			>
				{t.close}
			</button>
		{/if}
	</div>
{/snippet}{#if trigger && typeof trigger !== 'boolean' && popover.tabBridgeActive}
	<!-- A screen reader reads a portaled panel straight after its trigger when the trigger's
	     container owns it; the span is out of the layout and names no content of its own. -->
	<span class="sr-only" aria-owns={popover.id}></span>
{/if}{#if popover.isMobileSheet}
	{#if MobileSheet && popover.contentsLoaded}
		<MobileSheet
			{popover}
			{size}
			{transition}
			{closeOnEscape}
			{closeOnClickOutside}
			{focusOnClose}
			{dismissible}
			{onDismissAttempt}
			{mobileSheetSizeTransition}
			contentClass={classes.popover({
				size: popover.computedSize,
				mode: 'mobileSheet',
				className
			})}
			{nameSheet}
			{children}
			{attachments}
		/>
	{/if}
{:else if visible && popover.isDialogPopup}
	<!-- Dialog content sits in a <dialog>; a menu, listbox, tree or grid gets a plain wrapper
	     (below), so assistive technology does not announce an unnamed dialog around it. Two
	     branches of this one chain rather than a dynamic element: a nested block would stop the
	     panel's local transitions from playing. -->
	<dialog
		{@attach maybePortal}
		{@attach themeScopeVariables(scope)}
		{@attach popover.dialog}
		open={true}
		id={popover.id}
		class={classes.root({ mode: popover.computedMode, className: topLayerClass })}
		aria-label={label}
		aria-labelledby={labelledBy}
		aria-modal={popover.isModal ? 'true' : undefined}
		style:visibility={inline ? undefined : 'hidden'}
		style:z-index={inline ? undefined : popover.layer?.zIndex}
		{...attachments}
	>
		{@render floatingPanel()}
	</dialog>
{:else if visible}
	<div
		{@attach maybePortal}
		{@attach themeScopeVariables(scope)}
		{@attach popover.dialog}
		id={popover.id}
		class={classes.root({ mode: popover.computedMode, className: topLayerClass })}
		style:visibility={inline ? undefined : 'hidden'}
		style:z-index={inline ? undefined : popover.layer?.zIndex}
		{...attachments}
	>
		{@render floatingPanel()}
	</div>
{/if}
