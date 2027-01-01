<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { FILTER_EDITOR_I18N } from './FilterEditor.svelte';

	const I18N = {
		...FILTER_EDITOR_I18N,
		and: en.and,
		clear: en.clear,
		dataTableClearFilters: en.dataTableClearFilters,
		filter: en.filter,
		filterAddGroup: en.filterAddGroup,
		filterAddRule: en.filterAddRule,
		filterChangeJoin: en.filterChangeJoin,
		filterGroup: en.filterGroup,
		filterLocked: en.filterLocked,
		filterModified: en.filterModified,
		filterOr: en.filterOr,
		filterViews: en.filterViews,
		remove: en.remove
	};
</script>

<script lang="ts">
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	import { createId } from '$lib/utils/id.js';
	import { useDefaultDensity, useDefaultColor } from '../Theme/theme.state.svelte.js';
	import Popover from '../Popover/Popover.svelte';
	import type { PopoverApi } from '../Popover/popover.api.js';
	import Select from '../Form/Select/Select.svelte';
	import Button from '../Button/Button.svelte';
	import { bookmarkSimpleIcon } from '../Icons/bookmarkSimple.js';
	import { lockSimpleIcon } from '../Icons/lockSimple.js';
	import { plusIcon } from '../Icons/plus.js';
	import { xIcon } from '../Icons/x.js';
	import { stackSimpleIcon } from '../Icons/stackSimple.js';
	import FilterEditor from './FilterEditor.svelte';
	import { displayValue, operatorLabels, type EditorTarget } from './filterBar.editor.js';
	import { sameFilters, snapshot, updateGroup } from './filterBar.query.js';
	import type { FilterBarProps, FilterQuery, FilterRule } from './filterBar.props.js';
	import { useFilterBarTheme } from './filterBar.theme.js';

	let {
		fields,
		locked = [],
		views = [],
		view = $bindable(),
		onViewChange,
		onSaveView,
		value = $bindable(),
		defaultValue = { join: 'and', rules: [] },
		onValueChange,
		disabled = false,
		readOnly = false,
		groupable = true,
		size = 'normal',
		density: densityProp,
		color: colorProp,
		variant = 'soft',
		class: className,
		theme,
		i18n
	}: FilterBarProps = $props();
	const t = $derived(useScopedI18n(I18N, i18n));
	const classes = $derived(useFilterBarTheme(theme));
	const density = $derived(useDefaultDensity(densityProp));
	const color = $derived(useDefaultColor(colorProp));
	const editable = $derived(!disabled && !readOnly);
	const queryState = createBindableValue<FilterQuery>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);
	const labels = $derived(operatorLabels(t));
	const byKey = $derived(new Map(fields.map((field) => [field.key, field])));
	const activeView = $derived.by(() => {
		if (view === null) return null;
		const selected = views.find((item) => item.value === view);
		if (selected && sameFilters(selected.query, queryState.value)) return selected.value;
		return views.find((item) => sameFilters(item.query, queryState.value))?.value ?? null;
	});
	const viewItems = $derived(views.map(({ value, label }) => ({ value, label })));
	let open = $state(false);
	$effect(() => {
		if (!editable) open = false;
	});
	// The first chip, or Add filter in an empty bar, is the entry point before hydration.
	const first = $derived.by(() => {
		if (locked.length) return locked[0];
		let node: FilterQuery['rules'][number] | undefined = queryState.value.rules[0];
		while (node && 'rules' in node) node = node.rules[0];
		return node;
	});

	const navigation = useNavigation({
		renderedItems: () => ({ count: disabled ? 0 : 1 }),
		enabled: () => !disabled,
		enableHoverFocus: false,
		orientation: 'horizontal',
		disabledItemsFocusable: true,
		focusableContainer: false,
		preventKeyboardDefault: false
	});

	function change(next: FilterQuery, nextView: string | null = null) {
		if (!editable || next === queryState.value) return;
		view = nextView;
		queryState.value = next;
		onValueChange?.(next);
	}
	function selectView(key: string | null) {
		const selected = views.find((item) => item.value === key);
		if (!editable || !selected) return;
		change(snapshot(selected.query), selected.value);
		onViewChange?.(selected);
	}
	function apply(target: EditorTarget, rule: FilterRule) {
		if (target.kind === 'save') return;
		change(
			updateGroup(queryState.value, target.group, (group) => {
				const edit = target.kind === 'rule' && target.rule?.id;
				const node =
					target.kind === 'group'
						? { id: createId('group'), join: 'or' as const, rules: [rule] }
						: rule;
				return {
					...group,
					rules: edit
						? group.rules.map((item) => (item.id === edit ? rule : item))
						: [...group.rules, node]
				};
			})
		);
	}
	function remove(group: string | undefined, id?: string) {
		change(
			updateGroup(queryState.value, group, (query) => ({
				...query,
				rules: id === undefined ? [] : query.rules.filter((rule) => rule.id !== id)
			}))
		);
	}
</script>

{#snippet chip(api: PopoverApi<EditorTarget>, rule: FilterRule, group?: string, fixed = false)}
	{@const field = byKey.get(rule.field)}
	{@const text = displayValue(field, rule, t)}
	{@const label = field?.label ?? rule.field}
	<span
		data-rule-id={rule.id}
		data-color={color}
		data-locked={presence(fixed)}
		class={classes.chip({ size, variant, locked: fixed })}
	>
		<button
			type="button"
			class={classes.rule({ variant })}
			{disabled}
			tabindex={rule === first ? navigation.tabIndexAt(0) : -1}
			aria-disabled={fixed || readOnly || undefined}
			{@attach navigation.itemReference}
			{@attach !fixed && editable
				? api.triggerFor(() => ({ kind: 'rule', rule, group }))
				: undefined}
		>
			{#if fixed}{@render lockSimpleIcon({ class: 'size-3 shrink-0' })}<span class="sr-only">
					{t.filterLocked}
				</span>{/if}
			<span class="text-neutral/70 truncate">{label}</span>
			<span class="text-neutral/70 shrink-0">{labels[rule.operator]}</span>
			{#if text}<bdi class="truncate font-medium">{text}</bdi>{/if}
		</button>
		{#if !fixed && !readOnly}
			<button
				type="button"
				{disabled}
				tabindex="-1"
				class={classes.remove()}
				aria-label={t.remove([label, labels[rule.operator], text].join(' ').trim())}
				{@attach navigation.itemReference}
				onclick={() => remove(group, rule.id)}
			>
				{@render xIcon({ class: 'size-3' })}
			</button>
		{/if}
	</span>
{/snippet}
{#snippet rules(api: PopoverApi<EditorTarget>, query: FilterQuery, group?: string)}
	{#each query.rules as node, index (node.id)}
		{#if index > 0}
			{@const next = query.join === 'and' ? 'or' : 'and'}
			<button
				type="button"
				{disabled}
				aria-disabled={readOnly || undefined}
				class={classes.join({ size })}
				tabindex="-1"
				aria-label={[
					query.join === 'and' ? t.and : t.filterOr,
					t.filterChangeJoin(next === 'and' ? t.and : t.filterOr)
				].join(', ')}
				{@attach navigation.itemReference}
				onclick={() =>
					change(updateGroup(queryState.value, group, (query) => ({ ...query, join: next })))}
			>
				{query.join === 'and' ? t.and : t.filterOr}
			</button>
		{/if}
		{#if 'rules' in node}
			<div
				role="group"
				aria-label={t.filterGroup}
				data-join={node.join}
				class={classes.group({ density })}
			>
				{@render rules(api, node, node.id)}
			</div>
		{:else}
			{@render chip(api, node, group)}
		{/if}
	{/each}
	{#if !readOnly}
		<button
			type="button"
			data-color={color}
			class={classes.action({ size, accent: true })}
			disabled={disabled || !fields.length}
			aria-label={t.filterAddRule}
			tabindex={!first && !group && fields.length ? navigation.tabIndexAt(0) : -1}
			{@attach navigation.itemReference}
			{@attach api.triggerFor(() => ({ kind: 'rule', group }))}
		>
			{@render plusIcon({ class: 'size-4' })}{#if group === undefined}{t.filter}{/if}
		</button>
		{#if groupable}
			<button
				type="button"
				class={classes.action({ size })}
				disabled={disabled || !fields.length}
				aria-label={t.filterAddGroup}
				tabindex="-1"
				{@attach navigation.itemReference}
				{@attach api.triggerFor(() => ({ kind: 'group', group }))}
			>
				{@render stackSimpleIcon({ class: 'size-4' })}{#if group === undefined}{t.filterGroup}{/if}
			</button>
		{/if}
		{#if !group && query.rules.length}
			<button
				type="button"
				class={classes.action({ size })}
				{disabled}
				tabindex="-1"
				aria-label={t.dataTableClearFilters}
				{@attach navigation.itemReference}
				onclick={() => remove(undefined)}
			>
				{t.clear}
			</button>
		{/if}
	{/if}
{/snippet}

<div
	data-slot="filter-bar"
	data-disabled={presence(disabled)}
	data-readonly={presence(readOnly)}
	class={classes.root({ density, className })}
>
	<Popover
		bind:open
		haspopup="dialog"
		mobileSheet
		label={t.filter}
		focusOnOpen="first"
		position="bottom-start"
	>
		{#snippet trigger(api: PopoverApi<EditorTarget>)}
			{#if views.length || onSaveView}
				<div class={classes.views({ density })}>
					{#if views.length}
						<div class="max-w-full min-w-0">
							<Select
								{size}
								{density}
								{disabled}
								{readOnly}
								mobileSheet
								items={viewItems}
								value={activeView}
								placeholder={t.filterModified}
								triggerAttrs={{ 'aria-label': t.filterViews }}
								clearable={false}
								onValueChange={selectView}
							/>
						</div>
					{/if}
					{#if onSaveView && !readOnly}
						<Button
							{size}
							{disabled}
							{color}
							variant="ghost"
							prefix={bookmarkSimpleIcon}
							{@attach api.triggerFor(() => ({ kind: 'save' }))}
						>
							{t.filterSaveView}
						</Button>
					{/if}
				</div>
			{/if}
			<div
				role="toolbar"
				aria-label={t.filter}
				aria-disabled={disabled || undefined}
				data-join={queryState.value.join}
				class={classes.toolbar({ size, density })}
				{@attach navigation.containerReference}
			>
				{#each locked as rule (rule.id)}
					{@render chip(api, rule, undefined, true)}
				{/each}
				{@render rules(api, queryState.value)}
			</div>
		{/snippet}
		{#snippet children(api: PopoverApi<EditorTarget>)}
			{#if api.payload && editable}
				{@const target = api.payload}
				{#key api.activeTrigger}
					<FilterEditor
						{target}
						{fields}
						{classes}
						{size}
						{color}
						{t}
						onApply={(rule) => apply(target, rule)}
						onSave={(label) => onSaveView?.({ label, query: snapshot(queryState.value) })}
						close={() => api.close({ reason: 'close-press' })}
					/>
				{/key}
			{/if}
		{/snippet}
	</Popover>
</div>
