<script lang="ts">
	import SegmentedControl from '$lib/components/SegmentedControl/SegmentedControl.svelte';
	import Select from '$lib/components/Form/Select/Select.svelte';
	import Slider from '$lib/components/Form/Slider/Slider.svelte';
	import Switch from '$lib/components/Form/Switch/Switch.svelte';
	import type { ComponentControlOption, ComponentControls } from './componentControls.svelte.js';

	let { controls }: { controls: ComponentControls } = $props();

	function getItems(options: readonly ComponentControlOption[]) {
		return options.map((option) =>
			typeof option === 'string' ? { value: option, label: option } : option
		);
	}
</script>

{#each controls.definitions as control (control.name)}
	<div class={controls.isVisible(control) ? 'contents' : 'hidden'}>
		{#if control.type === 'segmented'}
			<!-- A settings row on phones (label left, control right), centred groups from sm up. -->
			<div
				class="flex max-w-full min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 ps-1 sm:justify-center sm:gap-2 sm:ps-0"
			>
				<span class="text-neutral/70 text-xs font-medium">{control.label}</span>
				<SegmentedControl
					items={getItems(control.options)}
					bind:value={
						() => controls.value[control.name] as string,
						(value) => controls.setValue(control.name, value)
					}
					size={control.size ?? 'small'}
					color={control.color}
					variant={control.variant ?? 'normal'}
					disabled={control.disabled}
					label={control.label}
					class={[
						'scrollbar max-w-full scrollbar-none overflow-x-auto overscroll-x-contain',
						control.class
					]
						.filter(Boolean)
						.join(' ')}
				/>
			</div>
		{:else if control.type === 'select'}
			<Select
				label={control.label}
				items={getItems(control.options)}
				bind:value={
					() => controls.value[control.name] as string,
					(value) => controls.setValue(control.name, value ?? control.value)
				}
				size={control.size ?? 'small'}
				disabled={control.disabled}
				class={control.class ?? 'w-40'}
			/>
		{:else if control.type === 'switch'}
			<Switch
				label={control.label}
				value={controls.value[control.name] as boolean}
				onValueChange={(value) => controls.setValue(control.name, !!value)}
				size={control.size ?? 'small'}
				disabled={control.disabled}
			/>
		{:else}
			<Slider
				label={control.label}
				value={controls.value[control.name] as number}
				onValueChange={(value) => {
					if (typeof value === 'number') controls.setValue(control.name, value);
				}}
				min={control.min}
				max={control.max}
				step={control.step}
				size={control.size ?? 'small'}
				color={control.color}
				variant={control.variant}
				showValue={control.showValue}
				disabled={control.disabled}
				class={control.class}
			/>
		{/if}
	</div>
{/each}
