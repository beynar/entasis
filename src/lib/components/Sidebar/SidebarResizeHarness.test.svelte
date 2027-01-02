<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import Sidebar from './Sidebar.svelte';
	import type {
		SidebarCollapsible,
		SidebarGroup,
		SidebarResizable,
		SidebarSide
	} from './sidebar.props.js';

	let {
		collapsible = 'offcanvas',
		side = 'left',
		resizable = true,
		rail = false,
		items = [{ label: 'Workspace', items: [{ label: 'Inbox', href: '#inbox', icon: 'I' }] }]
	}: {
		collapsible?: SidebarCollapsible;
		side?: SidebarSide;
		resizable?: SidebarResizable;
		rail?: boolean;
		items?: SidebarGroup[];
	} = $props();
</script>

<Theme>
	<Sidebar {items} {side} {collapsible} {resizable} {rail} defaultOpen frame="contained">
		<p>Page content</p>
	</Sidebar>
</Theme>
