<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		back: en.back,
		commentResolved: en.commentResolved,
		commentUnread: en.commentUnread,
		documentEditorComments: en.documentEditorComments
	};
</script>

<script lang="ts" generics="Item extends CommentPinItem">
	import { tick, untrack } from 'svelte';
	import { resolveInitialFocus } from '$lib/utils/focus.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { useResizeObserver } from '$lib/utils/useResizeObserver.svelte.js';
	import { clusterPins, coordinate } from './commentPin.clusters.js';
	import { commentPinDrag, roundCoordinate } from './commentPin.drag.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	import { createOpenChangeDetails, requestOpenChange } from '$lib/utils/openChange.js';
	import { useDefaultColor, useTheme } from '../Theme/theme.state.svelte.js';
	import Popover from '../Popover/Popover.svelte';
	import type { PopoverApi } from '../Popover/popover.api.js';
	import Dialog from '../Dialog/Dialog.svelte';
	import type { DialogApi } from '../Dialog/dialog.api.js';
	import { avatarInitials } from '../Avatar/avatar.initials.js';
	import Avatar from '../Avatar/Avatar.svelte';
	import { chatCircleIcon } from '../Icons/chatCircle.js';
	import { checkIconBold } from '../Icons/check.js';
	import type { CommentPinItem, CommentPinProps } from './commentPin.props.js';
	import { useCommentPinTheme } from './commentPin.theme.js';

	let {
		items,
		clusterRadius = 0,
		presentation = 'popover',
		open = $bindable(),
		defaultOpen = false,
		onOpenChange,
		onAfterOpen,
		onAfterClose,
		draggable,
		onMove,
		position = 'right',
		arrow,
		collisionBoundary,
		shiftBoundary,
		mobileSheet = false,
		marker,
		children,
		size = 'normal',
		color: colorProp,
		class: className,
		theme,
		i18n
	}: CommentPinProps<Item> = $props();
	const layout = useTheme();
	const color = $derived(useDefaultColor(colorProp));
	const classes = $derived(useCommentPinTheme(theme));
	const t = $derived(useScopedI18n(I18N, i18n));
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);
	let surface = $state<HTMLDivElement>();
	let content = $state<HTMLDivElement>();
	// The thread and its current marker can differ when a cluster splits or merges.
	let selection = $state.raw<{ id: string; list: boolean }>();
	const canDrag = $derived(draggable ?? Boolean(onMove));
	let bounds = $state.raw({ width: 0, height: 0 });
	const resize = useResizeObserver({
		isActive: () => clusterRadius > 0,
		callback: ({ contentRect }) => {
			if (contentRect.width !== bounds.width || contentRect.height !== bounds.height)
				bounds = { width: contentRect.width, height: contentRect.height };
		}
	});
	const groups = $derived(clusterPins(items, clusterRadius, bounds.width, bounds.height));
	const drag = commentPinDrag<Item>({
		disabled: () => !canDrag,
		resolve: (id) => {
			if (groups?.has(id)) return undefined;
			const item = items.find((row) => row.id === id);
			return item && !item.disabled ? item : undefined;
		},
		commit: (item, x, y) => onMove?.({ item, x, y })
	});
	function nudge(event: KeyboardEvent, item: Item, grouped: boolean) {
		if (
			!canDrag ||
			grouped ||
			item.disabled ||
			event.defaultPrevented ||
			isCompositionKey(event) ||
			event.ctrlKey ||
			event.metaKey ||
			event.altKey
		)
			return;
		const step = event.shiftKey ? 5 : 1;
		const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
		const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
		if (!dx && !dy) return;
		event.preventDefault();
		const x = roundCoordinate(item.x + dx);
		const y = roundCoordinate(item.y + dy);
		if (x !== item.x || y !== item.y) onMove?.({ item, x, y });
	}
	// Keep the previous trigger mounted for the handoff when a merge hides its marker.
	function visiblePins(opener?: string) {
		return groups?.size
			? items.filter((item) => item.id === opener || (groups.get(item.id)?.[0] ?? item) === item)
			: items;
	}
	const selected = $derived(
		selection ? items.find((item) => item.id === selection?.id) : visiblePins().at(-1)
	);
	const cluster = $derived(selected && groups?.get(selected.id));
	const anchor = $derived(cluster?.[0] ?? selected);
	const discussion = $derived(cluster && (selection?.list ?? true) ? undefined : selected);
	function choose(id: string, list = false) {
		selection = { id, list };
		void tick().then(() => {
			if (openState.value && content?.isConnected)
				resolveInitialFocus(content).focus({ preventScroll: true });
		});
	}
	function afterClose() {
		if (!openState.value) selection = undefined;
		onAfterClose?.();
	}
	const percent = (n: number) => coordinate(n) + '%';

	// A selected cluster member can disappear even while its marker remains mounted.
	$effect(() => {
		if (!openState.value || (selected && !selected.disabled)) return;
		untrack(() => {
			const details = createOpenChangeDetails({ reason: 'trigger-unmount', cancelable: false });
			requestOpenChange(onOpenChange, false, details);
			openState.value = false;
		});
	});

	const buttonFor = (id?: string) =>
		Array.from(surface?.querySelectorAll<HTMLButtonElement>('button[data-pin-id]') ?? []).find(
			(node) => node.dataset.pinId === id
		);
	// Re-anchoring a shared Popover leaves the thread DOM and its draft intact.
	function follow(api: PopoverApi) {
		return () => {
			const id = anchor?.id;
			if (!api.isOpen || !id || !api.activeTrigger || api.activeTrigger.dataset.pinId === id)
				return;
			const button = buttonFor(id);
			if (button) api.toggle({ reason: 'trigger-press', trigger: button });
		};
	}
	function press(
		api: PopoverApi | DialogApi,
		event: MouseEvent & { currentTarget: HTMLButtonElement },
		item: Item
	) {
		if (event.defaultPrevented) return;
		const list = !!groups?.has(item.id);
		const wasOpen = api.isOpen;
		const switching = wasOpen && anchor?.id !== item.id;
		api.toggle({ reason: 'trigger-press', event, trigger: event.currentTarget });
		if (!api.isOpen) return;
		if (switching) choose(item.id, list);
		else if (!wasOpen) selection = { id: item.id, list };
	}
	/** Open a newly inserted pin after its button is mounted. Uses the same path as a press. */
	export function openPin(id: string) {
		const button = buttonFor(groups?.get(id)?.[0].id ?? id);
		if (!button || button.disabled) return;
		if (!openState.value) {
			button.focus({ preventScroll: true });
			button.click();
		}
		if (openState.value) choose(id);
	}
</script>

{#snippet pins(api: PopoverApi | DialogApi)}
	<div
		class={classes.root({ className })}
		data-slot="comment-pin"
		bind:this={surface}
		{@attach resize.reference}
		{@attach drag.attachment}
	>
		{#each visiblePins('activeTrigger' in api ? api.activeTrigger?.dataset.pinId : undefined) as item (item.id)}
			{@const cluster = groups?.get(item.id)}
			{@const resolved = cluster ? cluster.every((it) => it.resolved) : item.resolved}
			{@const active = api.isOpen && anchor?.id === item.id}
			{@const movable = canDrag && !cluster && !item.disabled}
			{@const moving = drag.active?.id === item.id ? drag.active : undefined}
			{@const unread = Math.max(
				0,
				Math.floor(
					cluster
						? cluster.reduce((count, row) => count + (row.unread ?? 0), 0)
						: (item.unread ?? 0)
				)
			)}
			<button
				type="button"
				disabled={item.disabled}
				aria-label={[
					cluster ? t.documentEditorComments + ' ' + cluster.length : item.label,
					!cluster && !marker && item.author ? avatarInitials(item.author.name) : '',
					resolved ? t.commentResolved : unread ? unread + ' ' + t.commentUnread : ''
				]
					.filter(Boolean)
					.join(', ')}
				aria-haspopup="dialog"
				aria-expanded={active}
				aria-controls={active ? api.id : undefined}
				data-pin-id={item.id}
				data-cluster-size={cluster?.length}
				data-resolved={presence(resolved)}
				data-unread={presence(!!unread)}
				data-selected={presence(active)}
				data-disabled={presence(item.disabled)}
				data-dragging={presence(!!moving)}
				data-popup-open={presence(active)}
				style:left={percent(moving ? moving.x : item.x)}
				style:top={percent(moving ? moving.y : item.y)}
				class={classes.pin({
					size,
					color: resolved ? 'success' : (item.color ?? color),
					resolved,
					active,
					draggable: movable,
					dragging: !!moving
				})}
				{@attach 'triggerFor' in api ? api.reference : undefined}
				onkeydown={(event) => nudge(event, item, !!cluster)}
				onclick={(event) => press(api, event, item)}
			>
				{#if cluster}<span class="font-medium tabular-nums">{cluster.length}</span>
				{:else if marker}{@render marker(item)}
				{:else if item.author}<Avatar {...item.author} alt="" {size} />
				{:else}{@render chatCircleIcon({ class: 'size-1/2' })}{/if}
				{#if resolved || unread}
					<span aria-hidden="true" class={classes.badge({ resolved })}>
						{#if resolved}{@render checkIconBold({ size: 12 })}{:else}{unread > 99
								? '99+'
								: unread}{/if}
					</span>
				{/if}
			</button>
		{/each}
	</div>
{/snippet}
{#snippet thread(api: PopoverApi | DialogApi)}
	{#if anchor}
		{@const item = discussion}
		<div
			{@attach 'triggerFor' in api ? follow(api) : undefined}
			data-slot="comment-thread"
			bind:this={content}
			tabindex="-1"
			class={classes.thread({ presentation })}
		>
			{#if item}
				{#key item.id}
					{#if cluster}<button
							type="button"
							class={classes.topic()}
							onclick={() => choose(cluster[0].id, true)}
						>
							{t.back}
						</button>{/if}
					{@render children({ item, close: () => api.close({ reason: 'close-press' }) })}
				{/key}
			{:else if cluster}
				<div class={classes.topics()}>
					{#each cluster as member (member.id)}
						<button type="button" class={classes.topic()} onclick={() => choose(member.id)}>
							<span class="truncate">{member.label}</span>
							{#if member.resolved}<span class="text-success text-xs">{t.commentResolved}</span>
							{:else if member.unread}<span class="text-neutral/70 text-xs">
									{t.commentUnread}
									{member.unread}
								</span>{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
{/snippet}
{#if presentation === 'dialog'}
	<Dialog
		bind:open={openState.value}
		trigger={pins}
		focusOnClose={() => buttonFor(anchor?.id) ?? true}
		size="small"
		title={discussion?.label ?? t.documentEditorComments}
		{onOpenChange}
		onAfterOpen={() => onAfterOpen?.()}
		onAfterClose={afterClose}
	>
		{#snippet children(api)}{@render thread(api)}{/snippet}
	</Dialog>
{:else}
	<Popover
		bind:open={openState.value}
		trigger={pins}
		{position}
		{collisionBoundary}
		{shiftBoundary}
		focusOnOpen="first"
		haspopup="dialog"
		label={discussion?.label ?? t.documentEditorComments}
		arrow={arrow ?? layout.popover?.arrow ?? 'tail'}
		{mobileSheet}
		{onOpenChange}
		onAfterOpen={() => onAfterOpen?.()}
		onAfterClose={afterClose}
	>
		{#snippet children(api: PopoverApi)}{@render thread(api)}{/snippet}
	</Popover>
{/if}
