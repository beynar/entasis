<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		dragCancelled: en.dragCancelled,
		dragCannotMove: en.dragCannotMove,
		dragDropped: en.dragDropped,
		dragInstructions: en.dragInstructions,
		dragPickedUp: en.dragPickedUp,
		dragPosition: en.dragPosition,
		dragToReorder: en.dragToReorder
	};
</script>

<script lang="ts" generics="T">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { useDndList, type DndKeyboardDrag } from '$lib/utils/useDndList.svelte.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import Slot from '../Slot/Slot.svelte';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import type { SortableListProps } from './sortableList.props.js';
	import { useSortableListTheme } from './sortableList.theme.js';

	let {
		items = $bindable([]),
		handle = false,
		customHandle = false,
		disabled = false,
		indicator = false,
		size = 'normal',
		orientation = 'vertical',
		group,
		name,
		accepts,
		onReorder,
		onReceive,
		onRemove,
		onDragStart,
		onDragEnd,
		empty,
		i18n,
		class: className,
		ref = $bindable(null),
		theme,
		item,
		...attachments
	}: SortableListProps<T> = $props();

	const t = $derived(useScopedI18n(I18N, i18n));
	const classes = $derived(useSortableListTheme(theme));

	// Rows are matched by object `id`, primitives by value.
	const idOf = (value: T): string =>
		String(
			typeof value === 'object' && value != null
				? (value as unknown as { id: string | number }).id
				: (value as unknown as string | number)
		);

	// Any truthy `handle` turns on handle mode; a snippet/string additionally
	// customizes the grip.
	const handleMode = $derived(Boolean(handle));
	// Only the grip drags in both, but here it is the row's to draw.
	const dragsFromGrip = $derived(handleMode || customHandle);
	const handleContent = $derived(typeof handle === 'boolean' ? undefined : handle);

	// Primitive-friendly default row label, used only when no `item` snippet is
	// supplied.
	const defaultLabel = (value: T): string => {
		if (value == null) return '';
		if (typeof value !== 'object') return String(value);
		const record = value as Record<string, unknown>;
		return String(record.label ?? record.title ?? idOf(value));
	};

	const uid = $props.id();
	// Cross-list: lists sharing a `group` accept each other's rows. The dnd id
	// is namespaced `${group}::${name}` so `accepts` can match on the group;
	// group/name are captured at mount (the dnd id must stay stable).
	// svelte-ignore state_referenced_locally
	const listName = name ?? uid;
	// svelte-ignore state_referenced_locally
	const listGroup = group;
	const peerName = (dndListId: string) =>
		listGroup ? dndListId.slice(listGroup.length + 2) : dndListId;

	const dnd = useDndList<T>({
		id: listGroup ? `${listGroup}::${listName}` : `${uid}-sortable`,
		items: () => items,
		itemId: idOf,
		indicator: () => indicator,
		// Both horizontal and grid resolve before/after on the horizontal axis;
		// the engine's wrapped-line handling covers the grid's row breaks.
		axis: () => (orientation === 'vertical' ? 'vertical' : 'horizontal'),
		handle: () => dragsFromGrip,
		disabled: () => disabled,
		accepts: (source) =>
			!!listGroup &&
			source.listId.startsWith(`${listGroup}::`) &&
			(accepts?.({ item: source.item as T, from: peerName(source.listId) }) ?? true),
		onReorder: (next, detail) => {
			items = next;
			onReorder?.({ items: next, from: detail.from, to: detail.to, item: detail.item });
		},
		onReceive: ({ item: received, index, from }) => {
			const value = received as T;
			items = [...items.slice(0, index), value, ...items.slice(index)];
			onReceive?.({
				item: value,
				index,
				from: { list: peerName(from.listId), index: from.index }
			});
		},
		onRemove: ({ item: removed, index, to }) => {
			items = items.filter((value) => idOf(value) !== idOf(removed));
			onRemove?.({ item: removed, index, to: { list: peerName(to.listId) } });
		},
		onDragStart: (detail) => onDragStart?.(detail),
		onDragEnd: (detail) => onDragEnd?.(detail)
	});

	// Default feedback derives a prospective order without mutating `items`.
	// Indicator feedback renders `items` unchanged and lets the DnD utility draw
	// the insertion edge. Both modes commit from the same `over` state at drop.
	const previewItems = $derived.by(() => {
		const over = dnd.over;
		if (!over) return dnd.dragging ? items.filter((value) => idOf(value) !== dnd.dragging) : items;
		const rest = items.filter((value) => idOf(value) !== over.source.itemId);
		const index = Math.min(over.index, rest.length);
		return [...rest.slice(0, index), over.source.item as T, ...rest.slice(index)];
	});
	const renderedItems = $derived(indicator ? items : previewItems);
	const draggingId = $derived(indicator ? dnd.dragging : (dnd.over?.source.itemId ?? null));

	const flipParams = $derived({ duration: prefersReducedMotion() ? 0 : 180, easing: cubicOut });

	// Grip glyph size per token.
	const gripClass = $derived(size === 'large' ? 'size-5' : 'size-4');

	// Keyboard sorting from the default handle button: Space or Enter picks the row up, the arrow
	// keys (along the orientation, mirrored right to left) and Home/End aim, Space or Enter drops
	// and Escape puts it back, every step announced. It runs through the same drop path as a
	// drag (`onReorder`, `onDragStart`/`onDragEnd`). The live region and instructions render once
	// a handle has taken focus, so a list nobody tabs into keeps its markup.
	const announcer = useLiveAnnouncer(uid, 'sortable-live');
	const instructionsId = `${uid}-sortable-instructions`;
	let keyboardReady = $state(false);
	let session: DndKeyboardDrag<T> | null = null;

	const positionOf = (id: string) => items.findIndex((value) => idOf(value) === id);
	const focusHandle = async (id: string) => {
		await tick();
		const root = ref;
		if (!root) return;
		for (const row of root.querySelectorAll(`[data-dnd-item="${CSS.escape(id)}"]`)) {
			if (row.parentElement !== root) continue;
			row.querySelector<HTMLElement>('[data-dnd-handle]')?.focus();
			return;
		}
	};
	const cancelMove = (id: string, label: string) => {
		const open = session;
		session = null;
		open?.cancel();
		announcer.announce(t.dragCancelled(label));
		void focusHandle(id);
	};

	const onHandleKeydown = (event: KeyboardEvent, value: T) => {
		if (event.defaultPrevented) return;
		const id = idOf(value);
		const label = defaultLabel(value);
		if (session && !session.active) session = null;
		const plain = !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
		if (!session) {
			if (!plain || (event.key !== ' ' && event.key !== 'Enter')) return;
			event.preventDefault();
			const picked = dnd.pickUp(id);
			if (!picked) {
				announcer.announce(t.dragCannotMove(label));
				return;
			}
			session = picked;
			announcer.announce(
				`${t.dragPickedUp(label)} ${t.dragPosition(positionOf(id) + 1, items.length)}`
			);
			return;
		}
		if (event.key === 'Tab') {
			cancelMove(id, label);
			return;
		}
		if (!plain) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			cancelMove(id, label);
			return;
		}
		if (event.key === ' ' || event.key === 'Enter') {
			event.preventDefault();
			const open = session;
			session = null;
			open.drop();
			announcer.announce(
				`${t.dragDropped(label)} ${t.dragPosition(positionOf(id) + 1, items.length)}`
			);
			void focusHandle(id);
			return;
		}
		const vertical = orientation === 'vertical';
		const rtl = !vertical && !!ref && getComputedStyle(ref).direction === 'rtl';
		const backward = vertical ? ['ArrowUp'] : [rtl ? 'ArrowRight' : 'ArrowLeft', 'ArrowUp'];
		const forward = vertical ? ['ArrowDown'] : [rtl ? 'ArrowLeft' : 'ArrowRight', 'ArrowDown'];
		const at = session.target.index;
		let next: number;
		if (backward.includes(event.key)) next = at - 1;
		else if (forward.includes(event.key)) next = at + 1;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = items.length - 1;
		else return;
		event.preventDefault();
		next = Math.max(0, Math.min(next, items.length - 1));
		if (session.moveTo(dnd, next)) {
			announcer.announce(t.dragPosition(next + 1, items.length));
		}
		void focusHandle(id);
	};
	// The live region and the instructions sit right after the list (a `<ul>` holds only rows),
	// inserted once a handle has taken focus.
	const keyboardRegion: Attachment<HTMLElement> = (list) => {
		if (!keyboardReady) return;
		const region = list.ownerDocument.createElement('span');
		region.className = 'sr-only';
		for (const [name, value] of Object.entries(announcer.regionAttrs)) {
			region.setAttribute(name, value);
		}
		const instructions = list.ownerDocument.createElement('span');
		instructions.id = instructionsId;
		instructions.hidden = true;
		list.after(region, instructions);
		$effect(() => {
			region.textContent = announcer.message;
			instructions.textContent = t.dragInstructions;
		});
		return () => {
			region.remove();
			instructions.remove();
		};
	};

	const onHandleFocusOut = (event: FocusEvent, value: T) => {
		if (!session) return;
		const next = event.relatedTarget;
		// A row moving in the list drops focus for a moment before it is put back.
		setTimeout(() => {
			if (!session || !ref) return;
			const active = ref.ownerDocument.activeElement;
			if (next instanceof Node ? !ref.contains(next) : !ref.contains(active)) {
				cancelMove(idOf(value), defaultLabel(value));
			}
		}, 0);
	};
</script>

<ul
	bind:this={ref}
	class={classes.root({ size, orientation, className })}
	{...attachments}
	{@attach dnd.list}
	{@attach keyboardRegion}
>
	{#each renderedItems as value, index (idOf(value))}
		{@const payload = { item: value, index, isDragging: idOf(value) === draggingId }}
		<li
			animate:flip={flipParams}
			class={classes.item({ size, handle: dragsFromGrip, dragging: payload.isDragging, disabled })}
			{@attach dnd.item(value)}
		>
			{#if handleMode && !customHandle}
				<button
					type="button"
					data-dnd-handle
					{disabled}
					aria-label={t.dragToReorder}
					aria-describedby={keyboardReady ? instructionsId : undefined}
					class={classes.handle({ size })}
					onfocus={() => (keyboardReady = true)}
					onkeydown={(event) => onHandleKeydown(event, value)}
					onfocusout={(event) => onHandleFocusOut(event, value)}
				>
					<Slot render={handleContent} {payload}>
						{@render dotsSixVerticalIcon({ class: gripClass })}
					</Slot>
				</button>
			{/if}

			<Slot render={item} {payload} class={classes.content()}>
				{defaultLabel(value)}
			</Slot>
		</li>
	{/each}
	{#if empty !== undefined && renderedItems.length === 0}
		<!-- Not a dnd row — drops onto it resolve through the list container. -->
		<li class={classes.empty()}>
			<Slot render={empty} />
		</li>
	{/if}
</ul>
