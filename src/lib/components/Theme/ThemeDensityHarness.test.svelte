<script lang="ts">
	import type { Density } from '$lib/types/theme.js';
	import Card from '../Card/Card.svelte';
	import DndGrid from '../DndGrid/DndGrid.svelte';
	import Form from '../Form/Form/Form.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import NumberTicker from '../NumberTicker/NumberTicker.svelte';
	import TableOfContents from '../TableOfContents/TableOfContents.svelte';
	import Theme from './Theme.svelte';
	import type { ThemeSpacing } from './theme.designTokens.js';

	let {
		forcedTheme,
		defaultTheme = 'light',
		light,
		dark,
		override,
		local,
		gap
	}: {
		forcedTheme?: 'light' | 'dark';
		defaultTheme?: 'light' | 'dark' | 'system';
		light?: ThemeSpacing;
		dark?: ThemeSpacing;
		override?: Density;
		local?: Density;
		gap?: number;
	} = $props();
</script>

<Theme
	{forcedTheme}
	{defaultTheme}
	value={{ light: 'day', dark: 'night' }}
	designTokens={{ light: { spacing: light, defaultDensity: override }, dark: { spacing: dark } }}
>
	{#snippet children(theme)}
		<div data-active={theme.defaultDensity}>
			<Card density={local} size="small">Reading</Card>
			<Card density="normal">Fixed</Card>
			<Form inputs={{ name: { type: 'text', label: 'Name', density: 'compact' } }} />
			<TextInput id="standalone" label="City" />
			<DndGrid {gap} />
			<NumberTicker value={42} animated={false} />
			<TableOfContents density={0} items={[{ id: 'intro', level: 2, title: 'Intro' }]} />
		</div>
	{/snippet}
</Theme>
