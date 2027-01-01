<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { notifications: en.notifications };
</script>

<script lang="ts">
	import { on } from 'svelte/events';
	import { hasShortcutModifier } from '$lib/utils/useKeyDown.svelte.js';
	import { useSafeArea } from '$lib/utils/safeArea.svelte.js';
	// The toaster state class is imported under another name: the emitted declaration of this component declares
	// `Toaster` itself, and an import of the same name conflicts with it.
	import { Toaster as ToasterState, type ToasterProps } from './toast.state.svelte.js';
	import Toast from './Toast.svelte';
	import { useToastTheme } from './toast.theme.js';
	let {
		theme,
		collapseHorizontalAxis = { xs: false, sm: true, md: false },
		expand = false,
		visibleToasts = 4,
		gap = 10,
		offset = 20,
		direction,
		position = 'bottom-center',
		perspectiveAmount = 15,
		size,
		closeOnClick = false,
		swipeToDismiss = true,
		showCloseIcon = true,
		duration = 4000,
		dismissible = true,
		richColors = false,
		progress = false,
		prefix,
		suffix,
		closeIcon,
		transition
	}: ToasterProps = $props();

	const t = $derived(useScopedI18n(I18N));

	const toaster = new ToasterState({
		get collapseHorizontalAxis() {
			return collapseHorizontalAxis;
		},
		get expand() {
			return expand;
		},
		get visibleToasts() {
			return visibleToasts;
		},
		get gap() {
			return gap;
		},
		get offset() {
			return offset;
		},
		get direction() {
			return direction;
		},
		get position() {
			return position;
		},
		get perspectiveAmount() {
			return perspectiveAmount;
		},
		get size() {
			return size;
		},
		get closeOnClick() {
			return closeOnClick;
		},
		get swipeToDismiss() {
			return swipeToDismiss;
		},
		get showCloseIcon() {
			return showCloseIcon;
		},
		get duration() {
			return duration;
		},
		get dismissible() {
			return dismissible;
		},
		get richColors() {
			return richColors;
		},
		get progress() {
			return progress;
		},
		get prefix() {
			return prefix;
		},
		get suffix() {
			return suffix;
		},
		get closeIcon() {
			return closeIcon;
		},
		get transition() {
			return transition;
		},
		get motion() {
			return theme?.motion;
		}
	});

	const setPolygon = useSafeArea({
		isActive: () => !!toaster.hovering,
		offset: 30,
		callback: () => toaster.setHovering(null)
	});

	const classes = $derived(useToastTheme(theme));
	// F6 focuses the notification region from anywhere (Sonner's convention).
	$effect(() =>
		on(window, 'keydown', (event) => {
			if (event.key !== 'F6' || event.shiftKey || hasShortcutModifier(event)) return;
			if (event.defaultPrevented) return;
			event.preventDefault();
			event.stopPropagation();
			toaster.focusRegion();
		})
	);
</script>

<!-- A landmark region (not a dialog), always rendered: it hosts the persistent live regions that
     announce toasts, which must exist before the first one. It is empty and click-through while no
     toast shows. `data-live-region` keeps it outside any modal's `inert` sweep. F6 jumps to it. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<section
	bind:this={toaster.element}
	tabIndex={-1}
	role="region"
	{...direction ? { dir: direction } : {}}
	aria-label={t.notifications}
	data-live-region
	data-open={toaster.isOpen ? '' : undefined}
	class={classes.toaster()}
	data-hovering={toaster.hovering}
	onfocusin={toaster.onRegionFocusIn}
	onfocusout={toaster.onRegionFocusOut}
	{@attach toaster.liveRegions.host}
>
	{#each toaster.toasts as toast (toast.id)}
		<Toast
			updateArea={() => setPolygon.updateAreas()}
			{@attach setPolygon.reference}
			{theme}
			{toast}
		/>
	{/each}
</section>
