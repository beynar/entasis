<script lang="ts">
	import Theme from './Theme.svelte';
	import PageShell from '../PageShell/PageShell.svelte';
	import Kanban from '../Kanban/Kanban.svelte';
	import Empty from '../Empty/Empty.svelte';
	import Stack from '../Stack/Stack.svelte';
	import ToggleButton from '../ToggleButton/ToggleButton.svelte';
	import type { ThemeProps } from './theme.props.js';

	let {
		components,
		classGroups,
		kanban = false,
		toggle = false,
		empty = false
	}: {
		components?: ThemeProps['components'];
		classGroups?: ThemeProps['classGroups'];
		empty?: boolean;
		kanban?: boolean;
		toggle?: boolean;
	} = $props();
</script>

<Theme {components} {classGroups}>
	<div style="width:960px;height:500px;--page-shell-max-width:760px;--page-shell-gutter:30px">
		<PageShell title="Projects" contentPadding="normal" contentWidth="narrow">
			{#if kanban}
				<Kanban
					bleed
					scrollButtons
					columns={['one', 'two', 'three', 'four'].map((id) => ({ id, title: id, cards: [] }))}
				/>
			{:else if toggle}
				<ToggleButton label="Bold">B</ToggleButton>
			{:else if empty}
				<Empty mode="page"><span data-message>Empty</span></Empty>
			{:else}
				<Stack orientation="horizontal">
					<Stack container={false} orientation={{ xs: 'vertical', md: 'horizontal' }}>
						<span>One</span><span>Two</span>
					</Stack>
				</Stack>
			{/if}
			{#snippet footer()}<span>Footer</span>{/snippet}
		</PageShell>
	</div>
</Theme>
