<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { VOICE_RECORDER_I18N } from './voiceInput.state.svelte.js';

	const I18N = {
		...VOICE_RECORDER_I18N,
		voiceInputClear: en.voiceInputClear,
		voiceInputMaxDuration: en.voiceInputMaxDuration,
		voiceInputMinDuration: en.voiceInputMinDuration,
		voiceInputPause: en.voiceInputPause,
		voiceInputPlay: en.voiceInputPlay,
		voiceInputSeek: en.voiceInputSeek,
		voiceInputStart: en.voiceInputStart,
		voiceInputStatusFinishing: en.voiceInputStatusFinishing,
		voiceInputStatusIdle: en.voiceInputStatusIdle,
		voiceInputStatusPlaying: en.voiceInputStatusPlaying,
		voiceInputStatusReady: en.voiceInputStatusReady,
		voiceInputStatusRecording: en.voiceInputStatusRecording,
		voiceInputStatusRequesting: en.voiceInputStatusRequesting,
		voiceInputStop: en.voiceInputStop,
		voiceInputWaitingForMicrophone: en.voiceInputWaitingForMicrophone
	};
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { microphoneIcon } from '$lib/components/Icons/microphone.js';
	import { pauseIcon } from '$lib/components/Icons/pause.js';
	import { playIcon } from '$lib/components/Icons/play.js';
	import { stopIconFill } from '$lib/components/Icons/stop.js';
	import { xIcon } from '$lib/components/Icons/x.js';
	import { tooltip } from '$lib/components/Tooltip/tooltip.attachment.svelte.js';
	import { fieldTheme } from '../Field/fieldTheme.js';
	import Field from '../Field/Field.svelte';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import FieldActionButton from '../Field/FieldActionButton.svelte';
	import { createInputField } from '../Field/inputField.js';
	import VoiceInputContent from './VoiceInputContent.svelte';
	import type { VoiceInputProps } from './voiceInput.props.js';
	import { VoiceInputState } from './voiceInput.state.svelte.js';
	import { formatClock } from '../../MediaVolume/mediaClock.js';
	import { normalizeVoiceInputDuration } from './voiceInput.time.js';
	import { useVoiceInputTheme } from './voiceInput.theme.js';
	import { useDefaultColor } from '../../Theme/theme.state.svelte.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';

	let {
		defaultValue = null,
		value = $bindable(),
		duration = $bindable(0),
		minDuration = 0,
		maxDuration,
		errors = $bindable([]),
		focused = $bindable(false),
		onStart,
		onStop,
		onError,
		inlineError = true,
		color,
		size = 'normal',
		variant = 'default',
		startLabel,
		stopLabel,
		playLabel,
		pauseLabel,
		seekLabel,
		clearLabel,
		fieldAttrs,
		theme,
		id: idProp,
		...rest
	}: VoiceInputProps = $props();
	const valueState = createBindableValue<Blob | null>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	const t = $derived(useScopedI18n(I18N));
	const resolvedColor = $derived(useDefaultColor(color));
	const resolvedStopLabel = $derived(stopLabel ?? t.voiceInputStop);
	const resolvedSeekLabel = $derived(seekLabel ?? t.voiceInputSeek);
	const resolvedClearLabel = $derived(clearLabel ?? t.voiceInputClear);
	const normalizedMinDuration = $derived(normalizeVoiceInputDuration(minDuration) ?? 0);
	const normalizedMaxDuration = $derived(normalizeVoiceInputDuration(maxDuration));
	const field = createInputField(
		() => rest,
		{
			id,
			onValidate: (currentValue) => {
				if (duration < normalizedMinDuration) {
					return [t.voiceInputMinDuration(normalizedMinDuration)];
				}
				if (normalizedMaxDuration !== null && duration > normalizedMaxDuration) {
					return [t.voiceInputMaxDuration(normalizedMaxDuration)];
				}
				return rest.onValidate?.(currentValue) || false;
			},
			type: 'voice'
		},
		{
			value: [() => valueState.value, (nextValue) => (valueState.value = nextValue)],
			errors: [() => errors, (v) => (errors = v)],
			focused: [() => focused, (v) => (focused = v)]
		}
	);

	const recorder = new VoiceInputState({
		getDisabled: () => !!field.disabled,
		getDuration: () => duration,
		getMaxDuration: () => normalizedMaxDuration,
		getValue: () => field.value ?? null,
		setControlNode: (node) => {
			field.node = node;
		},
		setFocused: (nextFocused) => {
			field.focused = nextFocused;
		},
		setValue: (nextValue) => {
			field.value = nextValue;
		},
		setDuration: (nextDuration) => {
			duration = nextDuration;
		},
		onStart: () => {
			field.errors = [];
			onStart?.();
		},
		onStop: (result) => {
			field.validate(result.blob);
			onStop?.(result);
		},
		onError: (error) => onError?.(error),
		getMessages: () => t
	});

	const classes = $derived(useVoiceInputTheme(theme));
	const hasPlayback = $derived(!!field.value && !recorder.isRecording && !recorder.isStopping);
	// An error the control shows itself; with `inlineError={false}` the surrounding UI reports it.
	const shownError = $derived(inlineError ? recorder.errorMessage : null);
	const isExpanded = $derived.by(() => {
		if (variant === 'default') return true;
		if (variant === 'compact') return !!shownError;
		return hasPlayback || recorder.isRecording || recorder.isStopping || !!shownError;
	});
	const voiceTheme = $derived({
		...fieldTheme(theme, classes.inputContainer, {
			size,
			variant,
			expanded: isExpanded,
			recording: recorder.isRecording,
			playback: hasPlayback,
			error: !!recorder.errorMessage,
			disabled: field.disabled
		}),
		root: {
			...theme?.root,
			base: classes.root({ variant, expanded: isExpanded, class: theme?.root?.base })
		}
	});
	const buttonLabel = $derived(
		recorder.status === 'requesting'
			? t.voiceInputWaitingForMicrophone
			: recorder.isRecording || recorder.isStopping
				? resolvedStopLabel
				: (startLabel ?? t.voiceInputStart)
	);
	const playbackButtonLabel = $derived(
		recorder.isPlaying ? (pauseLabel ?? t.voiceInputPause) : (playLabel ?? t.voiceInputPlay)
	);
	const statusMessage = $derived.by(() => {
		if (shownError) return shownError;
		if (recorder.status === 'requesting') return t.voiceInputStatusRequesting;
		if (recorder.isRecording) return t.voiceInputStatusRecording;
		if (recorder.isStopping) return t.voiceInputStatusFinishing;
		if (recorder.isPlaying) return t.voiceInputStatusPlaying;
		if (field.value) return t.voiceInputStatusReady(formatClock(duration));
		return t.voiceInputStatusIdle;
	});

	// A native form takes files: the recording is given a name and the extension of its type.
	const recordingFiles = $derived.by(() => {
		const recording = field.value;
		if (!recording) return [];
		if (recording instanceof File) return [recording];
		const extension = /^audio\/([\w-]+)/.exec(recording.type)?.[1] ?? 'webm';
		return [new File([recording], `recording.${extension}`, { type: recording.type })];
	});

	async function clearRecording(event: MouseEvent & { currentTarget: HTMLElement }) {
		// The button leaves with the recording: the focus goes to the one that records again.
		const held = event.currentTarget.matches(':focus');
		recorder.clear();
		field.errors = [];
		await tick();
		if (held) field.focusControl();
	}

	$effect(() => {
		if (!field.disabled) return;
		if (recorder.isRecording) recorder.stop();
		else recorder.cancelPending();
		recorder.pausePlayback();
	});
</script>

<Field
	{field}
	{size}
	theme={voiceTheme}
	fieldAttrs={{
		...fieldAttrs,
		'data-color': resolvedColor,
		'data-state': recorder.status,
		'data-variant': variant,
		'data-expanded': isExpanded
	}}
	{...rest}
>
	<FieldHiddenInputs {field} files={recordingFiles} />
	{#if hasPlayback}
		<FieldActionButton
			tabbable
			id={`${id}-playback`}
			{size}
			color={recorder.isPlaying ? resolvedColor : 'neutral'}
			label={playbackButtonLabel}
			disabled={field.disabled}
			edge={variant === 'compact' ? 'none' : 'start'}
			class={classes.playbackAction({
				size,
				variant,
				playing: recorder.isPlaying,
				class: theme?.playbackAction?.base
			})}
			prefix={recorder.isPlaying ? pauseIcon : playIcon}
			onclick={recorder.togglePlayback}
			{@attach tooltip({ content: playbackButtonLabel, position: 'top', size: 'small' })}
		/>
	{/if}
	<VoiceInputContent
		{id}
		{size}
		{variant}
		expanded={isExpanded}
		{hasPlayback}
		disabled={!!field.disabled}
		{duration}
		seekLabel={resolvedSeekLabel}
		{recorder}
		{classes}
		{theme}
		onFocusChange={(nextFocused) => (field.focused = nextFocused)}
	/>
	{#if hasPlayback}
		<FieldActionButton
			tabbable
			id={`${id}-clear`}
			{size}
			color="danger"
			label={resolvedClearLabel}
			disabled={field.disabled || field.readOnly}
			edge="none"
			class={classes.clearAction({
				size,
				variant,
				class: theme?.clearAction?.base
			})}
			prefix={xIcon}
			onclick={clearRecording}
			{@attach tooltip({ content: resolvedClearLabel, position: 'top', size: 'small' })}
		/>
	{/if}
	<FieldActionButton
		tabbable
		{id}
		{size}
		color={recorder.isRecording ? resolvedColor : 'neutral'}
		label={buttonLabel}
		disabled={field.disabled || field.readOnly || recorder.isBusy}
		edge={isExpanded ? 'end' : 'none'}
		class={classes.action({
			size,
			variant,
			expanded: isExpanded,
			recording: recorder.isRecording,
			class: theme?.action?.base
		})}
		prefix={recorder.isRecording || recorder.isStopping ? stopIconFill : microphoneIcon}
		onclick={recorder.isRecording ? recorder.stop : recorder.start}
		{@attach recorder.trigger}
		{@attach tooltip({ content: buttonLabel, position: 'top', size: 'small' })}
	/>
	<span class="sr-only" aria-live="polite">{statusMessage}</span>
</Field>
