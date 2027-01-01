<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { hour: en.hour, minute: en.minute, second: en.second, timePicker: en.timePicker };
</script>

<script lang="ts">
	import type { Sizes } from '$lib/types/theme.js';
	import WheelPicker from '../WheelPicker/WheelPicker.svelte';
	import { useTimeInputTheme, type TimeInputThemeProps } from './timeInput.theme.js';
	import { hasPeriod, type TimeFormat, type timeSegments } from './timeInputValue.js';

	type TimeInputPickerProps = {
		id: string;
		format: TimeFormat;
		segments: ReturnType<typeof timeSegments>;
		display: string | null;
		disabled?: boolean;
		readOnly?: boolean;
		size?: Sizes;
		theme?: TimeInputThemeProps;
		onSelect: (text: string) => void;
	};

	let {
		id,
		format,
		segments,
		display,
		disabled,
		readOnly,
		size = 'normal',
		theme,
		onSelect
	}: TimeInputPickerProps = $props();

	const classes = $derived(useTimeInputTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const labels = $derived({
		hours: t.hour,
		minutes: t.minute,
		seconds: t.second,
		milliseconds: 'ms'
	});
	const columns = $derived([
		...segments.map(({ unit, length, min, max }) => ({
			unit,
			label: labels[unit],
			items: Array.from({ length: max - min + 1 }, (_, index) =>
				String(min + index).padStart(length, '0')
			),
			loop:
				max - min + 1 ===
				(unit === 'milliseconds' ? 1000 : unit !== 'hours' ? 60 : hasPeriod(format) ? 12 : 24)
		})),
		...(hasPeriod(format)
			? [{ unit: 'period' as const, label: 'AM/PM', items: ['AM', 'PM'], loop: false }]
			: [])
	]);
	const parts = $derived(display?.split(/[:.\s]/));

	function choose(column: number, next: string) {
		let index = 0;
		const text = format.replace(' ', '\u00a0').replace(/HH|MM|MSS|SS|AA/g, () => {
			const i = index++;
			const { items } = columns[i];
			const current = parts?.[i];
			return i === column ? next : current && items.includes(current) ? current : items[0];
		});
		onSelect(text);
	}
</script>

<div {id} role="group" aria-label={t.timePicker} class={classes.picker()}>
	{#each columns as { unit, items, label, loop }, i (unit)}
		<div class={classes.pickerColumn()}>
			<div class={classes.pickerLabel({ size })} aria-hidden="true">{label}</div>
			<div class="relative">
				<WheelPicker
					{label}
					{items}
					{loop}
					{size}
					{disabled}
					{readOnly}
					value={parts?.[i] ?? null}
					onValueChange={(next) => choose(i, next)}
					class={classes.pickerScrollArea()}
					theme={{
						indicator: {
							base: classes.pickerIndicator({ start: i === 0, end: i === columns.length - 1 })
						},
						item: {
							selected: {
								true: classes.pickerOption({ size, selected: true }),
								false: classes.pickerOption({ size, selected: false })
							}
						}
					}}
				/>
				{#if i && unit !== 'period'}
					<span aria-hidden="true" class={classes.pickerSeparator()}>
						{unit === 'milliseconds' ? '.' : ':'}
					</span>
				{/if}
			</div>
		</div>
	{/each}
</div>
