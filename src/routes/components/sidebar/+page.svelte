<script lang="ts">
	import { resolve } from '$app/paths';
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import SidebarActivityBarDemo from './demos/SidebarActivityBarDemo.svelte';
	import SidebarBasicDemo from './demos/SidebarBasicDemo.svelte';
	import SidebarConversationsDemo from './demos/SidebarConversationsDemo.svelte';
	import SidebarIconDemo from './demos/SidebarIconDemo.svelte';
	import SidebarPanelModeDemo from './demos/SidebarPanelModeDemo.svelte';
	import SidebarTreeDemo from './demos/SidebarTreeDemo.svelte';
	import SidebarVariantDemo from './demos/SidebarVariantDemo.svelte';
	import SidebarViewsDemo from './demos/SidebarViewsDemo.svelte';
	import ShellMentalModel from '../ShellMentalModel.svelte';
	import rawActivityBarCode from './demos/SidebarActivityBarDemo.svelte?raw';
	import rawConversationsCode from './demos/SidebarConversationsDemo.svelte?raw';
	import rawIconCode from './demos/SidebarIconDemo.svelte?raw';
	import rawPanelModeCode from './demos/SidebarPanelModeDemo.svelte?raw';
	import rawTreeCode from './demos/SidebarTreeDemo.svelte?raw';
	import rawVariantCode from './demos/SidebarVariantDemo.svelte?raw';
	import rawViewsCode from './demos/SidebarViewsDemo.svelte?raw';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { densities, sizes } from '$lib/utils/tokens.js';

	const sidebarVariants = ['admin', 'floating', 'inset', 'split', 'framed'] as const;
	const activeVariants = ['soft', 'outline', 'solid'] as const;
	const controls = createComponentControls([
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'inset',
			options: sidebarVariants
		},
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: sizes
		},
		{
			name: 'iconSize',
			type: 'segmented',
			label: 'Icon size',
			value: 'normal',
			options: sizes
		},
		{
			name: 'density',
			type: 'segmented',
			label: 'Density',
			value: 'normal',
			options: densities
		},
		{
			name: 'activeVariant',
			type: 'segmented',
			label: 'Active',
			value: 'soft',
			options: activeVariants
		},
		{ name: 'activityBar', type: 'switch', label: 'Activity bar', value: false }
	]);

	const activityBarCode = toPublicExampleCode(rawActivityBarCode);
	const iconCode = toPublicExampleCode(rawIconCode);
	const conversationsCode = toPublicExampleCode(rawConversationsCode);
	const panelModeCode = toPublicExampleCode(rawPanelModeCode);
	const treeCode = toPublicExampleCode(rawTreeCode);
	const variantCode = toPublicExampleCode(rawVariantCode);
	const viewsCode = toPublicExampleCode(rawViewsCode);

	function toPublicExampleCode(code: string): string {
		return code
			.replaceAll('$lib/components/Button/index.js', 'entasis/button')
			.replaceAll('$lib/components/AppShell/index.js', 'entasis/app-shell')
			.replaceAll('$lib/components/Menu/index.js', 'entasis/menu')
			.replaceAll('$lib/components/SegmentedControl/index.js', 'entasis/segmented-control')
			.replaceAll('$lib/components/Sidebar/index.js', 'entasis/sidebar')
			.replaceAll('$lib/components/Skeleton/index.js', 'entasis/skeleton')
			.replace(/\$lib\/components\/Icons\/([A-Za-z0-9]+)\.js/g, 'entasis/icons/$1');
	}
</script>

<DocPage
	title="Sidebar"
	subtitle="Navigation panels with responsive collapse, data-driven navigation, menus, search, and recursive tree groups."
	component="Sidebar"
	features={[
		'Styling hooks: presence data-open and data-closed on disclosure toggles and panels (sidebarDataAttributes)',
		'Desktop icon and offcanvas collapse modes',
		'Resizable desktop panels with drag handles',
		'Hidden offcanvas sidebars reveal, resize, and dismiss through a safe hover area',
		{
			label: 'Hover peek keeps focus inside the panel',
			test: 'a11y:sidebar.peek-keeps-focus'
		},
		{
			label: 'Hover peek stays open while a row menu is open',
			test: 'a11y:sidebar.peek-keeps-open-menu'
		},
		{ label: 'Activity bar keyboard navigation', test: 'a11y:sidebar.activity-bar' },
		'Activity bar icon rail pinned outside the panel in every display state',
		'Mobile drawer state through the same API',
		'Panel mode and contained frames for embedded previews',
		'Header, footer, search, menu, and action rows',
		'Recursive tree groups with inline and icon-popover navigation',
		{
			label: 'Collapsed rows open a flyout of links that Tab walks in and out of',
			test: 'a11y:sidebar.flyout-tab'
		},
		'Row menus, flyouts and tooltips open toward the page from either edge and reading direction',
		'Collapsible groups, inline submenus and tree branches share the disclosure panel animation',
		'Independent item size and spacing density',
		'Soft, outline, or solid active rows through one activeVariant axis',
		'Tinted icon tiles and multiple pinned group actions from typed props'
	]}
>
	<ShellMentalModel current="sidebar" />

	<section class="border-neutral-muted bg-surface text-neutral/70 rounded-xl border p-4 text-sm">
		<p>
			These examples keep the page side inert with skeleton content so the focus stays on Sidebar.
			Sidebar owns navigation, state, resizing, the application wall, and variant surfaces. AppShell
			composes the same variant with PageShell and forwards its variant to Sidebar. For full
			application layouts, compose it through
			<a
				class="text-primary-readable font-medium hover:underline"
				href={resolve('/components/app-shell')}
			>
				AppShell
			</a>. For page headers, content width, and page footers, use
			<a
				class="text-primary-readable font-medium hover:underline"
				href={resolve('/components/page-shell')}
			>
				PageShell
			</a>.
		</p>
	</section>

	<ComponentCard
		{controls}
		description="Render a Sidebar layout from typed groups, search, account menus, badges, row actions, and a resizable thumb rail. The page side is intentionally just skeleton content."
		class="!min-h-fit !items-start !p-4"
		code={`<Sidebar
	variant="${controls.value.variant}"
	size="${controls.value.size}"
	iconSize="${controls.value.iconSize}"
	density="${controls.value.density}"
	activeVariant="${controls.value.activeVariant}"${controls.value.activityBar ? '\n\tactivityBar={activityBar}' : ''}
	collapsible="icon"
	frame="contained"
	rail="thumb"
	items={groups}
>
	{#snippet children()}
		<!-- page content -->
	{/snippet}
</Sidebar>`}
	>
		<SidebarBasicDemo
			variant={controls.value.variant}
			size={controls.value.size}
			iconSize={controls.value.iconSize}
			density={controls.value.density}
			activeVariant={controls.value.activeVariant}
			activityBar={controls.value.activityBar}
		/>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			description="Switch variants, display states, item size, and spacing density across navigation rows and a nested project tree. Hidden state keeps its resize handle during edge reveal and persists the changed width."
			class="!min-h-fit !items-start !p-4"
			code={variantCode}
		>
			<SidebarVariantDemo />
		</ComponentCard>

		<ComponentCard
			description="Panel mode renders only the navigation panel. Use it when a parent layout already owns spacing, wall color, and content."
			class="!min-h-fit !items-start !p-4"
			code={panelModeCode}
		>
			<SidebarPanelModeDemo />
		</ComponentCard>

		<ComponentCard
			description="Icon collapse keeps labels mounted and fades them while the panel width animates. A row with a submenu opens its entries in a flyout of links, and menus, flyouts and tooltips open toward the page from whichever edge the sidebar is docked to. If any data-driven row lacks an icon, Sidebar falls back to hidden offcanvas collapse."
			class="!min-h-fit !items-start !p-4"
			code={iconCode}
		>
			<SidebarIconDemo />
		</ComponentCard>

		<ComponentCard
			description="An activity bar pins an icon rail outside the panel, so it stays on screen in every display state. Pick a rail item and the panel switches to that section's menu: the rail reports the selection through onSelect, and the page derives items from it. With expandOnHover the icon-collapsed panel peeks open over the page and collapses again once the pointer, focus, and any menu opened inside it are gone."
			class="!min-h-fit !items-start !p-4"
			code={activityBarCode}
		>
			<SidebarActivityBarDemo />
		</ComponentCard>

		<ComponentCard
			description="Views give the panel named contents that slide into each other. A row with view opens a nested view, which starts with a back row to its parent; on mobile, swiping toward the inline end goes back too. Views without a parent are sections, switched here from the activity bar. Header and footer props a view sets replace the Sidebar's and pass down to its nested views: when two views share them, only the menu slides; when a view changes them, the whole panel slides as one page."
			class="!min-h-fit !items-start !p-4"
			code={viewsCode}
		>
			<SidebarViewsDemo />
		</ComponentCard>

		<ComponentCard
			description="Rows can lead with media instead of an icon (a face, an avatar), read a meta at the end of the label's line (a time) and a description under it (the last message), and keep their suffix, active state and links: a conversation list built as data. A description gives the row the large height; collapsed to icons, the media stays as the icon does."
			class="!min-h-fit !items-start !p-4"
			code={conversationsCode}
		>
			<SidebarConversationsDemo />
		</ComponentCard>

		<ComponentCard
			description="Tree groups render recursive folder structures inline when expanded and as a popover list of links in desktop icon mode."
			class="!min-h-fit !items-start !p-4"
			code={treeCode}
		>
			<SidebarTreeDemo />
		</ComponentCard>
	{/snippet}
</DocPage>
