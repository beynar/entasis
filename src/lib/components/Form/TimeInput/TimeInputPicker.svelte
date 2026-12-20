<script lang="ts">
	import { maskitoWithTimeDefaults, type MaskitoTimeParams } from '@maskito/kit';
	import { useI18n } from '$lib/i18n/context.svelte.js';
	import type { Sizes } from '$lib/types/theme.js';
	import WheelPicker from '../WheelPicker/WheelPicker.svelte';
	import { useTimeInputTheme, type TimeInputThemeProps } from './timeInput.theme.js';

	type TimeInputPickerProps = {
		id: string;
		params: MaskitoTimeParams;
		display: string | null;
		disabled?: boolean;
		readOnly?: boolean;
		size?: Sizes;
		theme?: TimeInputThemeProps;
		onSelect: (text: string) => void;
	};

	let {
		id,
		params,
		display,
		disabled,
		readOnly,
		size = 'normal',
		theme,
		onSelect
	}: TimeInputPickerProps = $props();

	const classes = $derived(useTimeInputTheme(theme));
	const t = $derived(useI18n());
	const columns = $derived.by(() => {
		const {
			timeSegmentMinValues: min,
			timeSegmentMaxValues: max,
			mode,
			dayPeriod
		} = maskitoWithTimeDefaults(params);
		const numeric = {
			HH: ['hours', t.hour, mode.includes('AA') ? 12 : 24],
			MM: ['minutes', t.minute, 60],
			SS: ['seconds', t.second, 60],
			MSS: ['milliseconds', 'ms', 1000]
		} as const;
		return mode.split(/[:. ]/).map((token) => {
			if (token === 'AA') return { token, label: 'AM/PM', items: dayPeriod, loop: false };
			const [key, label, fullRange] = numeric[token as keyof typeof numeric];
			const first = Math.trunc(min[key]);
			const length = Math.trunc(max[key]) - first + 1;
			const items = Array.from({ length }, (_, i) => String(first + i).padStart(token.length, '0'));
			return { token, label, items, loop: length === fullRange };
		});
	});
	const parts = $derived(display?.split(/[:.\s]/));

	function choose(column: number, next: string) {
		let index = 0;
		const text = params.mode.replace(' ', '\u00a0').replace(/HH|MM|MSS|SS|AA/g, () => {
			const i = index++;
			const { items } = columns[i];
			const current = parts?.[i];
			return i === column ? next : current && items.includes(current) ? current : items[0];
		});
		onSelect(text);
	}
</script>

<div {id} role="group" aria-label={t.timePicker} class={classes.picker()}>
	{#each columns as { token, items, label, loop }, i (token)}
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
				{#if i && token !== 'AA'}
					<span aria-hidden="true" class={classes.pickerSeparator()}>
						{token === 'MSS' ? '.' : ':'}
					</span>
				{/if}
			</div>
		</div>
	{/each}
</div>
