<script lang="ts" generics="I extends FormInputs">
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { getContext, untrack } from 'svelte';
	import { useCardTheme } from '$lib/components/Card/card.theme.js';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { cx } from '$lib/utils/cva/index.js';
	import type { FormInputs, FormInput, FormRenderableInput } from './form.js';
	import FormActions from './FormActions.svelte';
	import FormFieldRenderer from './FormFieldRenderer.svelte';
	import FormInputRenderer from './FormInputRenderer.svelte';
	import type { FormProps } from './form.props.js';
	import { useFormTheme } from './form.theme.js';
	import { useForm, type FormState } from './form.state.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { fetchFormEditors } from './form.editors.js';
	import { isRegisteredFormInput } from './form.registry.js';
	import { formCardSurfaceContextKey, type FormCardSurfaceContext } from './form.context.js';
	import FieldGroup from '../Field/FieldGroup.svelte';
	import { provideFieldGroup } from '../Field/field.state.svelte.js';
	import { presence } from '$lib/utils/stateAttributes.js';
	let {
		inputs,
		onSubmit,
		defaultValue = {},
		value = $bindable(),
		onValueChange,
		class: className,
		header,
		title,
		description,
		children,
		footer,
		form = $bindable(),
		size = 'normal',
		density: densityProp,
		variant = 'plain',
		layout = 'vertical',
		actions,
		theme,
		disabled = false,
		readOnly = false,
		validationMode,
		validationDebounce,
		errors,
		tool
	}: FormProps<I> = $props();

	const density = $derived(useDefaultDensity(densityProp));
	// Every field below shares the form's disabled and read-only state.
	provideFieldGroup({
		get disabled() {
			return disabled;
		},
		get readOnly() {
			return readOnly;
		}
	});
	const valueState = createBindableValue(
		() => value,
		(nextValue) => {
			value = nextValue;
		},
		() => defaultValue
	);

	const formState = useForm({
		get inputs() {
			return inputs;
		},
		get onSubmit() {
			return onSubmit;
		},
		get value() {
			return valueState.value;
		},
		set value(v) {
			valueState.value = v;
		},
		get onValueChange() {
			return onValueChange;
		},
		get validationMode() {
			return validationMode;
		},
		get validationDebounce() {
			return validationDebounce;
		},
		get errors() {
			return errors;
		}
	});
	if (form !== formState) form = formState;
	untrack(() => fetchFormEditors(inputs));
	useWebMCPExposure(
		() => import('./form.webmcp.js'),
		{
			form: formState as unknown as FormState<FormInputs>,
			get tool() {
				return tool;
			},
			get title() {
				return title;
			},
			get description() {
				return description;
			},
			get canSubmit() {
				return Boolean(onSubmit);
			}
		},
		() => !disabled
	);
	// An agent submits through the form's own tool, and a form kept from agents keeps its buttons
	// from them too. Without `onSubmit`, the actions are what acts on the form.
	const actionsTool = $derived(tool === false || onSubmit ? false : undefined);
	const inputsEntries = $derived(Object.entries<FormInput>(inputs));
	const visibleInputsEntries = $derived(
		inputsEntries.filter(([, input]) =>
			input.type === 'group' ? formState.isGroupVisible(input) : formState.isFieldVisible(input)
		)
	);
	const labelPosition = $derived(layout === 'horizontal' ? 'left' : undefined);
	const hasSectionBorders = $derived(variant !== 'plain');
	const cardSurfaceContext = getContext<FormCardSurfaceContext>(formCardSurfaceContextKey);
	const hasCardSurface = $derived(variant === 'card' && !cardSurfaceContext?.isOwned);
	const cardTextVariant = $derived(hasCardSurface ? 'solid' : 'ghost');

	const classes = $derived(useFormTheme(theme));
	const cardClasses = $derived(useCardTheme());
</script>

{#snippet headerSnippet()}
	<Slot
		render={title}
		payload={form}
		class={cx(
			cardClasses.title({ size, variant: cardTextVariant }),
			classes.formTitle({ size, variant })
		)}
	/>
	<Slot
		render={description}
		payload={formState}
		class={cx(
			cardClasses.description({ size, variant: cardTextVariant }),
			classes.formDescription({ size, variant })
		)}
	/>
{/snippet}
{#snippet inputSnippet(name: string, input: FormRenderableInput, itemClass?: string)}
	{#if input.type === 'action'}
		<FormActions
			actions={input.actions}
			form={formState}
			tool={actionsTool}
			{size}
			{density}
			label={input.label}
			description={input.description}
			labelPosition={input.labelPosition ?? labelPosition}
			class={classes.formActions({
				density,
				alignment: (input.labelPosition ?? labelPosition) === 'left' ? 'end' : 'start'
			})}
			containerClass={classes.formAction({
				className: [input.class, itemClass].filter(Boolean).join(' ')
			})}
		/>
	{:else if input.type === 'custom'}
		<Slot
			render={input.snippet}
			payload={formState}
			class={classes.formCustom({
				className: [input.class, itemClass].filter(Boolean).join(' ')
			})}
		/>
	{:else if input.type === 'field' || isRegisteredFormInput(input)}
		<FormFieldRenderer {name} {input} {size} {density} {labelPosition} {itemClass} />
	{:else}
		<FormInputRenderer {name} {input} {size} {density} {labelPosition} {itemClass} />
	{/if}
{/snippet}
<div
	role="form"
	{@attach formState.keyboardNavigation}
	data-size={size}
	data-density={density}
	data-variant={variant}
	data-color={hasCardSurface ? 'neutral' : undefined}
	data-layout={layout}
	data-disabled={presence(disabled)}
	data-readonly={presence(readOnly)}
	class={cx(
		hasCardSurface
			? cardClasses.root({
					color: 'neutral',
					variant: 'solid',
					size,
					density,
					clickable: false,
					disabled: false
				})
			: undefined,
		classes.root({ density, variant, layout, className })
	)}
>
	<Slot
		render={header ? header : title || description ? headerSnippet : undefined}
		payload={formState}
		class={cx(
			variant === 'card'
				? cardClasses.header({
						density,
						hasAction: false,
						hasBorder: hasSectionBorders,
						variant: cardTextVariant
					})
				: undefined,
			classes.formHeader({ density, variant })
		)}
	/>
	{#each visibleInputsEntries as [name, input], index (name)}
		{@const itemClass =
			variant !== 'plain' && index > 0 ? classes.formItem({ density, variant }) : undefined}
		{#if input.type === 'group'}
			<fieldset
				disabled={input.disabled || undefined}
				data-disabled={presence(input.disabled)}
				data-readonly={presence(input.readOnly)}
				class={classes.formGroup({
					density,
					className: [input.class, itemClass].filter(Boolean).join(' ')
				})}
			>
				<Slot as="legend" render={input.label} class={classes.formGroupLabel({ size })} />
				<Slot as="p" render={input.description} class={classes.formGroupDescription({ size })} />
				<FieldGroup disabled={input.disabled} readOnly={input.readOnly}>
					<div
						class={classes.formGroupFields({
							density,
							layout,
							columns: layout === 'horizontal' ? 1 : (input.columns ?? 2)
						})}
					>
						{#each Object.entries<FormRenderableInput>(input.inputs) as [childName, childInput] (childName)}
							{#if formState.isFieldVisible(childInput, input)}
								{@render inputSnippet(childName, childInput)}
							{/if}
						{/each}
					</div>
				</FieldGroup>
			</fieldset>
		{:else}
			{@render inputSnippet(name, input, itemClass)}
		{/if}
	{/each}
	{@render children?.(formState)}
	{#if footer || actions?.length}
		<div
			class={cx(
				variant === 'card'
					? cardClasses.footer({ density, hasBorder: hasSectionBorders })
					: undefined,
				classes.formFooter({ density, variant })
			)}
		>
			<Slot render={footer} payload={formState} />
			{#if actions?.length}
				<FormActions
					{actions}
					form={formState}
					tool={actionsTool}
					{size}
					{density}
					class={classes.formActions({ density })}
				/>
			{/if}
		</div>
	{/if}
</div>
