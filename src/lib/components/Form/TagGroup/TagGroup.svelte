<script lang="ts" generics="Option extends TagGroupOption">
	import { untrack } from 'svelte';
	import Chip from '../../Chip/Chip.svelte';
	import { fieldTheme } from '../Field/fieldTheme.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import { createInputField } from '../Field/inputField.js';
	import type { TagGroupOption, TagGroupProps, TagGroupValue } from './tagGroup.props.js';
	import { useTagGroupTheme } from './tagGroup.theme.js';
	import { useDefaultColor } from '../../Theme/theme.state.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		items,
		multiple = false,
		color,
		unselectedColor = 'neutral',
		selectedVariant = 'soft',
		unselectedVariant = 'outline',
		size = 'normal',
		theme,
		chipTheme,
		label,
		fieldAttrs,
		class: className,
		id: idProp,
		...rest
	}: TagGroupProps<Option> = $props();
	const valueState = createBindableValue<TagGroupValue>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	const resolvedColor = $derived(useDefaultColor(color));

	/** A list with nothing to clean is returned as it is: Form writes back what it reads. */
	const toValues = (nextValue: TagGroupValue | undefined): string[] => {
		if (!Array.isArray(nextValue)) return nextValue ? [nextValue] : [];
		const values = [...new Set(nextValue.filter(Boolean))];
		return values.length === nextValue.length ? nextValue : values;
	};

	const normalizeValue = (nextValue: TagGroupValue | undefined): TagGroupValue => {
		const values = toValues(nextValue);
		return multiple ? values : (values[0] ?? null);
	};

	const normalizedValue = $derived(normalizeValue(valueState.value));
	const selectedValues = $derived(toValues(normalizedValue));
	const classes = $derived(useTagGroupTheme(theme));

	const field = createInputField(
		() => rest,
		{
			id,
			onValueChange: (nextValue) => {
				rest.onValueChange?.(normalizeValue(nextValue));
			},
			onValidate: (nextValue) => rest.onValidate?.(normalizeValue(nextValue)) || false,
			type: 'tag-group'
		},
		{
			value: [
				() => normalizedValue,
				(nextValue) => {
					valueState.value = normalizeValue(nextValue);
				}
			],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	const isSelected = (optionValue: string) => selectedValues.includes(optionValue);

	const setSelected = (option: Option) => {
		if (field.disabled || option.disabled) return;
		const selected = isSelected(option.value);
		if (multiple) {
			field.value = selected
				? selectedValues.filter((selectedValue) => selectedValue !== option.value)
				: [...selectedValues, option.value];
		} else {
			field.value = selected ? null : option.value;
		}
	};

	const handleFocusOut = (event: FocusEvent) => {
		const currentTarget = event.currentTarget as HTMLElement;
		const nextTarget = event.relatedTarget;
		if (!(nextTarget instanceof Node) || !currentTarget.contains(nextTarget)) {
			field.focused = false;
		}
	};
</script>

<Field
	fieldAttrs={{
		...fieldAttrs
	}}
	as="fieldset"
	{field}
	{label}
	class={classes.root({ className })}
	theme={fieldTheme(theme, classes.inputContainer, { disabled: field.disabled })}
	{...rest}
>
	<div
		id={`${field.id}-group`}
		role="group"
		aria-disabled={field.disabled}
		class={classes.list({ size })}
		onfocusin={() => (field.focused = true)}
		onfocusout={handleFocusOut}
	>
		{#if multiple}
			{#each selectedValues as selectedValue (selectedValue)}
				<input type="hidden" name={field.name} value={selectedValue} disabled={field.disabled} />
			{/each}
		{:else if selectedValues[0]}
			<input type="hidden" name={field.name} value={selectedValues[0]} disabled={field.disabled} />
		{/if}

		{#each items as option (option.value)}
			{@const selected = isSelected(option.value)}
			{@const itemDisabled = field.disabled || option.disabled}
			<Chip
				{size}
				type="button"
				color={option.color ?? (selected ? resolvedColor : unselectedColor)}
				variant={option.variant ?? (selected ? selectedVariant : unselectedVariant)}
				prefix={option.icon}
				theme={chipTheme}
				{selected}
				class={classes.item({ className: classes.chip() })}
				disabled={itemDisabled}
				onclick={() => setSelected(option)}
			>
				{option.label ?? option.value}
			</Chip>
		{/each}
	</div>
</Field>
