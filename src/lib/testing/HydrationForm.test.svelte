<script lang="ts">
	import Theme from '../components/Theme/Theme.svelte';
	import Button from '../components/Button/Button.svelte';
	import Command from '../components/Command/Command.svelte';
	import Autocomplete from '../components/Form/Autocomplete/Autocomplete.svelte';
	import TextInput from '../components/Form/TextInput/TextInput.svelte';
	import NumberInput from '../components/Form/NumberInput/NumberInput.svelte';
	import TimeInput from '../components/Form/TimeInput/TimeInput.svelte';
	import DateInput from '../components/Form/DateInput/DateInput.svelte';
	import ColorInput from '../components/Form/ColorInput/ColorInput.svelte';

	let {
		initial = 'Start',
		onChange
	}: { initial?: string; onChange?: (key: string, value: unknown) => void } = $props();
	let busy = $state(true);
</script>

<Theme>
	<form>
		<TextInput
			label="Draft"
			name="draft"
			defaultValue={initial}
			onValueChange={(v) => onChange?.('draft', v)}
		/>
		<TextInput
			label="Locked"
			name="locked"
			defaultValue="Fixed"
			readOnly
			onValueChange={(v) => onChange?.('locked', v)}
		/>
		<NumberInput label="Amount" name="amount" onValueChange={(v) => onChange?.('amount', v)} />
		<TimeInput label="Start" name="start" onValueChange={(v) => onChange?.('start', v)} />
		<DateInput
			label="Day"
			name="day"
			format="dd/mm/yyyy"
			onValueChange={(v) => onChange?.('day', v)}
		/>
		<ColorInput label="Ink" name="ink" onValueChange={(v) => onChange?.('ink', v)} />
		<Autocomplete
			label="Fruit"
			name="fruit"
			items={['Banana']}
			onValueChange={(v) => onChange?.('fruit', v)}
		/>
		<Command
			items={[{ items: [{ label: 'Banana', value: 'banana' }] }]}
			onSearchChange={(v) => onChange?.('query', v)}
		/>
		<Button loading={busy} type="submit">Save</Button>
		<Button disabled={busy} focusableWhenDisabled type="reset">Reset</Button>
		<button type="button" data-enable onclick={() => (busy = false)}>Enable</button>
	</form>
</Theme>
