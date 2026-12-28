<script lang="ts">
	// The colors of the generator: one swatch each, that opens the theme's roles and a picker.
	import { Button } from '$lib/components/Button/index.js';
	import type { BackgroundColor } from '$lib/components/Background/index.js';
	import { readColors } from '$lib/components/Background/background.color.js';
	import { ColorPicker } from '$lib/components/Form/ColorPicker/index.js';
	import { Popover } from '$lib/components/Popover/index.js';
	import { arrowLeftIcon } from 'entasis/icons/arrowLeft';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { arrowsLeftRightIcon } from 'entasis/icons/arrowsLeftRight';
	import { plusIcon } from 'entasis/icons/plus';
	import { trashIcon } from 'entasis/icons/trash';

	let {
		colors,
		base,
		custom,
		onColorsChange,
		onBaseChange
	}: {
		colors: BackgroundColor[];
		base: BackgroundColor;
		/** Whether the colors are no longer the theme's own. */
		custom: boolean;
		onColorsChange: (colors: BackgroundColor[] | null) => void;
		onBaseChange: (base: BackgroundColor) => void;
	} = $props();

	const ROLES = [
		'surface',
		'neutral',
		'primary',
		'secondary',
		'info',
		'success',
		'warning',
		'danger'
	] as const;
	// The picker opens on the color a role has here, not on black.
	let row = $state<HTMLElement | null>(null);
	const hex = (color: BackgroundColor) => {
		const [rgba] = row ? readColors(row, [color]) : [];
		return rgba?.[3]
			? `#${rgba
					.slice(0, 3)
					.map((c) => Math.round(c).toString(16).padStart(2, '0'))
					.join('')}`
			: undefined;
	};
	const CHECKERS =
		'repeating-conic-gradient(color-mix(in oklab, var(--color-neutral) 25%, transparent) 0 25%, transparent 0 50%) 50% / 10px 10px';
	const css = (color: BackgroundColor) => {
		if (color === 'transparent') return CHECKERS;
		return (ROLES as readonly string[]).includes(color) ? `var(--color-${color})` : color;
	};
	const replace = (index: number, color: BackgroundColor) =>
		onColorsChange(colors.map((old, at) => (at === index ? color : old)));
	const swap = (index: number, other: number) => {
		const next = [...colors];
		[next[index], next[other]] = [next[other], next[index]];
		onColorsChange(next);
	};
</script>

{#snippet swatch(
	color: BackgroundColor,
	name: string,
	set: (color: BackgroundColor) => void,
	index?: number
)}
	<Popover label={name} position="bottom-start" focusOnOpen="container">
		{#snippet trigger(popover)}
			<button
				type="button"
				{@attach popover.trigger}
				class="border-neutral/20 focus-visible:ring-focus/50 size-9 shrink-0 cursor-pointer rounded-full border outline-none focus-visible:ring-2"
				style:background={css(color)}
				aria-label="{name}: {color}"
				title={color}
			></button>
		{/snippet}
		{#snippet children(popover)}
			<div class="grid w-52 gap-3">
				<div class="flex gap-1.5">
					{#each index === undefined ? [...ROLES, 'transparent'] : ROLES as role (role)}
						<button
							type="button"
							class="border-neutral/20 focus-visible:ring-focus/50 aria-pressed:ring-neutral aspect-square min-w-0 flex-1 cursor-pointer rounded-full border outline-none focus-visible:ring-2 aria-pressed:ring-2"
							style:background={css(role)}
							aria-label={role}
							aria-pressed={color === role}
							title={role}
							onclick={() => set(role)}
						></button>
					{/each}
				</div>
				<ColorPicker
					size="small"
					class="raised-0 bg-transparent p-0"
					value={color.startsWith('#') ? color : hex(color)}
					onValueChange={(value) => set(value)}
				/>
				{#if index !== undefined && colors.length > 1}
					<div class="flex gap-1">
						<Button
							variant="ghost"
							size="small"
							squared
							prefix={arrowLeftIcon}
							label="Move towards the leading edge"
							disabled={index === 0}
							onclick={() => {
								popover.close();
								swap(index, index - 1);
							}}
						/>
						<Button
							variant="ghost"
							size="small"
							squared
							prefix={arrowRightIcon}
							label="Move towards the trailing edge"
							disabled={index === colors.length - 1}
							onclick={() => {
								popover.close();
								swap(index, index + 1);
							}}
						/>
						<Button
							variant="ghost"
							size="small"
							class="ml-auto"
							prefix={trashIcon}
							onclick={() => {
								popover.close();
								onColorsChange(colors.filter((_, at) => at !== index));
							}}
						>
							Remove
						</Button>
					</div>
				{/if}
			</div>
		{/snippet}
	</Popover>
{/snippet}

<div bind:this={row} class="flex flex-wrap items-center gap-2">
	{@render swatch(base, 'Base', onBaseChange)}
	<span class="bg-neutral-muted mx-1 h-6 w-px" aria-hidden="true"></span>
	{#each colors as color, index (index)}
		{@render swatch(color, `Color ${index + 1}`, (value) => replace(index, value), index)}
	{/each}
	{#if colors.length < 10}
		<Button
			variant="outline"
			squared
			class="rounded-full"
			prefix={plusIcon}
			label="Add a color"
			onclick={() => onColorsChange([...colors, 'info'])}
		/>
	{/if}
	{#if colors.length > 1}
		<Button
			variant="outline"
			squared
			class="rounded-full"
			prefix={arrowsLeftRightIcon}
			label="Reverse the colors"
			onclick={() => onColorsChange([...colors].reverse())}
		/>
	{/if}
	{#if custom}
		<Button variant="ghost" size="small" onclick={() => onColorsChange(null)}>Theme colors</Button>
	{/if}
</div>
