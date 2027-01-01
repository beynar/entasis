<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { FILE_SIZE_I18N } from '$lib/utils/formatFileSize.js';

	const I18N = {
		...FILE_SIZE_I18N,
		aiFileStatusFailed: en.aiFileStatusFailed,
		aiFileStatusPending: en.aiFileStatusPending,
		aiFileStatusUploaded: en.aiFileStatusUploaded,
		aiFileStatusUploading: en.aiFileStatusUploading,
		remove: en.remove,
		retry: en.retry
	};
</script>

<script lang="ts">
	import Button from '../Button/Button.svelte';
	import { arrowClockwiseIcon } from '../Icons/arrowClockwise.js';
	import { xIcon } from '../Icons/x.js';
	import FileFormat from '../FileFormat/FileFormat.svelte';
	import Spinner from '../Spinner/Spinner.svelte';
	import type { AIFilePreviewProps, AIFilePreviewSource } from './aiFilePreview.props.js';
	import { useAIFilePreviewTheme } from './aiFilePreview.theme.js';
	import { formatFileSize } from '$lib/utils/formatFileSize.js';
	import { overflowTitle } from '$lib/utils/overflowTitle.js';

	let {
		ref = $bindable<HTMLDivElement | null>(null),
		file,
		name,
		previewUrl,
		status,
		error,
		onRemove,
		onRetry,
		class: className,
		theme,
		...attachments
	}: AIFilePreviewProps = $props();
	const t = $derived(useScopedI18n(I18N));

	let generatedPreviewUrl = $state<string>();
	const fileName = $derived(name ?? file.name);
	const fileType = $derived(file.type ?? '');
	const fileSize = $derived(file.size);
	const formattedSize = $derived(fileSize === undefined ? undefined : formatFileSize(fileSize, t));
	const statusLabels = $derived({
		pending: t.aiFileStatusPending,
		uploading: t.aiFileStatusUploading,
		uploaded: t.aiFileStatusUploaded,
		failed: t.aiFileStatusFailed
	});
	const configuredPreviewUrl = $derived(
		previewUrl ?? (isNativeFile(file) ? undefined : file.previewUrl)
	);
	const isImage = $derived(fileType.startsWith('image/'));
	const imageUrl = $derived(configuredPreviewUrl ?? generatedPreviewUrl);
	// An image the browser cannot decode, such as a HEIC photo outside Safari, falls back to its
	// format. The server may have rendered it, and its error can come before the page is hydrated.
	let brokenUrl = $state<string>();
	const checkLoaded = (image: HTMLImageElement) => {
		const url = image.src;
		if (image.complete) image.decode?.().catch(() => image.src === url && (brokenUrl = imageUrl));
	};
	const classes = $derived(useAIFilePreviewTheme(theme));

	$effect(() => {
		generatedPreviewUrl = undefined;
		if (
			configuredPreviewUrl ||
			!isImage ||
			!isNativeFile(file) ||
			typeof URL === 'undefined' ||
			typeof URL.createObjectURL !== 'function'
		) {
			return;
		}
		const objectUrl = URL.createObjectURL(file);
		generatedPreviewUrl = objectUrl;
		return () => URL.revokeObjectURL(objectUrl);
	});

	function isNativeFile(source: AIFilePreviewSource): source is File {
		return typeof File !== 'undefined' && source instanceof File;
	}
</script>

<div
	bind:this={ref}
	data-slot="ai-file-preview"
	data-status={status}
	class={classes.root({ className, status })}
	{...attachments}
>
	{#if imageUrl && isImage && imageUrl !== brokenUrl}
		<img
			src={imageUrl}
			alt=""
			class={classes.preview()}
			onerror={() => (brokenUrl = imageUrl)}
			{@attach checkLoaded}
		/>
	{:else}
		<div class={classes.fallback()}>
			<FileFormat name={fileName} file={{ type: fileType }} decorative class="size-full" />
		</div>
	{/if}
	<div class={classes.content()}>
		<div class={classes.name()} {@attach overflowTitle}>{fileName}</div>
		{#if status || formattedSize}
			<div class={classes.meta()}>
				{#if status}<span>{statusLabels[status]}</span>{/if}
				{#if status && formattedSize}<span aria-hidden="true">·</span>{/if}
				{#if formattedSize}<span class="tabular-nums">{formattedSize}</span>{/if}
			</div>
		{/if}
		{#if error}<div class={classes.error()} {@attach overflowTitle}>{error}</div>{/if}
	</div>
	{#if status === 'uploading'}<Spinner size="small" decorative />{/if}
	{#if status === 'failed' && onRetry}
		<Button
			type="button"
			squared
			size="small"
			variant="ghost"
			label={t.retry(fileName)}
			onclick={onRetry}
		>
			{@render arrowClockwiseIcon({ size: 14 })}
		</Button>
	{/if}
	{#if onRemove}
		<Button
			type="button"
			squared
			size="small"
			variant="ghost"
			label={t.remove(fileName)}
			onclick={onRemove}
		>
			{@render xIcon({ size: 14 })}
		</Button>
	{/if}
</div>
