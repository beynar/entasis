<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		hide: en.hide,
		password: en.password,
		passwordFair: en.passwordFair,
		passwordGood: en.passwordGood,
		passwordStrength: en.passwordStrength,
		passwordStrong: en.passwordStrong,
		passwordWeak: en.passwordWeak,
		show: en.show
	};
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import IconSwap from '$lib/transitions/IconSwap.svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { tick } from 'svelte';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import FieldActionButton from '../Field/FieldActionButton.svelte';
	import { createFieldState } from '../Field/field.state.svelte.js';
	import type { PasswordInputProps } from './passwordInput.props.js';
	import {
		getPasswordStrength,
		passwordStrengths,
		type PasswordStrength
	} from './passwordStrength.js';
	import { usePasswordInputTheme } from './passwordInput.theme.js';
	import { eyeClosedIcon } from '$lib/components/Icons/eyeClosed.js';
	import { eyeIcon } from '$lib/components/Icons/eye.js';

	const DEFAULT_MIN_LENGTH = 6;

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		required = false,
		placeholder = '',
		theme,
		disabled,
		readOnly,
		messages,
		name,
		onValidate,
		onValueChange,
		visible,
		autocomplete,
		minLength,
		strength = false,
		inputAttrs,
		id: idProp,
		...rest
	}: PasswordInputProps = $props();
	const t = $derived(useScopedI18n(I18N));
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	// A sign-in field must accept whatever password the account already has, so the default
	// minimum is skipped for `current-password`. An explicit `minLength` always applies.
	const resolvedMinLength = $derived(
		minLength ?? (autocomplete === 'current-password' ? 0 : DEFAULT_MIN_LENGTH)
	);

	let showPassword = $state(false);
	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, inputAttrs, generatedId));

	const field = createFieldState({
		id,
		get value() {
			return value;
		},
		set value(v) {
			value = v;
		},
		get errors() {
			return errors;
		},
		set errors(v: string[] | boolean) {
			errors = v;
		},
		get focused() {
			return focused;
		},
		set focused(v: boolean) {
			focused = v;
		},
		onValueChange: (v) => onValueChange?.(v ?? ''),
		get disabled() {
			return disabled;
		},
		get readOnly() {
			return readOnly;
		},
		get messages() {
			return messages;
		},
		get required() {
			return required;
		},
		get name() {
			return name;
		},
		get onValidate() {
			return onValidate;
		},
		get visible() {
			return visible;
		},
		// The field's own minimum replaces the built-in `password` schema's 6 characters (kept for
		// custom password controls and `fieldSchemas`), so `isValid`, `validate()` and Form
		// submission agree. An empty value reports presence alone, and `onValidate` runs only once
		// the length passes.
		get minLength() {
			return resolvedMinLength;
		},
		type: 'password'
	});

	const classes = $derived(usePasswordInputTheme(theme));

	const level = $derived(
		strength && field.value
			? (strength === true ? getPasswordStrength : strength)(field.value)
			: undefined
	);
	const strengthId = `${id}-strength`;
	// The input is described by its strength as well, for a person who comes back to it.
	const describedAttrs = $derived(
		level
			? {
					...inputAttrs,
					'aria-describedby': `${inputAttrs?.['aria-describedby'] ?? ''} ${strengthId}`.trim()
				}
			: inputAttrs
	);
	const strengthLabels = $derived<Record<PasswordStrength, string>>({
		weak: t.passwordWeak,
		fair: t.passwordFair,
		good: t.passwordGood,
		strong: t.passwordStrong
	});

	const togglePasswordVisibility = async () => {
		const input = field.node instanceof HTMLInputElement ? field.node : null;
		const selectionStart = input?.selectionStart;
		const selectionEnd = input?.selectionEnd;
		const selectionDirection = input?.selectionDirection ?? 'none';

		showPassword = !showPassword;
		await tick();

		if (input && selectionStart != null && selectionEnd != null) {
			input.focus({ preventScroll: true });
			input.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
		}
	};
</script>

<Field
	{field}
	size={rest.size}
	theme={{
		...(theme || {}),
		inputContainer: {
			...(theme?.inputContainer || {}),
			base: classes.inputContainer({
				class: theme?.inputContainer?.base,
				disabled: field.disabled,
				size: rest.size
			})
		}
	}}
	{...rest}
	feedback={strength ? strengthMeter : undefined}
>
	<input
		{...inputAttrs}
		type={showPassword ? 'text' : 'password'}
		{id}
		name={field.name}
		{autocomplete}
		bind:value={field.value}
		bind:this={field.node}
		{placeholder}
		class={classes.input({ disabled: field.disabled, size: rest.size })}
		disabled={field.disabled}
		{...field.ariaAttrs({ role: 'textbox', native: 'text', attrs: describedAttrs })}
		onkeydown={(event) => {
			inputAttrs?.onkeydown?.(event);
			// The reveal button is out of the Tab order (Tab goes to the next field); Alt+F8, the
			// shortcut Windows and Edge use for their own reveal button, toggles it from the input.
			if (event.defaultPrevented || !event.altKey || event.key !== 'F8') return;
			event.preventDefault();
			togglePasswordVisibility();
		}}
	/>
	<FieldActionButton
		active={showPassword}
		size={rest.size}
		label={showPassword ? `${t.hide} ${t.password}` : `${t.show} ${t.password}`}
		pressed={showPassword}
		disabled={field.disabled}
		prefix={eyeSwap}
		onclick={togglePasswordVisibility}
	/>
</Field>

<!-- The eye opens and closes through a blurred crossfade rather than a cut. -->
{#snippet eyeSwap()}
	<IconSwap swapped={showPassword}>
		{#snippet from()}{@render eyeClosedIcon()}{/snippet}
		{#snippet to()}{@render eyeIcon()}{/snippet}
	</IconSwap>
{/snippet}

<!-- The bars and the word are drawn once and said once. -->
{#snippet strengthMeter()}
	<div data-slot="password-strength" data-strength={level} class={classes.strength()}>
		{#each passwordStrengths as step, index (step)}
			<span
				aria-hidden="true"
				class={classes.strengthBar({
					level: level && index <= passwordStrengths.indexOf(level) ? level : 'none'
				})}
			></span>
		{/each}
		<!-- Every word holds its width, so the bars keep theirs while someone types. -->
		<span aria-hidden="true" class={classes.strengthLabel()}>
			{#each passwordStrengths as step (step)}
				<span class={step === level ? undefined : 'invisible'}>{strengthLabels[step]}</span>
			{/each}
		</span>
		<span id={strengthId} role="status" class="sr-only">
			{level ? t.passwordStrength(strengthLabels[level]) : ''}
		</span>
	</div>
{/snippet}
