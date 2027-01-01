<script lang="ts" module>
	import type { Messages } from '$lib/i18n/en.js';
	import * as en from '$lib/i18n/en.messages.js';

	/** The English words shown here; the owner, which resolves `t`, spreads them into its own. */
	export const TRANSFER_PANE_I18N = {
		clear: en.clear,
		locale: en.locale,
		noResults: en.noResults,
		search: en.search,
		searchEllipsis: en.searchEllipsis,
		selectAll: en.selectAll
	};

	type TransferPaneMessages = Pick<Messages, keyof typeof TRANSFER_PANE_I18N>;
</script>

<script lang="ts" generics="Item extends TransferListItem">
	import { tick, type Snippet } from 'svelte';
	import Pagination from '../Pagination/Pagination.svelte';
	import type { Colors, Density, Sizes } from '$lib/types/theme.js';
	import { useDirection } from '$lib/utils/useDirection.svelte.js';
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import { createSearchInput } from '$lib/utils/searchInput.svelte.js';
	import { createItemMatcher } from '$lib/utils/match.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	import { checkIconBold } from '../Icons/check.js';
	import { dotsSixVerticalIcon } from '../Icons/dotsSixVertical.js';
	import type { TransferListItem, TransferSide } from './transferList.props.js';
	import type { useTransferListTheme } from './transferList.theme.js';
	import type { transferDrag } from './transferList.drag.svelte.js';

	let {
		items,
		pageSize,
		side,
		label,
		checked,
		select,
		transfer,
		item,
		drag,
		classes,
		size,
		density,
		variant,
		color,
		searchable,
		draggable,
		readOnly,
		disabled,
		t,
		hint
	}: {
		items: readonly Item[];
		pageSize?: number;
		side: TransferSide;
		label: string;
		checked: ReadonlySet<string>;
		select: (items: readonly Item[], selected: boolean) => void;
		transfer: (id: string) => void;
		item?: Snippet<[Item]>;
		drag: ReturnType<typeof transferDrag>;
		classes: ReturnType<typeof useTransferListTheme>;
		size: Sizes;
		density: Density;
		variant: 'outline' | 'soft';
		color: Colors;
		searchable: boolean;
		draggable: boolean;
		readOnly: boolean;
		disabled: boolean;
		t: TransferPaneMessages;
		hint: string;
	} = $props();
	let list = $state<HTMLElement>();
	let query = $state('');
	let requested = $state(1);
	const search = createSearchInput(
		() => query,
		(next) => {
			query = next;
			requested = 1;
		}
	);
	const match = $derived(createItemMatcher({ locale: t.locale }));
	const term = $derived(searchable ? query.trim() : '');
	const filtered = $derived(term ? items.filter((row) => match(row, term)) : items);
	const limit = $derived(
		pageSize !== undefined && Number.isFinite(pageSize) && pageSize >= 1 ? Math.floor(pageSize) : 0
	);
	const page = $derived(
		limit ? Math.max(1, Math.min(requested, Math.ceil(filtered.length / limit))) : 1
	);
	// Commit a clamped page so a later insertion never jumps back to a page that vanished.
	$effect(() => {
		if (page !== requested) requested = page;
	});
	const visible = $derived(limit ? filtered.slice((page - 1) * limit, page * limit) : filtered);
	const enabled = $derived(visible.filter((row) => !row.disabled));
	const all = $derived(enabled.length > 0 && enabled.every((row) => checked.has(row.value)));
	const selectionLabel = $derived(all ? t.clear : t.selectAll);
	const target = $derived(drag.target === side);
	const dir = useDirection(() => list);
	const nav = useNavigation({
		enabled: () => !disabled,
		typeahead: true,
		orientation: 'vertical',
		focusableContainer: false,
		enableHoverFocus: false,
		enterActivates: false,
		// Only intercept Escape during a drag. A surrounding Dialog owns it otherwise.
		preventKeyboardDefault: false,
		renderedItems: () => ({
			count: visible.length,
			isUnfocusable: (index) => !!visible[index]?.disabled
		})
	});
	// Reveal the keyboard-transferred item even when it landed on another page.
	export async function focusRow(id: string) {
		if (limit) {
			const index = filtered.findIndex((row) => row.value === id);
			if (index >= 0 && Math.floor(index / limit) + 1 !== page) {
				requested = Math.floor(index / limit) + 1;
				await tick();
			}
		}
		if (!list?.isConnected) return;
		const rows = list.querySelectorAll<HTMLButtonElement>('[data-transfer-value]:enabled');
		const target =
			Array.from(rows).find((el) => el.dataset.transferValue === id) ??
			list.parentElement?.querySelector<HTMLInputElement>('input') ??
			rows[0];
		target?.focus({ preventScroll: true });
		target?.scrollIntoView({ block: 'nearest' });
	}
	function keydown(event: KeyboardEvent, row: Item) {
		if (
			readOnly ||
			disabled ||
			row.disabled ||
			event.defaultPrevented ||
			isCompositionKey(event) ||
			event.metaKey ||
			event.ctrlKey ||
			event.altKey
		)
			return;
		const forward = (dir() === 'ltr') === (side === 'source') ? 'ArrowRight' : 'ArrowLeft';
		if (event.key === 'Enter' || event.key === forward) {
			event.preventDefault();
			if (!event.repeat) transfer(row.value);
		}
	}
</script>

<section
	aria-label={label}
	data-transfer-pane={side}
	data-side={side}
	data-highlighted={presence(target)}
	class={classes.panel({ density, variant, target })}
>
	<div class={classes.header()}>
		<span class="min-w-0 truncate">
			{label} <span class="ms-xs text-neutral/70 text-xs tabular-nums">{items.length}</span>
		</span>
		<button
			type="button"
			class="px-xs py-xs text-neutral/70 hover:text-neutral focus-visible:ring-focus/50 shrink-0 rounded-sm text-xs focus-visible:ring-2 disabled:opacity-50"
			aria-label={selectionLabel + ' · ' + label}
			disabled={disabled || readOnly || !enabled.length}
			onclick={() => select(enabled, !all)}
		>
			{selectionLabel}
		</button>
	</div>
	{#if searchable}
		<input
			type="search"
			class={classes.search({ size })}
			{disabled}
			autocomplete="off"
			aria-label={t.search + ' · ' + label}
			placeholder={t.searchEllipsis}
			bind:value={search.read, search.write}
			oncompositionstart={search.start}
			oncompositionend={search.end}
			onblur={search.end}
		/>
	{/if}
	<div
		role="listbox"
		aria-label={label}
		aria-describedby={hint}
		aria-readonly={readOnly || undefined}
		aria-disabled={disabled || undefined}
		aria-multiselectable="true"
		bind:this={list}
		{@attach nav.containerReference}
		class={classes.list()}
	>
		{#each visible as row, index (row.value)}
			{@const marked = checked.has(row.value)}
			{@const locked = disabled || !!row.disabled}
			<button
				type="button"
				role="option"
				disabled={locked}
				aria-selected={marked}
				data-color={color}
				data-selected={presence(marked)}
				data-disabled={presence(locked)}
				data-dragging={presence(!!drag.active?.ids.has(row.value))}
				data-transfer-value={row.value}
				data-typeahead={row.label}
				tabindex={nav.tabIndexAt(index)}
				{@attach nav.itemReference}
				class={classes.option({
					size,
					density,
					checked: marked,
					draggable: draggable && !readOnly && !locked
				})}
				onkeydown={(e) => keydown(e, row)}
				onclick={(event) => {
					if (!drag.suppressClick(event)) select([row], !marked);
				}}
			>
				<span aria-hidden="true" class={classes.check({ checked: marked })}>
					{#if marked}{@render checkIconBold({ class: 'size-3' })}{/if}
				</span>
				<span class="min-w-0 flex-1">
					{#if item}{@render item(row)}{:else}
						<span class="block truncate">{row.label}</span>
						{#if row.description}<span class="text-neutral/70 block truncate text-xs">
								{row.description}
							</span>{/if}
					{/if}
				</span>
				{#if draggable && !readOnly && !locked}
					<span
						data-grip
						aria-hidden="true"
						class="px-xs text-neutral/50 inline-flex touch-none items-center self-stretch"
					>
						{@render dotsSixVerticalIcon({ size: 16 })}
					</span>
				{/if}
			</button>
		{:else}
			<div role="presentation" class="p-sm text-neutral/70 m-auto text-center text-sm">
				{t.noResults}
			</div>
		{/each}
	</div>
	{#if limit && filtered.length > limit}
		<Pagination
			{disabled}
			{color}
			size="small"
			variant="compact"
			{label}
			tool={false}
			totalItems={filtered.length}
			pageSize={limit}
			value={page}
			onValueChange={(next) => {
				requested = next;
				list?.scrollTo({ top: 0 });
			}}
		/>
	{/if}
</section>
