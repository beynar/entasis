<script lang="ts">
	// Harness for `overlayReview.browser.test.ts`.
	import I18n from '$lib/i18n/I18n.svelte';
	import Breadcrumbs from './Breadcrumbs/Breadcrumbs.svelte';
	import Collapsible from './Collapsible/Collapsible.svelte';
	import Dialog from './Dialog/Dialog.svelte';
	import FloatingWindow from './FloatingWindow/FloatingWindow.svelte';
	import HoverCard from './HoverCard/HoverCard.svelte';
	import { minusIcon } from './Icons/minus.js';
	import { starIcon } from './Icons/star.js';
	import type { MenuItem } from './Menu/menu.props.js';
	import Pagination from './Pagination/Pagination.svelte';
	import PopupMenu from './PopupMenu/PopupMenu.svelte';
	import Resizable from './Resizable/Resizable.svelte';
	import SelectionMenu from './SelectionMenu/SelectionMenu.svelte';
	import Sidebar from './Sidebar/Sidebar.svelte';
	import TableOfContents from './TableOfContents/TableOfContents.svelte';
	import Tabs from './Tabs/Tabs.svelte';
	import Theme from './Theme/Theme.svelte';
	import Toaster from './Toast/Toaster.svelte';

	let {
		scenario,
		frame = 'viewport',
		pressed = []
	}: {
		scenario:
			| 'tabs-in-dialog'
			| 'typeahead'
			| 'sheet-submenu'
			| 'toaster'
			| 'sidebar-rtl'
			| 'contents'
			| 'tabs-rtl'
			| 'resizable'
			| 'hover-card'
			| 'floating-window'
			| 'selection-menu'
			| 'breadcrumbs'
			| 'pagination-fr'
			| 'collapsible';
		frame?: 'viewport' | 'contained';
		pressed?: string[];
	} = $props();

	const zero = { in: { duration: 0 }, out: { duration: 0 } };
	let grid = $state(false);
	// Built again at each change, as an app that derives its menu does.
	const sheetItems: MenuItem[] = $derived([
		{
			type: 'submenu',
			title: 'View',
			menu: [
				{
					type: 'checkbox',
					title: 'Grid',
					value: grid,
					onValueChange: (next: boolean) => {
						pressed.push(`grid:${next}`);
						grid = next;
					}
				}
			]
		}
	]);
	const typeaheadItems: MenuItem[] = ['New file', 'New folder'].map((title) => ({
		type: 'option',
		title,
		onclick: () => pressed.push(title)
	}));
	let note = $state('');
	let displayState = $state<'expanded' | 'hidden'>('expanded');
</script>

<Theme>
	{#if scenario === 'tabs-in-dialog'}
		<Dialog defaultOpen title="Settings" transition={zero}>
			<Tabs items={['General', 'Members']}>
				{#snippet children({ item })}<p>{item}</p>{/snippet}
			</Tabs>
		</Dialog>
	{:else if scenario === 'typeahead' || scenario === 'sheet-submenu'}
		<PopupMenu
			mobileSheet={scenario === 'sheet-submenu'}
			menu={{ items: scenario === 'typeahead' ? typeaheadItems : sheetItems }}
			trigger={{ content: 'Menu' }}
		/>
	{:else if scenario === 'toaster'}
		<Toaster closeIcon={minusIcon} suffix={starIcon} prefix={false} />
	{:else if scenario === 'sidebar-rtl'}
		<div dir="rtl" style="position: relative; height: 500px">
			<Sidebar
				{frame}
				side="left"
				collapsible="offcanvas"
				resizable
				bind:displayState
				items={[{ items: [{ label: 'Inbox', href: '#inbox' }] }]}
			>
				<button onclick={() => (displayState = 'hidden')}>Hide</button>
			</Sidebar>
		</div>
	{:else if scenario === 'contents'}
		<TableOfContents target="#article" />
		<article id="article">
			{#each ['one', 'two', 'three'] as id (id)}
				<h2 {id}>{id}</h2>
				<div style="height: 1200px"></div>
			{/each}
			<p>{note}</p>
		</article>
		<button style="position: fixed; top: 0; right: 0" onclick={() => (note += 'x')}>Edit</button>
	{:else if scenario === 'tabs-rtl'}
		<div dir="rtl" style="width: 400px">
			<Tabs items={['One', 'Two', 'Three']} transition={{ duration: 400, easing: 'linear' }}>
				{#snippet children({ item })}<p data-testid={`panel-${item}`}>{item}</p>{/snippet}
			</Tabs>
		</div>
	{:else if scenario === 'resizable'}
		{#snippet pane(panel: { id: string; collapsed: boolean })}
			<p data-testid={panel.id}>{panel.collapsed ? 'collapsed' : 'open'}</p>
		{/snippet}
		<div style="width: 800px; height: 200px">
			<Resizable
				storageKey="overlay-review"
				panels={[
					{
						id: 'side',
						defaultSize: 30,
						minSize: 20,
						collapsible: true,
						defaultCollapsed: true,
						content: pane
					},
					{ id: 'main', defaultSize: 70, content: pane }
				]}
			/>
		</div>
	{:else if scenario === 'hover-card'}
		<HoverCard trigger="Card trigger" delay={0} closeDelay={0} transition={zero}>
			<button>Inside</button>
			<p>Card text</p>
		</HoverCard>
	{:else if scenario === 'floating-window'}
		<FloatingWindow title="Notes" defaultOpen>
			<input aria-label="Note" value="two words" />
		</FloatingWindow>
	{:else if scenario === 'selection-menu'}
		<div>
			<p><span>Entasis</span></p>
			<SelectionMenu items={[]} label="Format" transition={zero}>
				<button>Bold</button>
			</SelectionMenu>
		</div>
		<p style="margin-top: 200px">Elsewhere</p>
	{:else if scenario === 'breadcrumbs'}
		<Breadcrumbs maxItems={2} items={['A', 'B', 'C', 'D'].map((label) => ({ label, href: '#' }))} />
	{:else if scenario === 'pagination-fr'}
		<I18n locale="fr">
			<Pagination variant="count" totalItems={95} pageSize={10} />
			<Pagination variant="compact" totalItems={95} pageSize={10} />
		</I18n>
	{:else}
		<Collapsible trigger="Details" icon="plus-minus"><p>Content</p></Collapsible>
	{/if}
</Theme>
