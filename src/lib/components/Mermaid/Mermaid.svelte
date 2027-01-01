<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		downloadSvg: en.downloadSvg,
		fullscreen: en.fullscreen,
		mermaidDiagram: en.mermaidDiagram,
		zoomIn: en.zoomIn,
		zoomOut: en.zoomOut,
		zoomToFit: en.zoomToFit
	};

	/** Set by a diagram for what it holds, so the one in its dialog knows it is in full screen. */
	const INSIDE = Symbol('mermaid');
</script>

<script lang="ts">
	import { hasContext, setContext } from 'svelte';
	import Button from '../Button/Button.svelte';
	import Dialog from '../Dialog/Dialog.svelte';
	import { arrowsOutIcon } from '../Icons/arrowsOut.js';
	import { cornersOutIcon } from '../Icons/cornersOut.js';
	import { downloadSimpleIcon } from '../Icons/downloadSimple.js';
	import { magnifyingGlassMinusIcon } from '../Icons/magnifyingGlassMinus.js';
	import { magnifyingGlassPlusIcon } from '../Icons/magnifyingGlassPlus.js';
	import Skeleton from '../Skeleton/Skeleton.svelte';
	import type { MermaidProps } from './mermaid.props.js';
	import { MermaidState } from './mermaid.state.svelte.js';
	import { useMermaidTheme } from './mermaid.theme.js';
	// The component renders itself in its fullscreen dialog under another name: the emitted
	// declaration declares `Mermaid`, and a self-import of the same name conflicts with it.
	import MermaidSelf from './Mermaid.svelte';

	let {
		chart,
		config,
		images = true,
		controls = true,
		mouseWheelZoom = true,
		touchPan = false,
		errorForgiving = false,
		size = 'normal',
		onRender,
		onError,
		class: className,
		theme,
		...attachments
	}: MermaidProps = $props();

	const fullscreen = hasContext(INSIDE);
	setContext(INSIDE, true);

	const diagram = new MermaidState({
		fullscreen,
		get chart() {
			return chart;
		},
		get config() {
			return config;
		},
		get images() {
			return images;
		},
		get mouseWheelZoom() {
			return mouseWheelZoom;
		},
		get touchPan() {
			return touchPan;
		},
		get errorForgiving() {
			return errorForgiving;
		},
		get onRender() {
			return onRender;
		},
		get onError() {
			return onError;
		}
	});

	const classes = $derived(useMermaidTheme(theme));
	const t = $derived(useScopedI18n(I18N));

	// Resolve the granular control flags from the boolean-or-object prop.
	const has = (name: 'fit' | 'zoomIn' | 'zoomOut' | 'expand' | 'download') => {
		if (typeof controls === 'boolean') return controls;
		return controls[name] !== false;
	};
	const showBar = $derived(
		controls !== false &&
			(has('fit') || has('zoomIn') || has('zoomOut') || has('expand') || has('download'))
	);

	const buttonProps = {
		type: 'button' as const,
		variant: 'ghost' as const,
		color: 'neutral' as const,
		size: 'small' as const,
		squared: true
	};

	// Fullscreen is a `fullScreen` Dialog hosting a second instance of the same diagram
	// (own panzoom, wheel zoom without the hover dwell, single-finger pan), so it gets
	// the layer stack, focus trap, scroll lock and Escape handling for free.
	let expanded = $state(false);
</script>

<div class={classes.root({ size, className })} {...attachments}>
	{#if showBar}
		<div class={classes.buttons()} data-panzoom-ignore>
			{#if has('fit')}
				<Button
					tool={false}
					{...buttonProps}
					label={t.zoomToFit}
					onclick={diagram.zoomToFit}
					prefix={cornersOutIcon}
				/>
			{/if}
			{#if has('zoomOut')}
				<Button
					tool={false}
					{...buttonProps}
					label={t.zoomOut}
					onclick={diagram.zoomOut}
					prefix={magnifyingGlassMinusIcon}
				/>
			{/if}
			{#if has('zoomIn')}
				<Button
					tool={false}
					{...buttonProps}
					label={t.zoomIn}
					onclick={diagram.zoomIn}
					prefix={magnifyingGlassPlusIcon}
				/>
			{/if}
			{#if has('expand')}
				<Button
					tool={false}
					{...buttonProps}
					label={t.fullscreen}
					onclick={() => (expanded = true)}
					prefix={arrowsOutIcon}
				/>
			{/if}
			{#if has('download')}
				<Button
					{...buttonProps}
					label={t.downloadSvg}
					onclick={() => diagram.downloadSvg()}
					prefix={downloadSimpleIcon}
				/>
			{/if}
		</div>
	{/if}

	<div class={classes.container()}>
		<!-- Hide the empty host from AT while loading/error/empty so it isn't announced
		     as a phantom "Mermaid diagram" image next to the skeleton or alert. -->
		<svg
			class={classes.svg()}
			{@attach diagram.svgAttachment}
			role="img"
			aria-label={t.mermaidDiagram}
			aria-busy={diagram.loading}
			aria-hidden={diagram.loading || !!diagram.error || !chart?.trim() ? 'true' : undefined}
		></svg>
	</div>

	{#if diagram.error}
		<div class={classes.error()} role="alert" aria-live="assertive">
			{diagram.error.message}
		</div>
	{:else if diagram.loading}
		<Skeleton class={classes.skeleton()} />
	{/if}
</div>

{#if has('expand')}
	<Dialog type="fullScreen" bind:open={expanded} closable title={t.mermaidDiagram}>
		<MermaidSelf
			{chart}
			{config}
			{errorForgiving}
			{images}
			mouseWheelZoom
			touchPan
			controls={{
				fit: has('fit'),
				zoomIn: has('zoomIn'),
				zoomOut: has('zoomOut'),
				download: has('download'),
				expand: false
			}}
			{theme}
			class="min-h-0 flex-1"
		/>
	</Dialog>
{/if}
