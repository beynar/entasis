<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { FILE_SIZE_I18N } from '$lib/utils/formatFileSize.js';

	const I18N = {
		...FILE_SIZE_I18N,
		addMoreFiles: en.addMoreFiles,
		addMoreFilesUnbounded: en.addMoreFilesUnbounded,
		aiComposerAttach: en.aiComposerAttach,
		fileDropzone: en.fileDropzone,
		remove: en.remove
	};
</script>

<script lang="ts" generics="Mode extends 'single' | 'multiple' = 'single'">
	import { tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { fileIdentity } from './fileAcceptance.js';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Button from '../../Button/Button.svelte';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createFieldState } from '../Field/field.state.svelte.js';
	import type { FieldValue } from '../Field/field.js';
	import { FileDropzone } from './fileDropzone.svelte.js';
	import type { FileInputProps, FileInputType, FileInputValue } from './fileInput.props.js';
	import { useFileInputTheme } from './fileInput.theme.js';
	import { slide } from 'svelte/transition';
	import { useRevealSlide } from '$lib/utils/motion/index.js';
	import FileFormat from '../../FileFormat/FileFormat.svelte';
	import Slot from '../../Slot/Slot.svelte';
	import { paperclipIcon } from '../../Icons/paperclip.js';
	import { fileIcon } from '../../Icons/file.js';
	import { plusIcon } from '../../Icons/plus.js';
	import { xIcon } from '../../Icons/x.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		mode = 'single' as Mode,
		variant = 'dropzone',
		button,
		showFiles,
		onValueChange,
		onReject,
		types = ['image/*'],
		maxFiles = 1,
		clickable = true,
		maxSize = 50 * 1024 * 1024,
		fileList,
		fileListClass,
		file,
		fileClass,
		placeholder,
		placeholderClass,
		placeholderIcon,
		required = false,
		theme,
		disabled,
		readOnly,
		messages,
		name,
		onValidate,
		visible,
		id: idProp,
		...rest
	}: FileInputProps<Mode> = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	const t = $derived(useScopedI18n(I18N));
	const isButton = $derived(variant === 'button');
	const resolvedPlaceholder = $derived(
		placeholder ?? (isButton ? t.aiComposerAttach : t.fileDropzone)
	);
	const icon = $derived(placeholderIcon ?? (isButton ? paperclipIcon : fileIcon));

	const field = createFieldState({
		id,
		get value() {
			return value as FieldValue<FileInputType<Mode>> | null;
		},
		set value(v) {
			value = v as FileInputValue<Mode>;
		},
		get errors() {
			return errors;
		},
		set errors(v: string[] | boolean) {
			errors = v;
		},
		get focused() {
			return focused;
		},
		set focused(v: boolean) {
			focused = v;
		},
		onValueChange: (v) => {
			onValueChange?.(v as FileInputValue<Mode>);
		},
		get disabled() {
			return disabled;
		},
		get readOnly() {
			return readOnly;
		},
		get messages() {
			return messages;
		},
		get required() {
			return required;
		},
		get name() {
			return name;
		},
		get onValidate() {
			return onValidate;
		},
		get visible() {
			return visible;
		},
		get type() {
			return (mode === 'single' ? 'file' : 'files') as FileInputType<Mode>;
		}
	});

	const classes = $derived(useFileInputTheme(theme));
	// Revealed content shares one timing across the library (see `defaultRevealMotion`).
	const reveal = useRevealSlide();

	// An image the browser cannot decode, such as a HEIC photo outside Safari, shows its format.
	const undecodable = new SvelteSet<File>();
	const isImage = (file: File): boolean => {
		return file.type.startsWith('image/') && !undecodable.has(file);
	};

	const preview = (image: HTMLImageElement, file: File) => {
		if (typeof URL.createObjectURL !== 'function') return;
		const url = URL.createObjectURL(file);
		image.src = url;
		return () => URL.revokeObjectURL(url);
	};

	// The DOM can still contain a previous row during its outro. Choose from
	// the accepted files and only move focus when it was on the removed row.
	const removers = new WeakMap<File, HTMLElement>();
	const trackRemover = (file: File, node: HTMLElement) => {
		removers.set(file, node);
		return () => {
			if (removers.get(file) === node) removers.delete(file);
		};
	};
	const remove = async (file: File, button: HTMLElement) => {
		const doc = button.ownerDocument;
		const restore = doc.activeElement === button;
		const index = selected.indexOf(file);
		const neighbor = selected[index + 1] ?? selected[index - 1];
		dropzone.removeFile(file);
		if (!restore) return;
		await tick();
		if (doc.activeElement !== button && doc.activeElement !== doc.body) return;
		const next = neighbor && removers.get(neighbor);
		if (next?.isConnected) next.focus();
		else field.focusControl();
	};

	const selected = $derived(normalizeFiles(field.value as File | File[] | null | undefined));
	const dropzone = new FileDropzone(() => ({
		// A read-only zone neither opens the chooser nor takes drops or removals.
		disabled: field.disabled || field.readOnly,
		types,
		maxFiles,
		clickable,
		maxSize,
		mode,
		files: selected,
		onReject,
		onValueChange: (files: File[]) => {
			field.setValue(
				(mode === 'single' ? (files[0] ?? null) : files) as FieldValue<FileInputType<Mode>> | null
			);
		}
	}));

	function normalizeFiles(currentValue: File | File[] | null | undefined): File[] {
		if (!currentValue) return [];
		return Array.isArray(currentValue) ? currentValue : [currentValue];
	}
</script>

<Field
	as="fieldset"
	{@attach isButton ? undefined : dropzone.zone}
	{field}
	size={rest.size}
	theme={{
		...(theme || {}),
		inputContainer: {
			...(theme?.inputContainer || {}),
			base: isButton
				? classes.buttonContainer({ class: theme?.inputContainer?.base })
				: classes.inputContainer({
						class: theme?.inputContainer?.base,
						state: dropzone.state,
						disabled: field.disabled,
						size: rest.size
					})
		}
	}}
	fieldAttrs={{
		'data-state': dropzone.state,
		'data-clickable': clickable,
		'data-variant': variant,
		// In read-only mode a populated dropzone has no add or remove button to tab to.
		tabindex:
			!isButton && !field.disabled && field.readOnly && selected.length > 0 && showFiles !== false
				? 0
				: undefined
	}}
	{...rest}
>
	<input
		multiple={mode === 'multiple' && maxFiles > 1}
		hidden
		accept={types.join(',')}
		{@attach dropzone.input}
		type="file"
		disabled={field.disabled}
	/>
	<FieldHiddenInputs {field} files={selected} />
	{#if isButton}
		<Button
			tool={false}
			type="button"
			variant="outline"
			size={rest.size}
			{...button}
			label={button?.label ?? (button?.squared ? resolvedPlaceholder : undefined)}
			disabled={field.disabled || field.readOnly || !clickable}
			focusableWhenDisabled={field.readOnly && !field.disabled}
			{@attach field.control}
			onclick={() => dropzone.open()}
		>
			{#snippet prefix()}{@render icon({ size: 16 })}{/snippet}
			{#if !button?.squared}{resolvedPlaceholder}{/if}
		</Button>
	{:else if selected.length === 0 || showFiles === false}
		<button
			type="button"
			disabled={field.disabled || !clickable}
			aria-disabled={field.readOnly || undefined}
			aria-label={resolvedPlaceholder || t.fileDropzone}
			onclick={() => dropzone.open()}
			class={classes.placeholder({ class: placeholderClass, size: rest.size })}
		>
			{@render icon({ size: 40 })}
			{#if resolvedPlaceholder}
				<span class="mt-2">{resolvedPlaceholder}</span>
			{/if}
		</button>
	{/if}
	{#if (showFiles ?? !isButton) && selected.length > 0}
		<div in:slide={reveal().in} out:slide={reveal().out} class="h-fit w-full">
			<Slot render={fileList} class={classes.fileList({ class: fileListClass, size: rest.size })}>
				{#each selected as fil (fileIdentity(fil))}
					{@const size = dropzone.formatSize(fil.size, t)}
					<div in:slide={reveal().in} out:slide={reveal().out}>
						<Slot render={file} class={classes.file({ class: fileClass, size: rest.size })}>
							{#if isImage(fil)}
								<img
									{@attach (image) => preview(image, fil)}
									alt={fil.name}
									onerror={() => undecodable.add(fil)}
									class="border-neutral-muted h-16 w-16 shrink-0 rounded border object-cover"
								/>
							{:else}
								<!-- As wide as the previews when there are some, so the names line up. -->
								<div
									class="grid shrink-0 place-items-center {selected.some(isImage) ? 'w-16' : ''}"
								>
									<FileFormat file={fil} decorative />
								</div>
							{/if}
							<div class="min-w-0 flex-1">
								<div class="truncate">{fil.name}</div>
								<div class="text-neutral/70 text-xs">{size}</div>
							</div>
							<Button
								type="button"
								tool={false}
								variant="ghost"
								size="small"
								squared
								{@attach (node) => trackRemover(fil, node)}
								label={t.remove(fil.name)}
								disabled={field.disabled || field.readOnly}
								onclick={(event) => remove(fil, event.currentTarget)}
							>
								{#snippet prefix()}
									{@render xIcon({ size: 16 })}
								{/snippet}
							</Button>
						</Slot>
					</div>
				{/each}
				{#if !isButton && mode === 'multiple' && selected.length > 0 && selected.length < maxFiles}
					<Button
						type="button"
						tool={false}
						variant="soft"
						color="primary"
						fullWidth
						disabled={field.disabled || field.readOnly || !clickable}
						onclick={() => dropzone.open()}
					>
						{#snippet prefix()}
							{@render plusIcon({ size: 16 })}
						{/snippet}
						{Number.isFinite(maxFiles)
							? t.addMoreFiles(selected.length, maxFiles)
							: t.addMoreFilesUnbounded}
					</Button>
				{/if}
			</Slot>
		</div>
	{/if}
</Field>
