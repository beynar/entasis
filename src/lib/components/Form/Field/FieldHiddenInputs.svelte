<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18nResolver } from '$lib/i18n/scoped.svelte.js';

	const I18N = { locale: en.locale };
</script>

<script lang="ts" generics="T extends FieldType">
	import { DEV } from 'esm-env';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { getFirstTabbable } from '$lib/utils/focus.js';
	import { createListFilter } from '$lib/utils/listFilter.js';
	import type { FieldType, FieldValue } from './field.js';
	import { getFieldFormAttribute, mirrorFieldFiles } from './fieldNativeForm.svelte.js';
	import type { FieldHiddenInputsProps } from './fieldHiddenInputs.props.js';

	let {
		field,
		value,
		checked,
		files,
		name,
		required,
		disabled,
		form,
		id,
		autocomplete,
		options,
		onAutofill,
		readOnly
	}: FieldHiddenInputsProps<T> = $props();

	const t = useScopedI18nResolver(I18N);

	// One derived: a page of checkboxes or a table with a select in each row renders hundreds of
	// these, and what they read changes together.
	const input = $derived.by(() => {
		const values = (Array.isArray(value) ? value : value == null ? [] : [value]).map(String);
		const mode =
			files !== undefined
				? ('files' as const)
				: checked !== undefined
					? ('checked' as const)
					: autocomplete
						? ('autofill' as const)
						: ('values' as const);
		const isEmpty =
			files !== undefined
				? files.length === 0
				: mode === 'checked'
					? !checked
					: values.every((entry) => entry === '');
		const isRequired = Boolean(required ?? field.required);
		const isDisabled = Boolean(disabled ?? field.disabled);
		return {
			values,
			mode,
			isEmpty,
			isRequired,
			isDisabled,
			// FieldState names an unnamed field `${type}-input-${id}` so Form wiring stays unique. Only
			// a name the app gave, directly or through Form, is submitted, as for a native control.
			name: name ?? (field.name === `${field.type}-input-${field.id}` ? undefined : field.name),
			form: form ?? getFieldFormAttribute(field),
			reportId: id ?? `${field.id}-input`,
			// What the browser treats as a missing value, and so a blocked submit.
			isMissing: isRequired && !isDisabled && isEmpty
		};
	});
	const isReadOnly = () => Boolean(readOnly ?? field.readOnly);

	const focusControl = () => {
		const control = field.node?.isConnected ? field.node : null;
		(control ?? (field.rootNode && getFirstTabbable(field.rootNode)))?.focus();
	};

	// A blocked native submit (or reportValidity) focuses the first invalid control. When that is
	// one of these inputs, the report belongs to the field: it shows its own error and its control
	// takes focus. Firefox hides its bubble when the reported input loses focus, which only works
	// once its focus has settled, so the hand-off waits a task. A silent checkValidity() focuses
	// nothing, so it changes nothing here.
	const handOffReport = (event: FocusEvent & { currentTarget: HTMLInputElement }) => {
		const input = event.currentTarget;
		field.validate();
		setTimeout(() => {
			if (input.ownerDocument.activeElement === input) focusControl();
		});
	};

	// While a value is missing, the reportable input also carries a blank custom error. Chromium
	// and WebKit trim the message before showing their bubble, so a blank one shows nothing over
	// the field's own error, and the constraint never lapses: every submit stays blocked.
	const blankNativeReport: Attachment<HTMLInputElement> = (node) => {
		node.setCustomValidity(input.isMissing ? ' ' : '');
		// The inputs sit beside the control: a button may not contain interactive content, and a
		// click on an input inside it reaches the button as a second activation.
		if (DEV && node.parentElement?.closest('button')) {
			console.warn(
				'FieldHiddenInputs is rendered inside a <button>. Render it beside the control instead.'
			);
		}
	};

	// Keep the chooser empty so it can select the same file again. Only the files the
	// control accepted belong to the native form, including files added by a drop.
	const mirrorFiles: Attachment<HTMLInputElement> = (node) =>
		mirrorFieldFiles(field, () => {
			if (!files?.length) {
				node.value = '';
				return;
			}
			if (typeof DataTransfer === 'undefined') return;
			const transfer = new DataTransfer();
			for (const file of files) transfer.items.add(file);
			node.files = transfer.files;
		});

	// The checkbox only mirrors the field: a change that reaches it directly is undone.
	const keepChecked = (event: Event & { currentTarget: HTMLInputElement }) => {
		event.currentTarget.checked = Boolean(checked);
	};

	const matchOption = (text: string): string | undefined => {
		if (!options) return text;
		const byValue = options.find((option) => option.value === text);
		if (byValue) return byValue.value;
		const byLabel = options.find((option) => option.label === text);
		if (byLabel) return byLabel.value;
		const filter = createListFilter({ locale: t().locale });
		return options.find((option) => option.label !== undefined && filter.equals(option.label, text))
			?.value;
	};

	// The browser fills the text it knows (often a label such as "Canada"); it becomes the field's
	// value only when it names an option. Afterwards the input shows the field's value again,
	// whatever was typed into it.
	const applyAutofill = async (event: Event & { currentTarget: HTMLInputElement }) => {
		const node = event.currentTarget;
		const text = node.value.trim();
		if (text && text !== input.values[0] && !input.isDisabled && !isReadOnly()) {
			const match = matchOption(text);
			if (match !== undefined) {
				if (onAutofill) onAutofill(match);
				// Autofill is offered to single-value text fields, whose value is the option value.
				else field.setValue(match as FieldValue<T>);
			}
		}
		await tick();
		node.value = input.values[0] ?? '';
	};
</script>

{#if input.mode === 'files'}
	<input
		type="file"
		id={input.reportId}
		name={input.isEmpty ? undefined : input.name}
		multiple
		required={input.isRequired}
		disabled={input.isDisabled}
		form={input.form}
		tabindex={-1}
		aria-hidden="true"
		class="pointer-events-none sr-only"
		data-field-hidden-input=""
		onfocus={handOffReport}
		{@attach mirrorFiles}
		{@attach blankNativeReport}
	/>
{:else if input.mode === 'checked'}
	<input
		type="checkbox"
		id={input.reportId}
		name={input.name}
		value={input.values[0] ?? 'on'}
		{checked}
		required={input.isRequired}
		disabled={input.isDisabled}
		form={input.form}
		tabindex={-1}
		aria-hidden="true"
		class="sr-only"
		data-field-hidden-input=""
		onchange={keepChecked}
		onfocus={handOffReport}
		{@attach blankNativeReport}
	/>
{:else if input.mode === 'autofill'}
	<input
		type="text"
		id={input.reportId}
		name={input.name}
		value={input.values[0] ?? ''}
		{autocomplete}
		required={input.isRequired}
		disabled={input.isDisabled}
		form={input.form}
		tabindex={-1}
		aria-hidden="true"
		class="sr-only"
		data-field-hidden-input=""
		oninput={applyAutofill}
		onchange={applyAutofill}
		onfocus={handOffReport}
		{@attach blankNativeReport}
	/>
{:else}
	{#each input.values as entry, index (index)}
		<input
			type="hidden"
			name={input.name}
			value={entry}
			disabled={input.isDisabled}
			form={input.form}
			data-field-hidden-input=""
		/>
	{/each}
	{#if input.isMissing}
		<!-- Submits nothing (no name): it only stands for the missing value, so the browser blocks
		     the submit and reports it. -->
		<input
			id={input.reportId}
			value=""
			autocomplete="off"
			required
			form={input.form}
			tabindex={-1}
			aria-hidden="true"
			class="sr-only"
			data-field-hidden-input=""
			onfocus={handOffReport}
			{@attach blankNativeReport}
		/>
	{/if}
{/if}
