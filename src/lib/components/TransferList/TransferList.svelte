<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { TRANSFER_PANE_I18N } from './TransferPane.svelte';

	const I18N = {
		...TRANSFER_PANE_I18N,
		resourceListSelectedCount: en.resourceListSelectedCount,
		transferAssigned: en.transferAssigned,
		transferAvailable: en.transferAvailable,
		transferHint: en.transferHint,
		transferInto: en.transferInto,
		transferMoved: en.transferMoved
	};
</script>

<script lang="ts" generics="Item extends TransferListItem">
	import { tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { useDefaultDensity, useDefaultColor } from '../Theme/theme.state.svelte.js';
	import { useLiveAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { createFieldState } from '../Form/Field/field.state.svelte.js';
	import { resolveControlId } from '../Form/Field/field.aria.js';
	import Field from '../Form/Field/Field.svelte';
	import FieldHiddenInputs from '../Form/Field/FieldHiddenInputs.svelte';
	import Button from '../Button/Button.svelte';
	import { arrowLeftIcon } from '../Icons/arrowLeft.js';
	import { arrowRightIcon } from '../Icons/arrowRight.js';
	import TransferPane from './TransferPane.svelte';
	import { createTransferMotion } from './transferList.motion.js';
	import { transferDrag } from './transferList.drag.svelte.js';
	import type { TransferListItem, TransferListProps, TransferSide } from './transferList.props.js';
	import { useTransferListTheme } from './transferList.theme.js';

	let {
		items,
		value = $bindable(),
		defaultValue = [],
		onValueChange,
		sourceLabel,
		targetLabel,
		searchable = true,
		pageSize,
		draggable = true,
		item,
		errors = $bindable([]),
		focused = $bindable(false),
		disabled,
		readOnly,
		required = false,
		messages,
		name,
		onValidate,
		validationMode,
		validationDebounce,
		visible,
		form,
		id: idProp,
		theme,
		i18n,
		size = 'normal',
		density: densityProp,
		variant = 'outline',
		color: colorProp,
		...rest
	}: TransferListProps<Item> = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));
	const uid = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, uid));
	const t = $derived(useScopedI18n(I18N, i18n));
	const density = $derived(useDefaultDensity(densityProp));
	const color = $derived(useDefaultColor(colorProp));
	const classes = $derived(useTransferListTheme(theme));
	const announcer = useLiveAnnouncer(id);
	const field = createFieldState({
		id,
		type: 'checkboxes',
		get value() {
			return value;
		},
		set value(next) {
			value = next;
		},
		get errors() {
			return errors;
		},
		set errors(next) {
			errors = next;
		},
		get focused() {
			return focused;
		},
		set focused(next) {
			focused = next;
		},
		get name() {
			return name;
		},
		get disabled() {
			return disabled;
		},
		get readOnly() {
			return readOnly;
		},
		get required() {
			return required;
		},
		get visible() {
			return visible;
		},
		get messages() {
			return messages;
		},
		get validationMode() {
			return validationMode;
		},
		get validationDebounce() {
			return validationDebounce;
		},
		get onValidate() {
			return onValidate;
		},
		onValueChange: (next) => onValueChange?.(next ?? [])
	});
	const sides = ['source', 'target'] as const;
	const picks = { source: new SvelteSet<string>(), target: new SvelteSet<string>() };
	const blocked = $derived(!!field.readOnly || !!field.disabled);
	const labels = $derived({
		source: sourceLabel ?? t.transferAvailable,
		target: targetLabel ?? t.transferAssigned
	});
	const byId = $derived(new Map(items.map((row) => [row.value, row])));
	const assigned = $derived(new Set(field.value ?? []));
	const panes = $derived.by(() => {
		const source: Item[] = [],
			target: Item[] = [];
		for (const row of items) (assigned.has(row.value) ? target : source).push(row);
		return { source, target };
	});
	const submitted = $derived(panes.target.filter((row) => !row.disabled).map((row) => row.value));
	// A check belongs to one pane. Do not carry it along on a reset or external assignment.
	$effect(() => {
		for (const side of sides) {
			for (const id of picks[side]) {
				const row = byId.get(id);
				if (!row || row.disabled || assigned.has(id) !== (side === 'target'))
					picks[side].delete(id);
			}
		}
	});
	const chosen = (id: string) => {
		const row = byId.get(id);
		if (!row || row.disabled) return;
		const from = assigned.has(id) ? 'target' : 'source';
		const ids = new Set(picks[from].has(id) ? picks[from] : [id]);
		return {
			from,
			ids,
			label: ids.size > 1 ? t.resourceListSelectedCount(ids.size) : row.label
		} as const;
	};
	function select(side: TransferSide, rows: readonly Item[], selected: boolean) {
		if (blocked) return;
		const checked = picks[side];
		for (const row of rows)
			if (!row.disabled) {
				if (selected) checked.add(row.value);
				else checked.delete(row.value);
			}
	}
	let root = $state<HTMLDivElement>();
	let panels = $state<Partial<Record<TransferSide, { focusRow: (id: string) => Promise<void> }>>>(
		{}
	);
	const motion = createTransferMotion();
	$effect(() => () => motion.stop());
	let revision = 0;
	function move(from: TransferSide, ids: ReadonlySet<string>, drop?: DOMRect, focusId?: string) {
		if (blocked || !root) return;
		const moved = new Set(
			[...ids].filter(
				(id) => byId.has(id) && !byId.get(id)?.disabled && assigned.has(id) === (from === 'target')
			)
		);
		if (!moved.size) return;
		const to = from === 'source' ? 'target' : 'source';
		const current = ++revision;
		const animate = motion.capture(root, moved, drop);
		const next =
			to === 'target' ? [...assigned, ...moved] : [...assigned].filter((id) => !moved.has(id));
		field.setValue(next);
		for (const id of moved) picks[from].delete(id);
		announcer.announce(t.transferMoved(moved.size, labels[to]));
		void tick().then(async () => {
			if (!root?.isConnected || current !== revision) return;
			if (focusId !== undefined) await panels[to]?.focusRow(focusId);
			if (current === revision) animate?.();
		});
	}
	function transfer(id: string) {
		const selection = chosen(id);
		if (selection) move(selection.from, selection.ids, undefined, id);
	}
	const drag = transferDrag({ disabled: () => blocked || !draggable, resolve: chosen, drop: move });
</script>

{#snippet panel(side: TransferSide)}
	<TransferPane
		bind:this={panels[side]}
		{pageSize}
		{side}
		label={labels[side]}
		items={panes[side]}
		checked={picks[side]}
		select={(rows, marked) => select(side, rows, marked)}
		{transfer}
		{drag}
		{item}
		{classes}
		{size}
		{density}
		{color}
		{variant}
		{searchable}
		{draggable}
		disabled={!!field.disabled}
		readOnly={!!field.readOnly}
		{t}
		hint={id + '-hint'}
	/>
{/snippet}
<Field
	{field}
	as="fieldset"
	{size}
	{density}
	{form}
	theme={{ inputContainer: { base: 'grid min-w-0 w-full grid-cols-1' } }}
	{...rest}
>
	<div
		class={classes.root()}
		data-slot="transfer-list"
		data-readonly={presence(field.readOnly)}
		data-disabled={presence(field.disabled)}
	>
		<span class="sr-only" id={id + '-hint'}>{t.transferHint}</span>
		<div bind:this={root} class={classes.layout({ density })} {@attach drag.attachment}>
			{@render panel('source')}
			<div class={classes.actions()}>
				{#each sides as side (side)}
					{@const to = side === 'source' ? 'target' : 'source'}
					{@const icon = side === 'source' ? arrowRightIcon : arrowLeftIcon}
					<Button
						type="button"
						{size}
						{color}
						variant="ghost"
						label={t.transferInto(labels[to])}
						squared
						disabled={blocked || !picks[side].size}
						prefix={icon.withProps({
							class: '@max-[28rem]/transfer:rotate-90 @min-[28rem]/transfer:rtl:rotate-180'
						})}
						onclick={(event) =>
							move(
								side,
								picks[side],
								undefined,
								event.detail === 0 ? picks[side].values().next().value : undefined
							)}
					/>
				{/each}
			</div>
			{@render panel('target')}
			{#if drag.active}<span
					bind:this={drag.ghost}
					style:transform={drag.transform}
					aria-hidden="true"
					class={classes.ghost()}
				>
					{drag.active.label}
				</span>{/if}
		</div>
		<span class="sr-only" {...announcer.regionAttrs}>{announcer.message}</span>
		<FieldHiddenInputs {field} value={submitted} {form} />
	</div>
</Field>
