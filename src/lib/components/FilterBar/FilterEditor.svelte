<script lang="ts" module>
	import type { Messages } from '$lib/i18n/en.js';
	import * as en from '$lib/i18n/en.messages.js';
	import { FILTER_RULE_I18N } from './filterBar.editor.js';

	/** The English words shown here; the owner, which resolves `t`, spreads them into its own. */
	export const FILTER_EDITOR_I18N = {
		...FILTER_RULE_I18N,
		confirmationCancel: en.confirmationCancel,
		filterApply: en.filterApply,
		filterField: en.filterField,
		filterOperator: en.filterOperator,
		filterSaveView: en.filterSaveView,
		filterValue: en.filterValue,
		filterViewName: en.filterViewName
	};

	type FilterEditorMessages = Pick<Messages, keyof typeof FILTER_EDITOR_I18N>;
</script>

<script lang="ts">
	import { useTheme } from '../Theme/theme.state.svelte.js';
	import { untrack } from 'svelte';
	import { createId } from '$lib/utils/id.js';
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { getCalendarDateKey } from '../Form/Calendar/useCalendar.svelte.js';
	import type { Colors, Sizes } from '$lib/types/theme.js';
	import Button from '../Button/Button.svelte';
	import Select from '../Form/Select/Select.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import NumberInput from '../Form/NumberInput/NumberInput.svelte';
	import DateInput from '../Form/DateInput/DateInput.svelte';
	import Combobox from '../Form/Combobox/Combobox.svelte';
	import type { FilterField, FilterRule, FilterOperator } from './filterBar.props.js';
	import { operatorLabels, operatorsFor, readDay, type EditorTarget } from './filterBar.editor.js';
	import type { useFilterBarTheme } from './filterBar.theme.js';

	let {
		target,
		fields,
		classes,
		size,
		color,
		t,
		onApply,
		onSave,
		close
	}: {
		target: EditorTarget;
		fields: readonly FilterField[];
		classes: ReturnType<typeof useFilterBarTheme>;
		size: Sizes;
		color: Colors;
		t: FilterEditorMessages;
		onApply: (rule: FilterRule) => void;
		onSave: (name: string) => void;
		close: () => void;
	} = $props();

	const layout = useTheme();
	const initial = untrack(() => (target.kind === 'rule' ? target.rule : undefined));
	let key = $state(untrack(() => initial?.field ?? fields[0]?.key));
	let field = $derived(fields.find((item) => item.key === key));
	const fieldOptions = $derived(fields.map(({ key: value, label }) => ({ value, label })));
	const labels = $derived(operatorLabels(t));
	const operators = $derived(
		field ? operatorsFor(field).map((value) => ({ value, label: labels[value] })) : []
	);
	let op = $state<FilterOperator | undefined>(initial?.operator);
	const operator = $derived(
		operators.find(({ value }) => value === op)?.value ?? operators[0]?.value
	);
	const needsValue = $derived(operator !== 'empty' && operator !== 'notEmpty');
	let value = $state<FilterRule['value']>(initial?.value);
	let valueLabel = $state(initial?.valueLabel);
	const date = $derived(field?.type === 'date' ? readDay(value) : null);
	let name = $state('');
	const valid = $derived(
		target.kind === 'save'
			? !!name.trim()
			: field &&
					operator &&
					(!needsValue ||
						(field.type === 'date'
							? !!date
							: value !== undefined && (typeof value !== 'string' || value.trim() !== '')))
	);
	function changeField(next: string | null) {
		if (next === null || next === key) return;
		key = next;
		op = undefined;
		value = undefined;
		valueLabel = undefined;
	}
	function apply() {
		if (!valid) return;
		if (target.kind === 'save') onSave(name.trim());
		else if (operator && field) {
			const rule: FilterRule = { id: initial?.id ?? createId('rule'), field: field.key, operator };
			if (needsValue) {
				rule.value = value;
				if (valueLabel !== undefined) rule.valueLabel = valueLabel;
			}
			onApply(rule);
		}
		close();
	}
	function enter(e: KeyboardEvent) {
		if (e.key !== 'Enter' || e.defaultPrevented || isCompositionKey(e)) return;
		e.preventDefault();
		apply();
	}
</script>

<div class={classes.editor({ sheet: layout.isMobile })}>
	{#if target.kind === 'save'}
		<TextInput
			{size}
			label={t.filterViewName}
			value={name}
			onValueChange={(v) => (name = v ?? '')}
			inputAttrs={{ onkeydown: enter }}
		/>
	{:else}
		<Select
			{size}
			label={t.filterField}
			items={fieldOptions}
			value={key ?? null}
			onValueChange={changeField}
			clearable={false}
		/>
		{#if field}
			<Select
				{size}
				label={t.filterOperator}
				items={operators}
				value={operator ?? null}
				onValueChange={(v) => (op = operators.find((item) => item.value === v)?.value)}
				clearable={false}
			/>
			{#if needsValue}
				{#key key}
					{#if field.type === 'select'}
						<Combobox
							{size}
							label={t.filterValue}
							items={field.items}
							value={typeof value === 'string' ? value : null}
							getValueOption={field.getValueOption ??
								((v) => (value === v ? { value: v, label: valueLabel ?? v } : undefined))}
							onValueChange={(v) => {
								value = v.value ?? undefined;
								valueLabel = v.option?.label;
							}}
						/>
					{:else if field.type === 'boolean'}
						<Select
							{size}
							label={t.filterValue}
							items={[
								{ value: 'yes', label: t.filterYes },
								{ value: 'no', label: t.filterNo }
							]}
							value={value === undefined ? null : value ? 'yes' : 'no'}
							onValueChange={(v) => (value = v === null ? undefined : v === 'yes')}
							clearable={false}
						/>
					{:else if field.type === 'number'}
						<NumberInput
							{size}
							label={t.filterValue}
							value={typeof value === 'number' ? value : null}
							onValueChange={(v) => (value = v ?? undefined)}
							onValueCommit={({ value: next, reason }) => {
								if (reason === 'keyboard') {
									value = next ?? undefined;
									apply();
								}
							}}
						/>
					{:else if field.type === 'date'}
						<DateInput
							{size}
							label={t.filterValue}
							value={date}
							onValueChange={(v) => (value = v ? getCalendarDateKey(v) : undefined)}
						/>
					{:else}
						<TextInput
							{size}
							label={t.filterValue}
							value={typeof value === 'string' ? value : ''}
							onValueChange={(v) => (value = v ?? undefined)}
							inputAttrs={{ onkeydown: enter }}
						/>
					{/if}
				{/key}
			{/if}
		{/if}
	{/if}
	<div class={classes.actions()}>
		<Button {size} variant="ghost" onclick={close}>{t.confirmationCancel}</Button>
		<Button {size} {color} disabled={!valid} onclick={apply}>
			{target.kind === 'save' ? t.filterSaveView : t.filterApply}
		</Button>
	</div>
</div>
