<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { next: en.next, previous: en.previous, submit: en.submit };
</script>

<script lang="ts" generics="I extends MultiStepFormItems">
	import { untrack } from 'svelte';
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { stepFormTool } from './multiStepForm.webmcp.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import Stepper from '$lib/components/Stepper/Stepper.svelte';
	import { useCardTheme } from '$lib/components/Card/card.theme.js';
	import type { MultiStepFormItems, MultiStepFormProps } from './multiStepForm.props.js';
	import { useMultiStepFormTheme } from './multiStepForm.theme.js';
	import Form from '../Form/Form.svelte';
	import { fetchFormEditors } from '../Form/form.editors.js';
	import Meter from '$lib/components/Meter/Meter.svelte';
	import { MultiStepFormState } from './multiStepForm.state.svelte.js';
	import Button from '$lib/components/Button/Button.svelte';
	import { arrowLeftIcon } from '$lib/components/Icons/arrowLeft.js';
	import { arrowRightIcon } from '$lib/components/Icons/arrowRight.js';
	import { arrowCircleUpIcon } from '$lib/components/Icons/arrowCircleUp.js';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import type { ButtonProps } from '$lib/components/Button/button.props.js';
	import { cx } from '$lib/utils/cva/index.js';
	import FormCardSurfaceBoundary from '../Form/FormCardSurfaceBoundary.svelte';
	import MultiStepFormSteps from './MultiStepFormSteps.svelte';

	let {
		items,
		tool,
		onSubmitForm,
		onSubmitStep,
		children,
		showMeter = true,
		progress,
		meterColor,
		nextText,
		previousText,
		submitText,
		class: className,
		variant = 'plain',
		theme,
		footer,
		header,
		nextButtonProps = {},
		previousButtonProps = {},
		submitButtonProps = {},
		defaultValue = {},
		value = $bindable(),
		onValueChange,
		validationMode,
		validationDebounce
	}: MultiStepFormProps<I> = $props();

	const t = $derived(useScopedI18n(I18N));
	const density = $derived(useDefaultDensity());
	const id = $props.id();
	const progressView = $derived(progress ?? (showMeter ? 'meter' : 'none'));
	const namedSteps = $derived(!header && progressView === 'steps');
	const valueState = createBindableValue(
		() => value,
		(nextValue) => {
			value = nextValue;
		},
		() => defaultValue
	);

	// A later step has its editors by the time it shows.
	untrack(() => items.forEach((item) => fetchFormEditors(item.inputs)));

	let form = new MultiStepFormState({
		get steps() {
			return items;
		},
		get onSubmitForm() {
			return onSubmitForm;
		},
		get onSubmitStep() {
			return onSubmitStep;
		},
		get meterColor() {
			return meterColor;
		},
		get value() {
			return valueState.value;
		},
		set value(nextValue) {
			valueState.value = nextValue;
		},
		get onValueChange() {
			return onValueChange;
		}
	});

	const getButtonConfig = (props: ButtonProps) => {
		const { onclick, disabled, loading, ...forwardedProps } = props;
		return { onclick, disabled, loading, forwardedProps };
	};

	const previousButton = $derived(getButtonConfig(previousButtonProps));
	const nextButton = $derived(getButtonConfig(nextButtonProps));
	const submitButton = $derived(getButtonConfig(submitButtonProps));
	const activeButton = $derived(form.isLastStep ? submitButton : nextButton);

	const goBack = (index: number, event: Parameters<NonNullable<ButtonProps['onclick']>>[0]) => {
		if (form.loading || previousButton.disabled || previousButton.loading) return;
		previousButton.onclick?.(event);
		if (!event.defaultPrevented) form.stepper?.goTo(index);
	};

	const submitCurrentStep: NonNullable<ButtonProps['onclick']> = (event) => {
		if (form.loading || activeButton.disabled || activeButton.loading) return;
		activeButton.onclick?.(event);
		if (!event.defaultPrevented) void form.submit();
	};

	const formTheme = $derived(theme?.form);
	const isCard = $derived(variant === 'card');
	const baseTheme = $derived.by(() => {
		if (!theme) return undefined;
		const base = { ...theme };
		delete base.form;
		return base;
	});
	const classes = $derived(useMultiStepFormTheme(baseTheme));
	const cardClasses = $derived(useCardTheme());
</script>

<div
	data-slot="multi-step-form"
	data-variant={variant}
	data-color={isCard ? 'neutral' : undefined}
	class={cx(
		isCard
			? cardClasses.root({
					color: 'neutral',
					variant: 'solid',
					size: 'normal',
					density,
					clickable: false,
					disabled: false
				})
			: undefined,
		classes.root({ variant, className })
	)}
>
	<Slot
		render={header}
		payload={form}
		renderIf={progressView !== 'none' || !!header}
		class={classes.multiStepFormHeader({ variant })}
	>
		{#if namedSteps}
			<MultiStepFormSteps
				{id}
				steps={items}
				active={form.activeStep}
				color={form.progress.color}
				busy={form.loading}
				previousDisabled={Boolean(previousButton.disabled || previousButton.loading)}
				nextDisabled={Boolean(nextButton.disabled || nextButton.loading)}
				theme={baseTheme}
				onNavigate={({ index, event }) => {
					if (index < form.activeStep) goBack(index, event);
					else if (index === form.activeStep + 1 && !form.isLastStep) submitCurrentStep(event);
				}}
			/>
		{:else if progressView === 'meter'}
			<Meter value={[form.progress]} />
		{/if}
	</Slot>
	<div class={classes.multiStepFormContent()}>
		<Stepper
			bind:api={form.stepper}
			bind:value={form.activeStep}
			{items}
			panelRole={namedSteps ? 'group' : undefined}
			panelId={namedSteps ? (index) => `${id}-panel-${index}` : undefined}
			panelAriaLabelledby={namedSteps ? ({ index }) => `${id}-step-${index}` : undefined}
			class={isCard ? '-mx-xl w-auto max-w-none' : undefined}
		>
			{#snippet children({ item, index })}
				<div class={isCard ? 'min-w-0 pb-1' : 'min-w-0'}>
					<FormCardSurfaceBoundary isOwned={isCard}>
						<Form
							inputs={item.inputs}
							onSubmit={(stepValue) => form.submitStep(index, stepValue)}
							bind:form={() => form.getForm(index), (nextForm) => form.setForm(index, nextForm)}
							bind:value={
								() => form.getStepValue(index), (nextValue) => form.setStepValue(index, nextValue)
							}
							onValueChange={(nextValue) => form.setStepValue(index, nextValue, true)}
							title={item.title}
							description={item.description}
							tool={stepFormTool(
								tool,
								item,
								index,
								form.activeStep,
								items.length,
								Boolean(activeButton.disabled || activeButton.loading)
							)}
							{variant}
							{validationMode}
							{validationDebounce}
							theme={formTheme}
						/>
					</FormCardSurfaceBoundary>
				</div>
			{/snippet}
		</Stepper>
		{@render children?.(form)}
	</div>
	<Slot render={footer} payload={form} class={classes.multiStepFormFooter({ variant })}>
		<!-- A submitting form marks its buttons `loading`, never natively `disabled`: the pressed
		     button keeps keyboard focus instead of dropping it to the page body, and Button still
		     refuses activation while loading. -->
		<Button
			type="button"
			{...previousButton.forwardedProps}
			prefix={arrowLeftIcon}
			disabled={form.activeStep === 0 || previousButton.disabled}
			loading={form.loading || previousButton.loading}
			onclick={(event) => goBack(form.activeStep - 1, event)}
		>
			{previousText ?? t.previous}
		</Button>
		<Button
			type="button"
			tool={false}
			{...activeButton.forwardedProps}
			suffix={form.isLastStep ? arrowCircleUpIcon : arrowRightIcon}
			disabled={activeButton.disabled}
			loading={form.loading || activeButton.loading}
			onclick={submitCurrentStep}
		>
			{form.isLastStep ? (submitText ?? t.submit) : (nextText ?? t.next)}
		</Button>
	</Slot>
</div>
