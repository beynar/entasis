<script lang="ts">
	// Harness for `formReview.browser.test.ts`.
	import type { AddressProvider } from './Address/address.js';
	import AddressInput from './Form/AddressInput/AddressInput.svelte';
	import CalendarInput from './Form/Calendar/CalendarInput.svelte';
	import ColorInput from './Form/ColorInput/ColorInput.svelte';
	import ColorPickerInput from './Form/ColorPicker/ColorPickerInput.svelte';
	import DateInput from './Form/DateInput/DateInput.svelte';
	import DateSelectorInput from './Form/DateSelector/DateSelectorInput.svelte';
	import Form from './Form/Form/Form.svelte';
	import type { FormState } from './Form/Form/form.state.svelte.js';
	import JsonEditor from './Form/JsonEditor/JsonEditor.svelte';
	import KeyValueInput from './Form/KeyValueInput/KeyValueInput.svelte';
	import MultiStepForm from './Form/MultiStepForm/MultiStepForm.svelte';
	import MaskedInput from './Form/MaskedInput/MaskedInput.svelte';
	import NumberInput from './Form/NumberInput/NumberInput.svelte';
	import RatingInput from './Form/RatingInput/RatingInput.svelte';
	import Slider from './Form/Slider/Slider.svelte';
	import TextArea from './Form/TextArea/TextArea.svelte';
	import I18n from '$lib/i18n/I18n.svelte';
	import { fr } from '$lib/i18n/fr.js';
	import type { FieldState } from './Form/Field/field.state.svelte.js';
	import VoiceInput from './Form/VoiceInput/VoiceInput.svelte';
	import Theme from './Theme/Theme.svelte';

	let {
		scenario,
		dir = 'ltr',
		initial = null,
		mask = '',
		calls = [],
		provider = null,
		calendar = {},
		schema = {}
	}: {
		scenario:
			| 'masked'
			| 'slider-under-panel'
			| 'json'
			| 'color'
			| 'read-only'
			| 'pairs'
			| 'address'
			| 'calendar'
			| 'hidden-field'
			| 'number'
			| 'voice'
			| 'field-state'
			| 'range'
			| 'steps'
			| 'native';
		dir?: 'ltr' | 'rtl';
		initial?: unknown;
		mask?: string;
		/** What the callbacks of the fields received. */
		calls?: unknown[];
		provider?: AddressProvider | null;
		calendar?: Record<string, unknown>;
		schema?: Record<string, unknown>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state<unknown>(initial);
	let pairs = $state([{ key: 'a', value: '1' }]);
	let form = $state<FormState | null>(null);
	let disabled = $state(false);
	const day = new Date(2026, 2, 12);
	const report = (next: unknown) => void calls.push(next);
</script>

{#snippet note(field: FieldState<'text'>)}
	<button onclick={() => (field.readOnly = true)}>Lock</button>
	<p>{field.readOnly ? 'locked' : 'open'}</p>
{/snippet}

<Theme>
	<div {dir} style="padding: 40px; width: 420px">
		{#if scenario === 'masked'}
			<MaskedInput
				label="Phone"
				{mask}
				bind:value={() => value as string | null, (v) => (value = v)}
			/>
			<output>{JSON.stringify(value)}</output>
		{:else if scenario === 'slider-under-panel'}
			<div style="position: relative">
				<Slider label="Volume" variant="thick" defaultValue={50} onValueChange={report} />
				<button style="position: absolute; inset: 0; z-index: 50; opacity: 0.5">Panel</button>
			</div>
		{:else if scenario === 'json'}
			<JsonEditor
				label="Data"
				{schema}
				validationMode="change"
				bind:value={() => value as never, (v) => (value = v)}
			/>
			<output>{JSON.stringify(value)}</output>
		{:else if scenario === 'color'}
			<ColorPickerInput
				label="Color"
				required
				bind:value={() => value as string | null, (v) => (value = v)}
				format="hsl"
				onValueChange={report}
			/>
			<output>{JSON.stringify(value)}</output>
		{:else if scenario === 'read-only'}
			<DateInput label="Date" readOnly value={day} onSelect={report} />
			<ColorInput label="Tint" readOnly value="#123456" />
		{:else if scenario === 'pairs'}
			<KeyValueInput label="Pairs" bind:value={pairs} />
			<button onclick={() => pairs.push({ key: 'b', value: '2' })}>Push</button>
			<output>{JSON.stringify(pairs)}</output>
		{:else if scenario === 'address'}
			<AddressInput
				label="Address"
				{provider}
				fields={['line1', 'line2', 'city']}
				bind:value={() => value as never, (v) => (value = v)}
			/>
			<output>{JSON.stringify(value)}</output>
		{:else if scenario === 'calendar'}
			<CalendarInput
				type="calendar"
				label="Day"
				weekStartsOn={0}
				defaultValue={day}
				{...calendar}
			/>
		{:else if scenario === 'hidden-field'}
			<Form
				inputs={{
					more: { type: 'switch', label: 'More', defaultValue: true },
					note: {
						type: 'text',
						label: 'Note',
						defaultValue: 'A',
						visible: (current: { more?: boolean }) => current.more === true
					}
				}}
				actions={[
					{ children: 'Reset', onAction: (state: FormState) => ((form = state), state.reset()) }
				]}
			/>
			<output>{form ? 'reset' : ''}</output>
		{:else if scenario === 'number'}
			<NumberInput label="Amount" min={0} max={9000} defaultValue={1250} onValueChange={report} />
		{:else if scenario === 'field-state'}
			<TextArea label="Name" {disabled} onPressEnter={(sent) => (sent.disabled = true)} />
			<Form inputs={{ note: { type: 'field', fieldType: 'text', snippet: note } }} />
			<button onclick={() => (disabled = true)}>Prop on</button>
			<button onclick={() => (disabled = false)}>Prop off</button>
		{:else if scenario === 'range'}
			<form>
				<CalendarInput
					type="calendar-range"
					name="stay"
					label="Stay"
					required
					defaultValue={initial as never}
				/>
			</form>
		{:else if scenario === 'steps'}
			<I18n locale="fr" catalogs={{ fr }} manageDocument={false}>
				<MultiStepForm
					items={[
						{ title: 'Compte', inputs: { name: { type: 'text', label: 'Nom' } } },
						{ title: 'Contact', inputs: { city: { type: 'text', label: 'Ville' } } }
					]}
				/>
			</I18n>
		{:else if scenario === 'voice'}
			<VoiceInput label="Memo" defaultValue={new Blob(['a'], { type: 'audio/webm;codecs=opus' })} />
		{:else}
			<form onsubmit={(event) => event.preventDefault()}>
				<RatingInput
					name="score"
					label="Score"
					required
					bind:value={() => value as never, (v) => (value = v)}
				/>
				<KeyValueInput name="pairs" label="Pairs" defaultValue={[{ key: 'a', value: '1' }]} />
				<ColorPickerInput name="color" label="Color" defaultValue="#123456" />
				<VoiceInput
					name="memo"
					label="Memo"
					defaultValue={new Blob(['a'], { type: 'audio/webm;codecs=opus' })}
				/>
				<CalendarInput type="calendar" name="day" label="Day" defaultValue={day} />
				<DateSelectorInput
					name="stay"
					label="Stay"
					mode="range"
					defaultValue={[day, new Date(2026, 2, 14)]}
				/>
				<button>Send</button>
			</form>
		{/if}
	</div>
</Theme>
