<!--
	An empty image or media block (Notion's), wired to a v9 `Editor` and `blockId`: an "Add …"
	button, then a link field (and Upload when an uploader is provided); upload progress and image
	preview; or a read-only placeholder.
-->
<script module lang="ts">
	export type MediaEmptyKind = 'image' | 'video' | 'audio' | 'file' | 'embed' | 'bookmark';
</script>

<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { createAttachmentKey } from 'svelte/attachments';
	import {
		embedSourceOf,
		safeImageSrc,
		safeMediaSrc,
		safeWebUrl,
		setBlockData,
		type BlockId,
		type Editor,
		type MediaPluginOptions
	} from 'edytor/core';
	import Button from '../Button/Button.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import Progress from '../Progress/Progress.svelte';
	import { uploadSimpleIcon } from '../Icons/uploadSimple.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';

	const ICONS: Record<MediaEmptyKind, string> = {
		image: '🖼️',
		video: '🎬',
		audio: '🎵',
		file: '📎',
		embed: '🔗',
		bookmark: '🔖'
	};

	const ACCEPTS: Partial<Record<MediaEmptyKind, string>> = {
		image: 'image/*',
		video: 'video/*',
		audio: 'audio/*',
		file: '*/*'
	};

	let {
		editor,
		blockId,
		kind,
		upload,
		readonly
	}: {
		editor: Editor;
		blockId: BlockId;
		kind: MediaEmptyKind;
		upload?: MediaPluginOptions['upload'];
		readonly?: boolean;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const focusKey = createAttachmentKey();

	let open = $state(false);
	let draft = $state('');
	let uploading = $state(false);
	let preview = $state<string | null>(null);
	let failed = $state<'invalid' | 'upload' | null>(null);

	const isReadonly = $derived(readonly ?? editor.readonly);
	const image = $derived(kind === 'image');
	const icon = $derived(ICONS[kind]);
	const accept = $derived(ACCEPTS[kind]);
	const canUpload = $derived(Boolean(upload && accept));

	const own = $derived.by(() => {
		switch (kind) {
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
					add: canUpload ? t.documentEditorFileAddOrUpload : t.documentEditorFileAdd,
					field: t.documentEditorFilePlaceholder,
					placeholder: t.documentEditorFilePlaceholder,
					submit: t.documentEditorEmbedLink,
					invalid: t.documentEditorFileInvalid
				};
		}
	});

	const mark = (part: string, value = '') => ({
		[`data-edytor-${image ? 'image' : 'media'}-${part}`]: value
	});

	const submitUrl = () => {
		failed = null;
		const raw = draft.trim();
		if (!raw) {
			failed = 'invalid';
			return;
		}
		if (kind === 'image') {
			const src = safeImageSrc(raw);
			if (!src) {
				failed = 'invalid';
				return;
			}
			setBlockData(editor, blockId, { src });
			open = false;
			return;
		}
		if (kind === 'embed') {
			const resolved = embedSourceOf(raw);
			const url = safeWebUrl(raw);
			if (!resolved || !url) {
				failed = 'invalid';
				return;
			}
			setBlockData(editor, blockId, { url, provider: resolved.provider.name });
			open = false;
			return;
		}
		if (kind === 'bookmark') {
			const url = safeWebUrl(raw);
			if (!url) {
				failed = 'invalid';
				return;
			}
			setBlockData(editor, blockId, { url });
			open = false;
			return;
		}
		const src = safeMediaSrc(raw);
		if (!src) {
			failed = 'invalid';
			return;
		}
		setBlockData(editor, blockId, { src });
		open = false;
	};

	const pickFile = async (file: File) => {
		if (!upload) return;
		failed = null;
		uploading = true;
		if (image && typeof URL !== 'undefined') {
			preview = URL.createObjectURL(file);
		}
		try {
			const url = await upload(file);
			const safe = image ? safeImageSrc(url) : safeMediaSrc(url);
			if (!safe) {
				failed = 'invalid';
				return;
			}
			const extra = kind === 'file' ? { name: file.name, size: file.size } : {};
			setBlockData(editor, blockId, { src: safe, ...extra });
			open = false;
		} catch {
			failed = 'upload';
		} finally {
			if (preview && typeof URL !== 'undefined') URL.revokeObjectURL(preview);
			preview = null;
			uploading = false;
		}
	};
</script>

{#if uploading}
	<div class={classes.mediaEmpty({ class: 'flex-wrap' })} {...mark('uploading')} role="status">
		{#if preview}
			<img class="max-h-40 rounded-md" src={preview} alt="" draggable="false" />
		{/if}
		<span aria-hidden="true">{icon}</span>
		<Progress class="min-w-24 flex-1" size="small" value={null} label={t.documentEditorUploading} />
	</div>
{:else if isReadonly}
	<div class={classes.mediaEmpty()} {...mark('placeholder')}>
		<span aria-hidden="true">{icon}</span>
		{own.add}
	</div>
{:else}
	<button
		type="button"
		class={classes.mediaEmpty({ class: 'state-layer cursor-pointer' })}
		{...mark('add')}
		aria-expanded={open}
		onmousedown={(event) => event.preventDefault()}
		onclick={() => (open = !open)}
	>
		<span aria-hidden="true">{icon}</span>
		{own.add}
	</button>
	{#if open}
		<div class={classes.mediaForm()} {...mark('form')}>
			<TextInput
				size="small"
				class="min-w-48 flex-1"
				placeholder={own.placeholder}
				value={draft}
				onValueChange={(value) => (draft = value ?? '')}
				inputAttrs={{
					'aria-label': own.field,
					onkeydown: (event: KeyboardEvent) => {
						if (isCompositionKey(event)) return;
						if (event.key === 'Enter') {
							event.preventDefault();
							submitUrl();
						} else if (event.key === 'Escape') {
							event.preventDefault();
							open = false;
						}
					},
					[focusKey]: (node: HTMLElement) => node.focus({ preventScroll: true })
				}}
			/>
			<Button
				type="button"
				variant="soft"
				color="primary"
				size="small"
				tool={false}
				onclick={submitUrl}
			>
				{own.submit}
			</Button>
			{#if canUpload}
				<label
					class="state-layer h-control-sm gap-xs border-neutral-muted px-md focus-within:ring-focus/50 inline-flex cursor-pointer items-center rounded-md border text-xs font-medium focus-within:ring-2"
					{...mark('upload')}
				>
					{@render uploadSimpleIcon({ size: '1rem' })}
					{t.documentEditorUpload}
					<input
						class="sr-only"
						type="file"
						{accept}
						onchange={(event) => {
							const picked = event.currentTarget.files?.[0];
							event.currentTarget.value = '';
							if (picked) void pickFile(picked);
						}}
					/>
				</label>
			{/if}
			{#if failed}
				<small class={classes.error({ class: 'basis-full' })} {...mark('error', failed)}>
					{failed === 'upload' ? t.documentEditorUploadFailed : own.invalid}
				</small>
			{/if}
		</div>
	{/if}
{/if}
