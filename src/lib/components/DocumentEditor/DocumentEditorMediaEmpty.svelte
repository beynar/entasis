<!--
	An empty image or media block (Notion's), for an image or media plugin's `empty`: an "Add …"
	button, then a link field (and Upload with the kind's `upload`); a pasted or dropped file's
	upload and its progress (an image's preview); a read-only view's placeholder. Its marks are
	`data-edytor-image-*` for an image, `data-edytor-media-*` for the others.
-->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import { MAX_INLINE_IMAGE_BYTES, type MediaEmptyController } from 'edytor';
	import Button from '../Button/Button.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Progress from '../Progress/Progress.svelte';
	import { uploadSimpleIcon } from '../Icons/uploadSimple.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	let { panel }: { panel: MediaEmptyController } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const fieldKey = createAttachmentKey();
	const image = $derived(panel.kind === 'image');

	/** The kind's words: its button, field, submit and refusal. */
	const own = $derived.by(() => {
		switch (panel.kind) {
			case 'image':
				return {
					add: t.documentEditorAddImage,
					field: t.documentEditorImageLink,
					placeholder: t.documentEditorImageLinkPlaceholder,
					submit: t.documentEditorEmbedImage,
					invalid: t.documentEditorImageInvalid
				};
			case 'embed':
				return {
					add: t.documentEditorEmbedAdd,
					field: t.documentEditorPasteLinkPlaceholder,
					placeholder: t.documentEditorPasteLinkPlaceholder,
					submit: t.documentEditorEmbedLink,
					invalid: t.documentEditorEmbedInvalid
				};
			case 'bookmark':
				return {
					add: t.documentEditorBookmarkAdd,
					field: t.documentEditorPasteLinkPlaceholder,
					placeholder: t.documentEditorPasteLinkPlaceholder,
					submit: t.documentEditorBookmarkSubmit,
					invalid: t.documentEditorBookmarkInvalid
				};
			case 'video':
				return {
					add: t.documentEditorVideoAdd,
					field: t.documentEditorVideoPlaceholder,
					placeholder: t.documentEditorVideoPlaceholder,
					submit: t.documentEditorVideoSubmit,
					invalid: t.documentEditorVideoInvalid
				};
			case 'audio':
				return {
					add: t.documentEditorAudioAdd,
					field: t.documentEditorAudioPlaceholder,
					placeholder: t.documentEditorAudioPlaceholder,
					submit: t.documentEditorAudioSubmit,
					invalid: t.documentEditorAudioInvalid
				};
			default:
				return {
					add: panel.canUpload ? t.documentEditorFileAddOrUpload : t.documentEditorFileAdd,
					field: t.documentEditorFilePlaceholder,
					placeholder: t.documentEditorFilePlaceholder,
					submit: t.documentEditorEmbedLink,
					invalid: t.documentEditorFileInvalid
				};
		}
	});
	const pending = $derived(panel.pending);
	/** The kind's mark on a part: `data-edytor-image-<part>`, else `data-edytor-media-<part>`. */
	const mark = (part: string, value = '') => ({
		[`data-edytor-${image ? 'image' : 'media'}-${part}`]: value
	});
	const failure = (failed: NonNullable<MediaEmptyController['failed']>) =>
		failed === 'upload'
			? t.documentEditorUploadFailed
			: failed === 'inline'
				? t.documentEditorImageTooLarge(
						`${MAX_INLINE_IMAGE_BYTES / (1024 * 1024)} MB`,
						panel.canUpload
					)
				: own.invalid;
</script>

{#if pending?.status === 'uploading'}
	<div class={classes.mediaEmpty({ class: 'flex-wrap' })} {...mark('uploading')} role="status">
		{#if pending.preview}
			<img class="max-h-40 rounded-md" src={pending.preview} alt="" draggable="false" />
		{/if}
		<span aria-hidden="true">{panel.icon}</span>
		<Progress
			class="min-w-24 flex-1"
			size="small"
			value={typeof pending.progress === 'number' ? pending.progress * 100 : null}
			label={t.documentEditorUploading}
		/>
	</div>
{:else if panel.readonly}
	<div class={classes.mediaEmpty()} {...mark('placeholder')}>
		<span aria-hidden="true">{panel.icon}</span>
		{own.add}
	</div>
{:else}
	<button
		type="button"
		class={classes.mediaEmpty({ class: 'state-layer cursor-pointer' })}
		{...mark('add')}
		aria-expanded={panel.open}
		onmousedown={(event) => event.preventDefault()}
		onclick={() => (panel.open = !panel.open)}
	>
		<span aria-hidden="true">{panel.icon}</span>
		{own.add}
	</button>
	{#if panel.open}
		<div class={classes.mediaForm()} {...mark('form')}>
			<TextInput
				size="small"
				class="min-w-48 flex-1"
				placeholder={own.placeholder}
				value={panel.draft}
				onValueChange={(value) => (panel.draft = value ?? '')}
				inputAttrs={{ 'aria-label': own.field, [fieldKey]: panel.field }}
			/>
			<Button variant="soft" color="primary" size="small" tool={false} onclick={() => panel.embed()}
				>{own.submit}</Button
			>
			{#if panel.canUpload}
				<label
					class="state-layer h-control-sm gap-xs border-neutral-muted px-md focus-within:ring-focus/50 inline-flex cursor-pointer items-center rounded-md border text-xs font-medium focus-within:ring-2"
					{...mark('upload')}
				>
					{@render uploadSimpleIcon({ size: '1rem' })}
					{t.documentEditorUpload}
					<input
						class="sr-only"
						type="file"
						accept={panel.accept}
						onchange={(event) => {
							const picked = event.currentTarget.files?.[0];
							if (picked) void panel.upload(picked);
						}}
					/>
				</label>
			{/if}
			{#if panel.failed}
				<small class={classes.error({ class: 'basis-full' })} {...mark('error', panel.failed)}
					>{failure(panel.failed)}</small
				>
			{/if}
		</div>
	{/if}
{/if}
