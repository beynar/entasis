import type { WithSlot } from '$lib/components/Slot/slot.js';
import type { Colors } from '$lib/types/theme.js';
import type { Snippet } from 'svelte';
import type {
	FlattenFormInputs,
	FormInputs,
	FormInputsWithState,
	InferFormValue,
	LiveFormValue
} from '../Form/form.js';
import type { FormState } from '../Form/form.state.svelte.js';
import type { FormProps } from '../Form/form.props.js';
import type { ValidationMode } from '../Field/field.state.svelte.js';
import type { MultiStepFormState } from './multiStepForm.state.svelte.js';
import type { MultiStepFormThemeProps } from './multiStepForm.theme.js';
import type { ButtonProps } from '$lib/components/Button/index.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';

export type FormStep<I extends FormInputs = FormInputs> = {
	/** Heading displayed at the top of this step's form. */
	title?: string;
	/** Supporting text shown below the step title. */
	description?: string;
	/** Field definitions rendered as a Form for this step. */
	inputs: I & FormInputsWithState<I>;

	/** Optional hook before leaving this step; call `next()` to continue. */
	onBeforeChange?({
		value,
		form,
		next
	}: {
		/** Validated field values from the current step. */
		value: InferFormValue<I>;
		/** Form state instance for the current step. */
		form: FormState<I>;
		/** Call to proceed with leaving this step. */
		next: () => void;
	}): Promise<void> | void;
};

export type MultiStepFormItems = Array<{
	title?: string;
	description?: string;
	inputs: FormInputs;
}>;

export type MultiStepFormItemWithState<I extends MultiStepFormItems> = Omit<I[number], 'inputs'> & {
	inputs: I[number]['inputs'] & FormInputsWithState<I[number]['inputs']>;
};

export type MultiStepFormItemsWithState<I extends MultiStepFormItems> = {
	[K in keyof I]: I[K] extends MultiStepFormItems[number]
		? Omit<I[K], 'inputs'> & {
				inputs: I[K]['inputs'] & FormInputsWithState<I[K]['inputs']>;
			}
		: I[K];
};

type unionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (
	value: infer I
) => void
	? I
	: never;

export type MergedMultiStepFormInputs<I extends MultiStepFormItems> =
	unionToIntersection<FlattenFormInputs<I[number]['inputs']>> extends FormInputs
		? unionToIntersection<FlattenFormInputs<I[number]['inputs']>>
		: never;

export type MultiStepFormProps<I extends MultiStepFormItems = FormStep[]> = WithSlot<
	{
		/** Ordered items rendered as form steps. */
		items: I & MultiStepFormItemsWithState<I>;
		/** How this appears to AI agents under `<Theme webmcp>`: nothing to set for it to work, options to refine it, `false` to keep it from agents. */
		tool?: WebMCPToolProp;
		/** Header progress. Named steps allow going back or validating the next step. Defaults to the meter. */
		progress?: 'meter' | 'steps' | 'none';
		/** Shows the progress meter when `progress` is omitted. Defaults to true. */
		showMeter?: boolean;
		/** Color of the meter or step markers. Defaults to neutral. */
		meterColor?: Colors;
		/** Label for the previous-step navigation button. */
		previousText?: string;
		/** Label for the next-step navigation button. */
		nextText?: string;
		/** Label for the submit button on the final step. */
		submitText?: string;
		/** Snippet receiving the multi-step form state for custom content. */
		children?: Snippet<[MultiStepFormState<I>]>;
		/** Called with merged values when the final step is submitted. */
		onSubmitForm?: (
			values: InferFormValue<MergedMultiStepFormInputs<I>>
		) => Promise<void> | void | never;
		/** Called when advancing from a step; return false to block navigation. */
		onSubmitStep?: (payload: {
			value: Partial<InferFormValue<MergedMultiStepFormInputs<I>>>;
			step: I[number];
			index: number;
		}) => Promise<void | boolean> | void | boolean;
		/** Additional CSS classes applied to the root container. */
		class?: string;
		/** Visual presentation of the multi-step shell. Card renders one shared card around all steps. */
		variant?: FormProps<FormInputs>['variant'];
		/** Theme overrides for the multi-step form container and footer. */
		theme?: MultiStepFormThemeProps & {
			/** Theme overrides passed to each step Form component. */
			form?: FormProps<FormInputs>['theme'];
		};
		/** When fields validate by themselves; see `Form`. Applies to every step. */
		validationMode?: ValidationMode;
		/** Milliseconds an edit waits before the validation it triggers; see `Form`. */
		validationDebounce?: number;
		/** Props spread onto the previous-step button. */
		previousButtonProps?: ButtonProps;
		/** Props spread onto the next-step button. */
		nextButtonProps?: ButtonProps;
		/** Props spread onto the submit button on the final step. */
		submitButtonProps?: ButtonProps;
		/** Bindable partial form values merged across all steps. */
		value?: LiveFormValue<MergedMultiStepFormInputs<I>>;
		/** Initial merged form values when `value` is omitted. */
		defaultValue?: LiveFormValue<MergedMultiStepFormInputs<I>>;
		/** Called when merged form values change. */
		onValueChange?: (value: LiveFormValue<MergedMultiStepFormInputs<I>>) => void;
	},
	'footer' | 'header',
	MultiStepFormState<I>
>;
