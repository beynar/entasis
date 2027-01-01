<script lang="ts">
	import { fieldTheme } from '../Field/fieldTheme.js';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { useFieldTheme } from '../Field/field.theme.js';
	import { createInputField } from '../Field/inputField.js';
	import type { SwitchProps } from './switch.props.js';
	import { useSwitchTheme } from './switch.theme.js';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { useTheme } from '$lib/components/Theme/theme.state.svelte.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		theme,
		size = 'normal',
		label,
		labelPosition,
		inputValue = 'true',
		inputAttrs,
		id: idProp,
		...rest
	}: SwitchProps = $props();
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, inputAttrs, generatedId));
	// Field falls back to a generated name so Form wiring stays unique. Only a name the app gave,
	// directly or through Form, is submitted: an unnamed switch submits nothing, like a checkbox.
	let generatedName: string | undefined;

	const field = createInputField(
		() => rest,
		{
			id,
			get name() {
				return rest.name || generatedName;
			},
			set name(v: string | undefined) {
				generatedName = v;
			},
			// Required means the switch must be on, as for Checkbox: an off switch is not an answer.
			onValidate: (checked) => {
				if (rest.required && !checked) return true;
				return rest.onValidate?.(checked) || false;
			},
			type: 'switch'
		},
		{
			value: [() => value, (v) => (value = v)],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	const classes = $derived(useSwitchTheme(theme));
	const fieldClasses = $derived(useFieldTheme(theme));
	const themeState = useTheme();
	let thumb = $state<HTMLSpanElement>();

	// As the thumb slides across it stretches along its path by the Theme's `stretch` token,
	// longest halfway (where the slide, on the same duration and an ease-in-out, is fastest), and
	// lands round. Nothing happens on press.
	const stretchThumb = () => {
		if (!thumb || themeState.preferReducesMotion || typeof thumb.animate !== 'function') return;
		thumb.animate(
			[
				{ scale: '1 1', easing: 'ease-in-out' },
				{ scale: `${themeState.motion.stretch} 1`, offset: 0.5, easing: 'ease-in-out' },
				{ scale: '1 1' }
			],
			{ duration: themeState.motion.duration.normal }
		);
	};

	// A read-only or disabled switch refuses the edit inside setValue.
	const toggle = () => {
		const before = field.value;
		field.value = !field.value;
		if (field.value !== before) stretchThumb();
	};
</script>

<Field
	{field}
	{labelPosition}
	label={labelPosition ? label : undefined}
	theme={fieldTheme(theme, classes.inputContainer, { size, disabled: field.disabled })}
	{...rest}
>
	<!-- A native button: Enter and Space toggle once (Space on release), a disabled switch takes no
	     focus, and the labels below are <label for>, so a click on one toggles it. The name comes
	     from the label, or from an `aria-label` in inputAttrs. -->
	<button
		{...inputAttrs}
		{...field.ariaAttrs({ role: 'switch', attrs: inputAttrs })}
		bind:this={field.node}
		id={field.id}
		type="button"
		role="switch"
		aria-checked={!!field.value}
		disabled={field.disabled}
		data-checked={!!field.value}
		data-readonly={field.readOnly ? '' : undefined}
		class={classes.toggle({
			checked: !!field.value,
			size,
			disabled: field.disabled,
			readOnly: field.readOnly
		})}
		onclick={(event) => {
			inputAttrs?.onclick?.(event);
			if (!event.defaultPrevented) toggle();
		}}
		onfocus={(event) => {
			inputAttrs?.onfocus?.(event);
			field.focused = true;
		}}
		onblur={(event) => {
			inputAttrs?.onblur?.(event);
			field.focused = false;
		}}
	>
		<span
			bind:this={thumb}
			class={classes.thumb({
				checked: !!field.value,
				size
			})}
			data-checked={!!field.value}
		></span>
	</button>
	<!-- Beside the button, not inside it: a button may not contain interactive content. -->
	<FieldHiddenInputs {field} checked={!!field.value} value={inputValue} />
	{#snippet suffix()}
		{#if !labelPosition}
			<Slot
				as="label"
				attrs={{ id: field.labelId, for: field.id }}
				render={label}
				class={fieldClasses.label({ required: field.required, disabled: field.disabled })}
			/>
		{/if}
	{/snippet}
</Field>
