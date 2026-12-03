<script lang="ts">
	// An unchecked Checkbox and an off Switch on each surface they meet: the page, a raised panel,
	// a solid and a soft Card. Above them, a text field and a lone consent Checkbox, then an option
	// group, for the alignment of a standalone box against the field above it.
	import Theme from '../../Theme/Theme.svelte';
	import Card from '../../Card/Card.svelte';
	import Checkbox from '../Checkbox/Checkbox.svelte';
	import Switch from '../Switch/Switch.svelte';
	import TextInput from '../TextInput/TextInput.svelte';
	import CheckboxesInput from './CheckboxesInput.svelte';

	let {
		scheme = 'light',
		size = 'normal'
	}: { scheme?: 'light' | 'dark'; size?: 'small' | 'normal' | 'large' } = $props();

	const surfaces = ['surface', 'raised', 'solid', 'soft', 'soft-primary'] as const;
</script>

<Theme forcedTheme={scheme}>
	<div class="bg-surface p-xl" style="width: 480px">
		<div data-testid="form">
			<TextInput label="Email" {size} />
			<Checkbox label="I accept the terms" {size} />
			<CheckboxesInput
				label="Topics"
				{size}
				items={[
					{ value: 'news', label: 'News' },
					{ value: 'tips', label: 'Tips' }
				]}
			/>
		</div>
		{#each surfaces as surface (surface)}
			<div data-testid="surface-{surface}">
				{#if surface === 'surface'}
					<div data-testid="backdrop-{surface}" class="bg-surface p-md">
						{@render controls(surface)}
					</div>
				{:else if surface === 'raised'}
					<div data-testid="backdrop-{surface}" class="bg-surface-raised p-md">
						{@render controls(surface)}
					</div>
				{:else}
					<Card
						variant={surface === 'solid' ? 'solid' : 'soft'}
						color={surface === 'soft-primary' ? 'primary' : 'neutral'}
					>
						{@render controls(surface)}
					</Card>
				{/if}
			</div>
		{/each}
	</div>
</Theme>

{#snippet controls(surface: string)}
	<Checkbox label="Box on {surface}" />
	<Switch label="Switch on {surface}" />
{/snippet}
