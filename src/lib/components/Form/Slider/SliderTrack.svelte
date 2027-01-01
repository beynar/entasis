<script lang="ts" module>
	import type { Messages } from '$lib/i18n/en.js';
	import * as en from '$lib/i18n/en.messages.js';

	/** The English words shown here; the owner, which resolves `t`, spreads them into its own. */
	export const SLIDER_TRACK_I18N = {
		sliderInstructionsRange: en.sliderInstructionsRange,
		sliderInstructionsSingle: en.sliderInstructionsSingle
	};

	type SliderTrackMessages = Pick<Messages, keyof typeof SLIDER_TRACK_I18N>;
</script>

<script lang="ts">
	import type { Colors, Sizes } from '$lib/types/theme.js';
	import type { SliderMark, SliderVariant } from './slider.props.js';
	import type { SliderState } from './slider.state.svelte.js';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import type { FieldState } from '../Field/field.state.svelte.js';
	import { getSubmittedName } from '../Field/fieldNativeForm.svelte.js';
	import { THICK_EDGE_INSET, THUMB_HALF_SIZE } from './slider.geometry.js';
	import SliderMarks from './SliderMarks.svelte';
	import SliderThumb from './SliderThumb.svelte';
	import type { useSliderTheme } from './slider.theme.js';

	type SliderClasses = ReturnType<typeof useSliderTheme>;

	let {
		id,
		slider,
		classes,
		color,
		variant,
		size = 'normal',
		marks,
		field,
		groupLabelId,
		getThumbLabel,
		onFirstThumbRef,
		t
	}: {
		id: string;
		slider: SliderState;
		classes: SliderClasses;
		color: Colors;
		variant: SliderVariant;
		size?: Sizes;
		marks: SliderMark[];
		/** The field: it names the submitted inputs and says whether edits are refused. */
		field: FieldState<'slider' | 'slider-range'>;
		/** Id of the rendered label, which names the track group whatever the label is made of. */
		groupLabelId?: string;
		getThumbLabel: (index: number) => string | undefined;
		onFirstThumbRef?: (node: HTMLInputElement | null) => void;
		t: SliderTrackMessages;
	} = $props();

	const setFirstThumb = (node: HTMLInputElement | null) => {
		onFirstThumbRef?.(node);
	};
	const submittedName = $derived(getSubmittedName(field));
	const instructionsId = $derived(`${id}-instructions`);
	const instructions = $derived(
		slider.isRange ? t.sliderInstructionsRange : t.sliderInstructionsSingle
	);
	const shouldFillFromStart = $derived(
		!slider.isRange && (variant === 'thick' || variant === 'contained')
	);
	const rangeStartPercentage = $derived(
		slider.isRange || !shouldFillFromStart ? slider.startPercentage : 0
	);
	const rangeEndPercentage = $derived(
		slider.isRange || !shouldFillFromStart ? slider.endPercentage : slider.valuePayload.percentage
	);
	const rangeLengthPercentage = $derived(Math.max(0, rangeEndPercentage - rangeStartPercentage));
	const getRangeLength = () => {
		if (!shouldFillFromStart) return `${rangeLengthPercentage}%`;
		// The fill reaches past the middle of the thumb, and holds it whole at the start.
		const end =
			variant === 'thick'
				? THUMB_HALF_SIZE.thick[size] + THICK_EDGE_INSET
				: { small: 5, normal: 6, large: 8 }[size];
		const minimum = variant === 'thick' ? end * 2 : end;
		return `clamp(${minimum}px, calc(${rangeLengthPercentage}% + ${end}px), 100%)`;
	};
	const rangeStyle = $derived(
		slider.orientationValue === 'vertical'
			? `bottom: ${rangeStartPercentage}%; height: ${getRangeLength()};`
			: `inset-inline-start: ${rangeStartPercentage}%; width: ${getRangeLength()};`
	);
</script>

<div class={slider.orientationValue === 'vertical' ? 'relative w-auto' : 'relative w-full'}>
	<span id={instructionsId} class="sr-only">{instructions}</span>
	<div
		{@attach slider.track}
		role="group"
		class={classes.track({
			orientation: slider.orientationValue,
			size,
			color,
			variant,
			disabled: slider.disabled,
			readOnly: field.readOnly
		})}
		aria-labelledby={groupLabelId}
		aria-disabled={slider.disabled}
		data-readonly={field.readOnly ? '' : undefined}
		aria-describedby={instructionsId}
	>
		<div class={classes.trackBackground({ orientation: slider.orientationValue, variant })}></div>
		{#if variant === 'contained'}
			<div
				aria-hidden="true"
				class={classes.containedTicks({ orientation: slider.orientationValue })}
			>
				{#each [10, 20, 30, 40, 50, 60, 70, 80, 90] as percentage (percentage)}
					<span
						class={classes.containedTick({ orientation: slider.orientationValue, size })}
						style={slider.orientationValue === 'vertical'
							? `bottom: ${percentage}%;`
							: `inset-inline-start: ${percentage}%;`}
					></span>
				{/each}
			</div>
		{/if}
		<div
			{@attach slider.range}
			role="presentation"
			class={classes.range({
				orientation: slider.orientationValue,
				variant,
				size,
				dragRange: slider.canDragRange
			})}
			style={rangeStyle}
		></div>

		{#each slider.valuePayloads as payload (payload.index)}
			<SliderThumb
				onRef={payload.index === slider.controlIndex ? setFirstThumb : undefined}
				id={payload.index === slider.controlIndex ? id : `${id}-thumb-${payload.index}`}
				{payload}
				label={getThumbLabel(payload.index)}
				describedBy={instructionsId}
				orientation={slider.orientationValue}
				disabled={slider.isThumbDisabled(payload.index)}
				readOnly={field.readOnly}
				required={field.required}
				name={submittedName}
				{variant}
				{color}
				{size}
				{classes}
				attachment={slider.thumb(payload.index)}
				inputAttachment={slider.thumbInput(payload.index)}
				hitboxAttachment={slider.thumb(payload.index)}
			/>
			{#if slider.isThumbLocked(payload.index)}
				<!-- A disabled range input submits nothing; the thumb keeps its place in the value. -->
				<FieldHiddenInputs {field} value={payload.value} name={submittedName} />
			{/if}
		{/each}
	</div>

	<SliderMarks {marks} {slider} {classes} {size} />
</div>
