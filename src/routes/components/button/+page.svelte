<script lang="ts">
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import Button from '$lib/components/Button/Button.svelte';
	import type { ButtonVariant } from '$lib/components/Button/index.js';
	import { eyeClosedIcon } from '$lib/components/Icons/eyeClosed.js';
	import { colors, sizes, variants } from '$lib/utils/tokens.js';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const buttonVariants = [...variants, 'ghost', 'link'] satisfies ButtonVariant[];
	const controls = createComponentControls([
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: sizes
		},
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'solid',
			options: buttonVariants
		},
		{
			name: 'color',
			type: 'segmented',
			label: 'Color',
			value: 'neutral',
			options: colors
		},
		{ name: 'disabled', type: 'switch', label: 'Disabled', value: false },
		{
			name: 'focusableWhenDisabled',
			type: 'switch',
			label: 'Focusable when disabled',
			value: false
		},
		{ name: 'loading', type: 'switch', label: 'Loading', value: false }
	]);

	const save = () => new Promise((resolve) => setTimeout(resolve, 1200));
</script>

<DocPage
	title="Button"
	subtitle="Triggers an action or event, with variants, sizes, and colors."
	component="Button"
	features={[
		{ label: 'role=button or link with aria-label', test: 'a11y:button.role-and-label' },
		{
			label: 'Loading keeps focus, aria-busy, blocks activation',
			test: 'a11y:button.loading-stays-focusable'
		},
		'Disabled buttons can stay focusable (focusableWhenDisabled)',
		"Loads by itself while onclick's promise is pending",
		'Bindable ref to root element',
		'Renders as anchor when href set',
		'Prefix & suffix icon slots'
	]}
>
	<ComponentCard
		{controls}
		code={`<Button size="${controls.value.size}" variant="${controls.value.variant}" color="${controls.value.color}" disabled={${controls.value.disabled}} focusableWhenDisabled={${controls.value.focusableWhenDisabled}} loading={${controls.value.loading}}>Click me</Button>`}
	>
		<Button
			size={controls.value.size}
			variant={controls.value.variant}
			color={controls.value.color}
			disabled={controls.value.disabled}
			focusableWhenDisabled={controls.value.focusableWhenDisabled}
			loading={controls.value.loading}
		>
			Click me
		</Button>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard description="Five variants, from the prominent solid down to a minimal link.">
			<div class="flex flex-wrap items-center justify-center gap-3">
				{#each buttonVariants as variant (variant)}
					<Button {variant}>{variant}</Button>
				{/each}
			</div>
		</ComponentCard>

		<ComponentCard description="Seven semantic colors, shown here in the solid variant.">
			<div class="flex flex-wrap items-center justify-center gap-3">
				{#each colors as color (color)}
					<Button {color}>{color}</Button>
				{/each}
			</div>
		</ComponentCard>

		<ComponentCard description="Three sizes to match surrounding density.">
			<div class="flex flex-wrap items-center justify-center gap-3">
				{#each sizes as size (size)}
					<Button {size}>{size}</Button>
				{/each}
			</div>
		</ComponentCard>

		<ComponentCard
			description="Prefix and suffix icon slots. An icon with no label renders squared."
		>
			<div class="flex flex-wrap items-center justify-center gap-3">
				<Button prefix={eyeClosedIcon}>Prefix</Button>
				<Button suffix={eyeClosedIcon}>Suffix</Button>
				<Button prefix={eyeClosedIcon} suffix={eyeClosedIcon}>Both</Button>
				<Button prefix={eyeClosedIcon} label="Toggle visibility" />
			</div>
		</ComponentCard>

		<ComponentCard
			description="When onclick returns a promise, the button loads until it settles, so the work cannot be started twice. It keeps keyboard focus and announces aria-busy, while clicks, Enter, Space and form submission are ignored. Pass loading to decide yourself."
			code={`<Button onclick={save}>Save changes</Button>`}
		>
			<Button onclick={save}>Save changes</Button>
		</ComponentCard>

		<ComponentCard description="Disabled buttons are dimmed and ignore interaction.">
			<div class="flex flex-wrap items-center justify-center gap-3">
				<Button disabled>Solid</Button>
				<Button variant="outline" disabled>Outline</Button>
				<Button variant="soft" disabled>Soft</Button>
			</div>
		</ComponentCard>

		<ComponentCard
			description="focusableWhenDisabled keeps a disabled button in the tab order. It renders aria-disabled instead of the native attribute and refuses clicks, Enter, Space and form submission, so keyboard users can still reach it and read why it is unavailable."
			code="<Button disabled focusableWhenDisabled>Publish</Button>"
		>
			<div class="flex flex-wrap items-center justify-center gap-3">
				<Button disabled focusableWhenDisabled>Publish</Button>
				<Button variant="outline" disabled focusableWhenDisabled>Export</Button>
				<Button href="https://svelte.dev" variant="link" disabled focusableWhenDisabled>
					Docs
				</Button>
			</div>
		</ComponentCard>

		<ComponentCard description="With an href, the button renders as an anchor with role=link.">
			<div class="flex flex-wrap items-center justify-center gap-3">
				<Button href="https://svelte.dev" target="_blank" rel="noreferrer">Open svelte.dev</Button>
				<Button href="https://svelte.dev" variant="link">Link variant</Button>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
