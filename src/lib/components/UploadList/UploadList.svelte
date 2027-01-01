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
		retry: en.retry,
		uploadCancel: en.uploadCancel,
		uploadList: en.uploadList
	};
</script>

<script lang="ts" generics="Item extends UploadListItem">
	import { untrack } from 'svelte';
	import { slide } from 'svelte/transition';
	import { createFocusHandoff } from '$lib/utils/focusHandoff.js';
	import { formatFileSize } from '$lib/utils/formatFileSize.js';
	import { useRevealSlide } from '$lib/utils/motion/index.js';
	import { overflowTitle } from '$lib/utils/overflowTitle.js';
	import { formatRangeValue } from '$lib/utils/range.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import Button from '../Button/Button.svelte';
	import FileFormat from '../FileFormat/FileFormat.svelte';
	import { arrowClockwiseIcon } from '../Icons/arrowClockwise.js';
	import { checkCircleIcon } from '../Icons/checkCircle.js';
	import { warningCircleIcon } from '../Icons/warningCircle.js';
	import { xIcon } from '../Icons/x.js';
	import Progress from '../Progress/Progress.svelte';
	import { useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import type { UploadListItem, UploadListProps, UploadStatus } from './uploadList.props.js';
	import { useUploadListTheme } from './uploadList.theme.js';

	let {
		items,
		onCancel,
		onRetry,
		onRemove,
		label,
		variant = 'bordered',
		size = 'normal',
		density: densityProp,
		icon,
		actions,
		ref = $bindable(null),
		class: className,
		theme,
		...attachments
	}: UploadListProps<Item> = $props();

	const t = $derived(useScopedI18n(I18N));
	const classes = $derived(useUploadListTheme(theme));
	const density = $derived(useDefaultDensity(densityProp));
	const reveal = useRevealSlide();
	const buttonSize = $derived(size === 'large' ? 'normal' : 'small');
	const iconSize = $derived(size === 'large' ? 16 : 14);

	const statusLabels = $derived<Record<UploadStatus, string>>({
		pending: t.aiFileStatusPending,
		uploading: t.aiFileStatusUploading,
		uploaded: t.aiFileStatusUploaded,
		failed: t.aiFileStatusFailed
	});
	const statusText = (item: Item) => {
		if (item.status === 'failed') return item.error || statusLabels.failed;
		if (item.status !== 'uploading' || item.progress == null) return statusLabels[item.status];
		return formatRangeValue({ value: item.progress, min: 0, max: 100, locale: t.locale });
	};

	// An upload ends while the person does something else: its end is said, its progress is not.
	const id = $props.id();
	const live = useLiveAnnouncer(id);
	let known = new Map(untrack(() => items.map((item) => [item.id, item.status])));
	$effect(() => {
		const ended = items.filter(
			({ id, status }) =>
				known.has(id) && known.get(id) !== status && (status === 'uploaded' || status === 'failed')
		);
		known = new Map(items.map((item) => [item.id, item.status]));
		if (ended.length === 0) return;
		untrack(() =>
			live.announce(ended.map((item) => `${item.file.name}: ${statusText(item)}`).join('\n'))
		);
	});

	// A button pressed can leave with its row, or alone: the focus goes to what is left of the row,
	// then to the row that took its place.
	let order: string[] = [];
	const rows = () => [...(ref?.querySelectorAll<HTMLElement>('li:not([inert])') ?? [])];
	const focusHandoff = createFocusHandoff((path) => {
		const lostId = path.find((element) => element.matches('li'))?.getAttribute('data-id') ?? '';
		const left = rows();
		const same = left.findIndex((row) => row.dataset.id === lostId);
		const place = same >= 0 ? same : Math.min(order.indexOf(lostId), left.length - 1);
		return [left[place], left[place - 1], left[place + 1]].flatMap((row) => [
			...(row?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])
		]);
	});
	$effect(() => {
		const ids = items.map((item) => String(item.id));
		focusHandoff.settle();
		order = ids;
	});
</script>

<div
	bind:this={ref}
	data-slot="upload-list"
	data-size={size}
	data-density={density}
	class={classes.root({ variant, className })}
	{...attachments}
	{@attach focusHandoff.track}
>
	<!-- The role stays when the list has no marker: Safari drops it. -->
	<ul role="list" aria-label={label ?? t.uploadList} class={classes.list({ variant })}>
		{#each items as item (item.id)}
			{@const { name, size: bytes } = item.file}
			{@const active = item.status === 'pending' || item.status === 'uploading'}
			{@const cancels = active && !!onCancel}
			<li
				data-slot="upload-list-item"
				data-id={item.id}
				data-status={item.status}
				class={classes.item({ size, density, variant })}
				in:slide={reveal().in}
				out:slide={reveal().out}
			>
				<div class={classes.icon({ size })}>
					{#if icon}
						{@render icon({ item })}
					{:else}
						<FileFormat file={item.file} decorative class="size-full" />
					{/if}
				</div>
				<div class={classes.content()}>
					<div class={classes.name()} {@attach overflowTitle}>{name}</div>
					<div class={classes.meta({ size })}>
						{#if bytes !== undefined}
							<span class={classes.fileSize()}>{formatFileSize(bytes, t)}</span>
						{/if}
						{#if item.status === 'uploading'}
							<!-- The bar takes the name of the file, which is already written above it. -->
							<Progress
								label={name}
								value={item.progress ?? null}
								size="small"
								class={classes.progress()}
								theme={{ header: { base: 'sr-only' } }}
							/>
						{/if}
						<span
							aria-hidden={item.status === 'uploading' ? 'true' : undefined}
							class={classes.status({ status: item.status })}
						>
							{#if item.status === 'uploaded'}
								{@render checkCircleIcon({ size: iconSize })}
							{:else if item.status === 'failed'}
								{@render warningCircleIcon({ size: iconSize })}
							{/if}
							<span class="truncate" {@attach overflowTitle}>{statusText(item)}</span>
						</span>
					</div>
				</div>
				{#if actions || cancels || onRemove || (onRetry && item.status === 'failed')}
					<div class={classes.actions()}>
						{@render actions?.({ item })}
						{#if onRetry && item.status === 'failed'}
							<Button
								squared
								size={buttonSize}
								variant="ghost"
								label={t.retry(name)}
								onclick={() => onRetry(item)}
							>
								{@render arrowClockwiseIcon({ size: iconSize })}
							</Button>
						{/if}
						{#if cancels || onRemove}
							<Button
								squared
								size={buttonSize}
								variant="ghost"
								label={cancels ? t.uploadCancel(name) : t.remove(name)}
								onclick={() => (cancels ? onCancel : onRemove)?.(item)}
							>
								{@render xIcon({ size: iconSize })}
							</Button>
						{/if}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	<span class="sr-only" {...live.regionAttrs}>{live.message}</span>
</div>
