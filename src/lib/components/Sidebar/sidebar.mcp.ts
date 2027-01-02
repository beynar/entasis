export const sidebarDescription = `
# Sidebar Component

Sidebar navigation with data-driven groups, icon collapse, mobile drawer behavior,
recursive tree groups, header/footer rows, search, actions, and snippet escape hatches.

## Import

\`\`\`svelte
<script lang="ts">
	import { Sidebar, type SidebarGroup } from 'entasis/sidebar';
</script>
\`\`\`

## Basic Usage

\`\`\`svelte
<script lang="ts">
	import { Sidebar, type SidebarGroup } from 'entasis/sidebar';
	import { houseIcon } from 'entasis/icons/house';
	import { gearIcon } from 'entasis/icons/gear';

	const items: SidebarGroup[] = [
		{
			label: 'Workspace',
			items: [
				{ label: 'Dashboard', href: '/', icon: houseIcon, isActive: true },
				{ label: 'Settings', href: '/settings', icon: gearIcon }
			]
		}
	];
</script>

<Sidebar items={items}>
	{#snippet children({ toggle })}
		<header>
			<button type="button" onclick={toggle}>Toggle</button>
		</header>
		<main>Page content</main>
	{/snippet}
</Sidebar>
\`\`\`

## AI-Safe Usage Contract

1. Use \`items\` for normal navigation. Use \`content\` only when data-driven rows cannot express the layout.
2. Use local Entasis icon snippets such as \`houseIcon\`, not Lucide component constructors.
3. Use \`MenuItem[]\` from \`entasis/menu\` for \`menu\` and action dropdowns.
4. Do not combine \`menu\` with \`href\` or \`onclick\` on the same row; use \`action\` for a trailing row menu.
5. Keep \`children\`, \`header\`, \`content\`, \`footer\`, \`banner\`, and action snippets pure; they receive \`SidebarApi\`.
6. Use \`collapsible="icon"\` for icon rail behavior, \`collapsible="offcanvas"\` for hidden desktop panels, and \`collapsible="none"\` for fixed sidebars. Icon collapse automatically falls back to offcanvas when any data-driven row lacks an icon.
7. Offcanvas sidebars reveal over the content from the screen edge by default when hidden; set \`edgeReveal={false}\` to disable that. A revealed hidden sidebar keeps its resize handle and dismisses through a small rectangular pointer tolerance.
8. Set \`keyboardShortcut={false}\` when embedding Sidebar inside another shortcut-heavy surface.
9. Sidebar owns navigation, resize mechanics, the lower application wall, and variant surface geometry. AppShell forwards its variant and composes PageShell inside that surface.
10. Use \`size\` for typography, icon scale, and item height. Use \`density\` independently for section padding, gaps, and submenu spacing.
11. Use \`activityBar\` for a persistent icon rail outside the panel (section switching, workspaces). Every item needs an \`icon\` and a \`label\`; the label is the accessible name and the tooltip. It is layout mode only: \`mode="panel"\` renders the navigation panel alone. The rail does not change the panel by itself: keep the selected rail item in state from \`onSelect\`, mark it \`isActive\`, and either derive the Sidebar's \`items\` from it or, for an animated switch, give each rail item a view in \`views\` and set \`view\` from it.
12. Use \`expandOnHover\` only with \`collapsible="icon"\`. It is a temporary peek, not a toggle: the persisted collapsed state never changes, while the peeked panel renders with expanded semantics.
13. Use \`views\` when the panel's contents change as the user moves through the app: sections switched from the activity bar or the route, and nested menus that open inside the panel. Key each view, set \`parent\` on nested ones, open them with a row's \`view\`, and drive \`view\` from state or the URL. Do not hand-animate \`items\` swaps.

## Data Model

### SidebarGroup
- **label**: string - Group label, hidden in icon-collapsed mode.
- **icon**: SidebarIcon - Decorative icon before the label text, in the label's ink (styled with the \`groupLabel\` part), \`aria-hidden\`; hidden with the label in icon-collapsed mode.
- **items**: SidebarMenuEntry[] - Menu rows.
- **tree**: SidebarTreeNode[] - Recursive tree rows instead of menu items.
- **action**: SidebarMenuActionDescriptor | SidebarMenuActionDescriptor[] | Snippet<[SidebarApi]> - Group actions pinned to the label's end. The label truncates on one line before them. Pass an array to pin several affordances (a \`+\` and a drag handle) to one group header; each renders as its own icon-only ghost button.
- **collapsible**: boolean - Makes the group label a toggle.
- **defaultOpen**: boolean - Initial collapsible group state.
- **separator**: boolean - Divider before the group.

### SidebarMenuEntry
- **label**: string - Visible row label.
- **icon**: SidebarIcon - Entasis icon snippet or string.
- **iconColor**: Colors - Role tint for the leading icon, applied through \`data-color\`.
- **iconVariant**: 'bare' | 'tile' - Leading icon treatment. \`tile\` paints a rounded square (\`bg-color-muted text-color-muted-readable\`) around the glyph, so per-project colour chips come from the role scale instead of hand-built markup.
- **media**: Snippet<[SidebarApi, SidebarMenuEntry]> - Leading media in place of \`icon\`: a face, an avatar, a logo. It renders inside the row (\`data-sidebar="menu-media"\`, drawn by the \`menuMedia\` theme part) in a box at the Sidebar's media size (32px at \`size="normal"\`; \`iconSize="large"\` gives 36px), which an \`svg\` or \`img\` placed directly inside fills. It receives the row's entry, so one snippet draws every face (\`{#snippet face(api, entry)}\`). Collapsed to icons it stays visible and centred, as an icon does, and it counts as the row's icon for icon-collapse eligibility.
- **description**: string | Snippet - Second line under the label: the last message, a path, a status. Drawn by the \`menuSecondary\` recipe (lighter, regular weight) and truncated to one line. The row takes the large height (\`h-14\` at \`size="normal"\`) unless the entry sets its own \`size\`. The label, its meta and the description sit in one column (\`menuText\`, \`menuTitleRow\`, \`menuTitle\`, \`menuDescriptionRow\` theme parts) that fades with the labels in icon mode. On such a two-line row the \`badge\` and the \`suffix\` sit at the end of the description's line, which reserves the suffix's width, so the label's line and its \`meta\` end on the same column on every row, with or without a suffix.
- **meta**: string | Snippet - Short text at the end of the label's line: a time, "Hier" (\`data-sidebar="menu-meta"\`, \`menuMeta\` theme part). The label truncates before it. On a one-line row it ends before any \`suffix\`; on a row with a \`description\` it ends at the row's end, above the suffix. Left out in icon-collapsed mode, like \`badge\`. The row's accessible name reads label, meta, then description.
- **href**: string - Render as an anchor. Mutually exclusive with menu.
- **onclick**: (event: MouseEvent) => void - Native click handler for button or anchor rows. Mutually exclusive with menu. On a row with \`items\` and no \`href\`, it runs before the submenu toggles, inline or in the collapsed flyout; \`event.preventDefault()\` skips the toggle.
- **isActive**: boolean - Adds active styling and \`aria-current="page"\`.
- **disabled**: boolean - Disables button rows and marks anchor rows disabled.
- **badge**: string | number - Trailing count/status, hidden in icon mode. It follows the label inside the row (before any chevron), so the label truncates before it whatever its width. On a row with an \`action\`, the badge steps aside while the action shows (hover, focus, open menu) from \`md\` up, and sits just before the always-visible action below \`md\`: the two never overlap.
- **tooltip**: string - Entasis Tooltip content in icon mode. Defaults to label.
- **items**: SidebarMenuSubEntry[] - Inline nested menu. Collapsed to icons on desktop, a row with \`items\` and no \`href\`, \`view\` or \`menu\` opens them in a flyout of links instead.
- **collapsible**: boolean - Set false for an always-open submenu.
- **defaultOpen**: boolean - Initial nested menu state.
- **menu**: MenuItem[] - Popup menu opened from the full row. Mutually exclusive with href/onclick.
- **menuSide** / **menuAlign**: SidebarMenuSide / 'start' | 'center' | 'end' - Where that menu opens. \`menuSide\` takes a physical side (\`top\`, \`right\`, \`bottom\`, \`left\`) or a logical one (\`inline-start\`, \`inline-end\`, mirrored in right-to-left). Left out, a desktop menu opens toward the page (\`inline-end\` of a left sidebar, \`inline-start\` of a right one, so it follows the reading direction) aligned to the row's start, and a mobile one below the row aligned to its end. The same pair sits on action descriptors and on \`headerButton\` / \`footerButton\`.
- **view**: string - Key of the \`views\` entry the row opens, sliding it in; the row shows a trailing chevron. Mutually exclusive with href, menu and items.
- **action**: SidebarMenuActionDescriptor | Snippet<[SidebarApi]> - Hover/focus trailing action.
- **suffix**: Snippet<[SidebarApi, SidebarMenuEntry]> - Content at the row's end, beside the label: a count, a \`Chip\`, an icon, a status dot, its own \`PopupMenu\` trigger. It receives the row's own entry, so rows built as data share one snippet declared in markup (\`{#snippet suffix(api, entry)}\`) and tell themselves apart by \`entry.href\`. It renders beside the row's link or button, never inside it (\`data-sidebar="menu-suffix"\`, drawn by the \`suffix\` theme part), so it may hold controls: a click or a keypress inside it never follows the row's \`href\` nor toggles it, and Tab reaches its controls right after the row, before the \`action\`. The row's link or button is \`aria-describedby\` the suffix, so the row reads with it ("Dossiers", "20"). The label truncates before it: the row reserves its measured width (\`--sidebar-suffix-width\`), and the \`suffix\` part bounds it (\`max-w-[40%]\` of the row), so a wide suffix clips instead of breaking the row. With an \`action\`, it stays visible just before the action at every width (the row keeps the action's room, and a \`badge\` then stays put instead of stepping aside). Hidden, \`inert\` and \`aria-hidden\` in icon-collapsed mode; shown in a hover peek and in the mobile drawer.

### SidebarMenuSubEntry
A row of an inline submenu (\`items\` on a menu entry). It carries the same row features as a
top-level entry, so nested navigation (pages filed in folders) keeps its menus, pins and tints
without flattening the tree. Every field below \`size\` is optional, and a sub entry that sets none
of them renders exactly as a plain one.
- **label**: string - Visible row label.
- **href** / **onclick** - Render as an anchor, or a button with a native click handler.
- **icon**: SidebarIcon - Leading icon.
- **isActive** / **disabled** / **size** - As on a top-level entry; \`size\` defaults to the Sidebar size.
- **iconColor**: Colors - Role tint for the leading icon, applied through \`data-color\`.
- **iconVariant**: 'bare' | 'tile' - \`tile\` paints the same tinted rounded square as a top-level row.
- **media** / **description** / **meta** - As on a top-level entry (\`media\` receives the sub entry). A sub row with a \`description\` or a \`media\` takes the two-line height (40 / 48 / 56px by size).
- **badge**: string | number - Trailing count or status; the label truncates before it. It shares the row's end column with the parent rows' badges and makes way for the row's \`action\` as a top-level badge does.
- **tooltip**: string - Tooltip text. The label is always visible on an inline sub row, so the tooltip is extra information: shown whenever one is set, never on mobile. The collapsed row's flyout lists only each entry's label, icon, \`href\` or \`onclick\`, and \`isActive\`/\`disabled\` state: it shows no tooltip, \`badge\`, \`suffix\` or \`action\`.
- **class**: string - Classes applied to the row button.
- **action**: SidebarMenuActionDescriptor | Snippet<[SidebarApi]> - Trailing action pinned to the row's end (\`data-sidebar="menu-sub-action"\`), drawn by the \`subAction\` theme part: hidden until the row is hovered or focused from \`md\` up, kept visible while its menu is open, always visible below \`md\`. The label truncates before it.
- **suffix**: Snippet<[SidebarApi, SidebarMenuSubEntry]> - Content at the row's end, beside the label: a count, a \`Chip\`, an icon, a status dot, its own \`PopupMenu\` trigger. It receives the row's own entry, so rows built as data share one snippet declared in markup (\`{#snippet suffix(api, entry)}\`) and tell themselves apart by \`entry.href\`. It renders beside the row's link or button, never inside it (\`data-sidebar="menu-sub-suffix"\`, drawn by the \`suffix\` theme part), so it may hold controls: a click or a keypress inside it never follows the row's \`href\` nor toggles it, and Tab reaches its controls right after the row, before the \`action\`. The row's link or button is \`aria-describedby\` the suffix, so the row reads with it ("Dossiers", "20"). The label truncates before it: the row reserves its measured width (\`--sidebar-suffix-width\`), and the \`suffix\` part bounds it (\`max-w-[40%]\` of the row), so a wide suffix clips instead of breaking the row. With an \`action\`, it stays visible just before the action at every width (the row keeps the action's room, and a \`badge\` then stays put instead of stepping aside). Hidden, \`inert\` and \`aria-hidden\` in icon-collapsed mode; shown in a hover peek and in the mobile drawer.

\`\`\`svelte
<script lang="ts">
	import { Sidebar, type SidebarGroup } from 'entasis/sidebar';
	import { folderIcon } from 'entasis/icons/folder';
	import { fileTextIcon } from 'entasis/icons/fileText';
	import { pencilSimpleIcon } from 'entasis/icons/pencilSimple';
	import { pushPinIcon } from 'entasis/icons/pushPin';
	import { trashIcon } from 'entasis/icons/trash';

	const items: SidebarGroup[] = [
		{
			label: 'Pages',
			items: [
				{
					label: 'Planning',
					icon: folderIcon,
					defaultOpen: true,
					items: [
						{
							label: 'Q3 roadmap',
							href: '/pages/q3-roadmap',
							icon: fileTextIcon,
							iconColor: 'success',
							iconVariant: 'tile',
							badge: 2,
							action: {
								label: 'More options for Q3 roadmap',
								menu: [
									{ type: 'option', title: 'Rename', prefix: pencilSimpleIcon },
									{ type: 'option', title: 'Pin', prefix: pushPinIcon },
									{ type: 'option', title: 'Delete', prefix: trashIcon, color: 'danger' }
								]
							}
						},
						{ label: 'Retro notes', href: '/pages/retro-notes', icon: fileTextIcon }
					]
				}
			]
		}
	];
</script>

<Sidebar {items} />
\`\`\`

A conversation list built as data: each row leads with a face (\`media\`), reads a name and a time
(\`meta\`) over the last message (\`description\`), and ends with an unread dot (\`suffix\`). The
rows keep \`isActive\`, \`href\`, tooltips and icon collapse.

\`\`\`svelte
<script lang="ts">
	import {
		Sidebar,
		type SidebarApi,
		type SidebarGroup,
		type SidebarMenuEntry,
		type SidebarMenuSubEntry
	} from 'entasis/sidebar';

	const agents = [
		{ id: 'ada', name: 'Ada', time: '10:42', last: 'The report is ready.', unread: true },
		{ id: 'brune', name: 'Brune', time: 'Hier', last: 'Venue booked for Thursday.' }
	];

	const items: SidebarGroup[] = [
		{
			label: 'Agents',
			items: agents.map((agent) => ({
				label: agent.name,
				href: \`/agents/\${agent.id}\`,
				media: face,
				meta: agent.time,
				description: agent.last,
				isActive: agent.id === 'ada',
				suffix: agent.unread ? unread : undefined
			}))
		}
	];
</script>

{#snippet face(_api: SidebarApi, entry: SidebarMenuEntry | SidebarMenuSubEntry)}
	<svg viewBox="0 0 40 40" aria-hidden="true">
		<circle cx="20" cy="20" r="20" fill="currentColor" opacity="0.2" />
		<text x="20" y="25" text-anchor="middle" font-size="14">{entry.label[0]}</text>
	</svg>
{/snippet}

{#snippet unread()}
	<span class="bg-primary block size-2.5 rounded-full" aria-label="Unread"></span>
{/snippet}

<Sidebar {items} iconSize="large" collapsible="icon" />
\`\`\`

### SidebarView
One named panel content in \`views\`.
- **label**: string - The view's name, shown on the back row of the views nested under it.
- **parent**: string - Key of the view this one is nested under. A nested view opens with a back row to its parent (named "Back, <parent label>"), and on mobile a swipe toward the inline end goes back. A view without \`parent\` is a top-level section.
- **items**: SidebarGroup[] / **content**: Snippet<[SidebarApi]> - The view's body.
- **headerButton**, **search**, **headerMenu**, **header**, **footerButton**, **footerMenu**, **footer** - Header and footer props for this view. Each one left undefined comes from the parent view, then from the Sidebar's own prop; \`null\` removes an inherited one.

Changing the view slides the two views side by side, like pages: a deeper view comes in from the inline end while the old one leaves to the start, a shallower one slides back the other way, and between views at the same depth (sections) the later one in \`views\` counts as forward. When both views get every header and footer prop from the same place, the header and footer stay still and only the menu slides; when a view changes any of them, the whole panel slides as one page. \`api.view\` reads the current view and \`api.setView(key)\` changes it from a snippet.

### SidebarActivityBar
Icon rail pinned to the outer edge of the sidebar, visible in every display state.
- **items**: SidebarActivityBarItem[] - Items rendered from the top.
- **footerItems**: SidebarActivityBarItem[] - Items pinned to the end of the column.
- **header** / **footer**: Snippet - Custom content before the first item and after the pinned ones.
- **width**: string (default '3rem') - Column thickness, published as \`--sidebar-width-activity\`.
- **label**: string - Accessible name for the column landmark. Set it whenever the panel also renders navigation.
- **onSelect**: ({ item, index }) => void - Fires after an item is activated. \`index\` counts \`items\` then \`footerItems\`.

### SidebarActivityBarItem
- **icon**: SidebarIcon (required) - Icon rendered in the square.
- **label**: string (required) - Accessible name and default tooltip; the square shows no text.
- **id**: string - Stable render key.
- **href** / **target** / **rel** - Render an anchor instead of a button.
- **onclick**: (event: MouseEvent) => void - Native click handler.
- **isActive**: boolean - Adds active styling and \`aria-current="page"\`.
- **badge**: string | number | Snippet - Corner badge pinned to the outer top corner. An empty string renders a bare dot. A string or number badge joins the accessible name (\`"Alerts, 3"\`); a dot and a Snippet badge are decorative, so put their meaning in \`label\`.
- **disabled**: boolean - Blocks activation and skips the item during keyboard navigation.
- **tooltip**: string | false - Tooltip override; \`false\` suppresses it.
- **popover**: PopoverProps without \`trigger\` - Makes the square the trigger of a Popover whose panel is \`children\`. The square carries \`aria-haspopup\`, \`aria-expanded\` and \`aria-controls\`, toggles the panel (a press on it is not an outside press), gets focus back on close, and hides its tooltip while the panel is open. \`open\` with \`onOpenChange\` keeps it controlled; \`position\` defaults to the side facing the page. \`onclick\` runs first and \`event.preventDefault()\` there keeps it from toggling. The item renders a button, so \`href\` is ignored.

### SidebarMenuButtonItem
Use for \`headerButton\`, \`footerButton\`, or direct \`<SidebarMenuButton />\` rows.
- **icon**: SidebarIcon - Leading logo/icon.
- **avatar**: { src?: string; alt?: string; fallback?: string } - Leading avatar.
- **variant**: 'default' | 'brand' | 'compact'.
- **title**: string - Primary text.
- **subtitle**: string - Secondary text.
- **trailing**: SidebarIcon | false | SidebarMenuActionDescriptor - Trailing content. An icon is decorative; an action descriptor (\`{ icon, label, onclick }\`, the same shape as a group action) renders its own icon-only ghost button beside the row, so a workspace card can carry its own collapse control without a custom \`header\` snippet. Descriptor handlers are \`onclick(event, api)\`, so \`api.toggle()\` is reachable.
- **href** / **onclick** / **menu** - Choose link, button, or popup behavior. \`onclick(event, api)\` receives the SidebarApi beside the event, so \`api.toggle()\` is reachable from the row itself.
- **menuIconClass**: string - Class override for option icons inside the popup menu.

## Props

### State
- **open**: boolean (bindable, default true) - Desktop expanded state.
- **defaultOpen**: boolean (default true) - Initial desktop state when \`open\` is omitted.
- **onOpenChange**: (open: boolean) => void - Called once for a library-originated desktop state change. Repeated requests and parent prop updates stay silent.
- **onDisplayStateChange**: (state: SidebarDisplayState) => void - Called once for a library-originated semantic display-state change.
- **view**: string (bindable) - Key of the view on screen when \`views\` is set. Defaults to \`defaultView\`, then the first view.
- **defaultView**: string - Initial view when \`view\` is omitted.
- **onViewChange**: (view: string) => void - Called once for a library-originated view change: a view row, a back row, a swipe. Parent prop updates stay silent; with a route-driven \`view\`, navigate here.
- **api.displayState**: 'expanded' | 'collapsed' | 'hidden' - Semantic desktop state; hidden means closed offcanvas. A hover peek does not change it.
- **api.isPeeking**: boolean - True while a hover peek renders the collapsed panel at full width. Read it alongside \`displayState\` when a snippet hides content in icon mode.
- **keyboardShortcut**: string | false (default 'b') - Ctrl/Cmd shortcut key.

### Layout
- **side**: 'left' | 'right' - Desktop and mobile side.
- **variant**: 'admin' | 'floating' | 'inset' | 'split' | 'framed' - Sidebar geometry. \`framed\` is the admin geometry for a sidebar hosted inside a raised card (AppShell variant framed), with a \`surface-recessed\` well. \`admin\` renders the conventional full-height navigation column; \`inset\` integrates navigation into the lower wall with an inset content surface; \`split\` renders detached sidebar and content surfaces.
- **size**: 'small' | 'normal' | 'large' (default 'normal') - Typography, icon, avatar, badge, leading-media, item-height, and search-height scale.
- **iconSize**: 'small' | 'normal' | 'large' - Icon and leading-media scale inside the panel on its own; defaults to \`size\`. Menu rows, sub rows, group labels and the header button follow it; the activity bar keeps \`size\`.
- **activeVariant**: 'soft' | 'outline' | 'solid' (default 'soft') - How active rows are painted. \`soft\` is the shared selected recipe (\`selectedSoft\`: \`bg-selected-muted text-selected-muted-readable\`), \`solid\` its loud counterpart (\`selectedSolid\`: \`bg-selected text-selected-contrast\`), \`outline\` a bordered surface card (\`bg-surface border border-neutral-muted text-neutral\`) that reads as a raised card on a tinted well. Each row carries the choice as \`data-active-variant\`, so no descendant selector is needed to restyle selection.
- **density**: 'compact' | 'normal' | 'comfortable' (defaults to Theme.defaultDensity) - Section padding, group padding, gaps, horizontal inset, and submenu spacing.
- **collapsible**: 'offcanvas' | 'icon' | 'none' - Collapse behavior. Icon mode requires icons on every data-driven row and otherwise resolves to offcanvas.
- **collapseIcon**: DisclosureIndicator — 'chevron' | 'plus-minus' | 'none' (default 'chevron') - Disclosure indicator drawn on collapsible menu rows. 'none' renders no indicator.
- **mode**: 'layout' | 'panel' - Full resizing layout or only the visible navigation panel.
- **frame**: 'viewport' | 'contained' - Standalone Sidebar positioning. Viewport mode uses Theme's dynamic window-height token; contained mode fills a positioned parent.
- **width**: string - Expanded width.
- **widthIcon**: string - Icon-collapsed width.
- **widthMobile**: string - Mobile drawer width. The drawer runs the full screen height, flush with its edge (no inset); an activity bar adds its own width beside it. A swipe toward its edge closes it, from anywhere on it, rows included. Following a link in the panel closes it too (a plain click, also when a client-side router handles it); the activity bar's links, buttons, and clicks that open elsewhere (a modifier key, \`target="_blank"\`, \`download\`) keep it open.
- **rail**: boolean | 'line' | 'thumb' - Edge toggle rail. \`true\` keeps the thin line style; \`thumb\` renders a short visible handle with the same full-height hitbox. The appearance is preserved when the rail shares the resize control.
- **activityBar**: SidebarActivityBar - Icon rail pinned outside the panel, in layout mode only (\`mode="panel"\` renders the panel alone and ignores it). It never slides off screen: only the panel takes the offcanvas offset, and the reserved layout column is the panel width plus the rail width. It wears the surface of the variant's panel: a hairline column on the canvas for \`admin\`, the recessed well for \`framed\`, borderless on the canvas for \`inset\`, and a card of its own (the panel's radius, edge and gutter) for \`floating\` and \`split\`. Every gutter between the activity bar, the panel and the page, and between them and the frame edge, is \`--space-md\`, so it scales with the theme's spacing. With \`inset\` and \`split\`, hiding the panel normally lets the page drop its frame and fill the edge; with an activity bar the rail is still beside the page, so the page keeps its framed form (padding, rounding, AppShell's border and shadow), and a \`split\` page takes the gutter the panel used to supply. The wrapper carries \`data-page-flush\` and the \`main\` part a \`flush\` variant only when the page does fill the edge. On mobile it stays a column at the drawer's outer edge, beside the panel, as the hairline column on the canvas whatever the variant.
- **expandOnHover**: boolean (default false) - With \`collapsible="icon"\`, hovering or focusing into the collapsed panel expands it to \`width\` over the page (\`data-peek="true"\`) while the reserved column stays at \`widthIcon\`, so page content does not reflow. Group titles keep their space on the rail and fade in without shifting the links. The persisted collapsed state is untouched, and the peeked panel renders exactly like an expanded one: group headers, badges, search, inline submenus, and inline tree branches all come back, and the rail or resize handle travels to its inner edge.
- **edgeReveal**: boolean (default true) - Pointer/focus edge preview for hidden offcanvas sidebars. Hover reveal overlays content, remains resizable when configured, and re-hides after the pointer leaves its small rectangular tolerance. Dragging the sidebar closed suppresses immediate hover reopening until the pointer leaves the edge trigger; toggle/click opens persistently.
- **resizable**: boolean | SidebarResizableOptions - Enables pointer and keyboard resizing while expanded, icon-collapsed, or temporarily edge-revealed. \`minWidth\` and \`maxWidth\` (CSS lengths or px numbers, defaults \`12rem\` and \`32rem\`) bound the expanded width reported and stored. A \`maxWidth\` below \`minWidth\` throws. Dragging outward from icons adds elastic resistance (up to 48px) until crossing the expand threshold (an explicit \`collapseThreshold\` above the icon width, or halfway to \`minWidth\` by default): releasing before the threshold springs back to icons, while crossing it smoothly opens the sidebar to its expanded width and seamlessly hands off to continuous resizing if the pointer keeps dragging past that edge. The default collapse threshold is 25% of \`minWidth\`. Dragging an expanded panel past its bounds adds up to 48px of elastic travel that springs back on release. Use \`storageKey\` to restore and persist the expanded width across sessions.
  - \`onWidthChange({ width, isUserInteraction })\` reports every expanded-width change with one named payload: continuously while the user resizes (\`isUserInteraction: true\`) and once when a stored width is restored (\`isUserInteraction: false\`).

### Content
- **items**: SidebarGroup[] - Data-driven body navigation.
- **views**: Record<string, SidebarView> - Named panel contents, one on screen at a time, replacing \`items\` and \`content\`. See SidebarView.
- **headerButton** / **footerButton**: SidebarMenuButtonItem - Sticky large rows.
- **search**: SidebarSearch - Header search input; use its native \`oninput\` handler.
- **headerMenu** / **footerMenu**: SidebarMenuEntry[] - Sticky quick menus.
- Menu entries and nested entries accept \`size: 'small' | 'normal' | 'large'\` for row geometry.
- **header**, **content**, **footer**, **children**, **banner**: Snippet<[SidebarApi]> - Escape hatches. The \`header\` snippet renders **first** in the header region, above \`headerButton\`, \`search\` and \`headerMenu\`.

### Styling
- **class**: string - Classes applied to the Sidebar root.
- **theme**: SidebarThemeProps - Semantic part overrides such as \`panel\`, \`header\`, \`nav\`, \`footer\`, menu, search, rail, and mobile drawer parts. Every part, with the element it lands on, its variants and their default classes, is listed in the entasis skill's \`theme-parts/sidebar.md\`; the registry key is \`sidebar\`.

## Motion

- **motion** theme slot: the height animation shared by collapsible groups, inline submenus, and
  tree branches. Its \`in\` / \`out\` \`duration\`, \`delay\` and \`easing\` (motion tokens) time the
  open and the close; the panel animates its height, block padding, borders and margins.
- Ladder: \`<Theme components={{ sidebar: { motion } }}>\` → \`setSidebarTheme({ motion })\` →
  \`theme.motion\`. Reduced motion collapses it to 0.
- The \`view\` variant (\`part: 'view'\`) is the pager between views: \`in.x\` / \`out.x\` is how far a view travels (default \`'100%'\`: the two views slide side by side like pages) while it fades between \`opacity\` (default 0) and 1, at the \`slow\` duration on the \`enter\` easing. The back swipe moves the same layers the view change would, with the same travel and opacity. Reduced motion makes the switch instant while a swipe still follows the finger.

## Restyle recipes

The five asks that come up first, as the override to copy. Each one is rendered and asserted by
\`sidebar-recipes.svelte.test.ts\`, so it cannot drift from the component. One rule behind them: a
default written under a variant prefix (\`data-[active-variant=solid]:data-active:bg-selected\`,
\`data-[side=left]:border-r\`) is only replaced by an override carrying the same prefixes; an
unprefixed class coexists with it and loses on specificity. \`theme-parts/sidebar.md\` shows every
default verbatim, prefixes included.

- **Dark panel.** \`dark\` scopes the dark theme's variables to the panel, so every neutral ink inside
  flips with it (every theme also emits its variables on \`.<name>\`, so the class scopes the dark theme to one subtree); needs a theme named \`dark\`, which the documented setup declares.
  \`theme={{ panel: { base: 'dark bg-slate-900' }, mobilePanel: { base: 'dark bg-slate-900' } }}\`
- **Active row in your colour.** \`activeVariant="solid"\` plus the same prefix chain as the default:
  \`theme={{ menuButton: { base: 'rounded-full', activeVariant: { solid: 'data-[active-variant=solid]:data-active:bg-indigo-600 data-[active-variant=solid]:data-active:text-white' } } }}\`
- **No hover change.** The overlay is a \`::before\` and the default also brightens the ink on hover:
  \`theme={{ menuButton: { base: 'state-layer-none hover:text-inherit' }, subButton: { base: 'state-layer-none hover:text-neutral/70' } }}\`
- **Flat panel.** The edge is a prefixed \`border-r\` / \`border-l\` on the admin variant, the shadow a
  \`raised-*\` on the floating ones:
  \`theme={{ panel: { base: 'raised-none', variant: { admin: 'data-[side=left]:border-r-0 data-[side=right]:border-l-0' } } }}\`
- **Row height.** A plain height beats the compound \`h-control-*\`: \`theme={{ menuButton: { base: 'h-11' } }}\`
- **Bigger icons.** A prop, not a theme: \`iconSize="large"\`.

## Styling hooks

\`data-open\` on a disclosure toggle is a presence attribute (before 0.12.0 a submenu toggle carried \`data-open="true"\`); match it with \`[data-open]\` or \`data-open:\`.

Attributes are presence attributes (set while the state holds, omitted otherwise) unless they carry a value.

**Data attributes**
- \`data-state\`: On the root: \`expanded\` or \`collapsed\`.
- \`data-display-state\`: On the root: what is on screen, \`expanded\`, \`collapsed\` (the icon rail) or \`hidden\`.
- \`data-collapsible\`: On the root: \`icon\` while collapsed to the icon rail, \`offcanvas\` while hidden, empty while expanded.
- \`data-side\`: On the root, the panel and its rail and handles: \`left\` or \`right\`.
- \`data-variant\`: On the root: the resolved \`variant\`.
- \`data-size\`: On the root: the resolved \`size\`.
- \`data-density\`: On the root: the resolved \`density\`.
- \`data-peek\`: On the layout wrapper: \`true\` while a hover peek shows the collapsed panel at full width.
- \`data-active\`: On a row: \`true\` while it is the current page (\`isActive\`).
- \`data-active-variant\`: On a row: the resolved \`activeVariant\`.
- \`data-open\`: On the toggle of a collapsible group, a submenu or a tree branch, and on its panel: present while it is open.
- \`data-closed\`: On the toggle of a collapsible group, a submenu or a tree branch, and on its panel: present while it is closed, including during the exit transition.
- \`data-entering\`: On a group, submenu or tree branch panel: present while its opening animation plays.
- \`data-exiting\`: On a group, submenu or tree branch panel: present while its closing animation plays.
- \`data-popup-open\`: On a row: present while one of its popups is open, its \`menu\`, its flyout on the collapsed rail, or its tooltip (every row on the collapsed rail, and every row with \`tooltips="always"\`). Match \`[aria-expanded="true"]\` to style an open menu or flyout only.
- \`data-sidebar\`: The part (\`sidebar\`, \`menu-button\`, \`menu-sub\`, \`group-content\`, \`rail\`, ...).

**CSS variables**
- \`--sidebar-width\`: On the root: the expanded panel width. A drag or keyboard resize updates it once it ends; meanwhile the panel follows the pointer directly.
- \`--sidebar-width-icon\`: On the root: the width of the collapsed icon rail.
- \`--sidebar-width-mobile\`: On the root: the width of the mobile drawer.
- \`--sidebar-suffix-width\`: On a row with a \`suffix\` (its \`menu-item\` row wrapper or \`menu-sub-item\`): the suffix's measured width in px, reserved at the row's end so the label truncates before it.
- \`--disclosure-panel-height\`: On a group, submenu or tree branch panel, not inherited by its content: its measured height in px while it animates, \`auto\` once open and \`0px\` once closed.

The typed maps \`sidebarDataAttributes\` and \`sidebarCssVariables\` (from \`entasis/sidebar\`) list each name with its meaning.

## Accessibility

- The body navigation renders inside a named \`<nav>\` landmark (\`data-sidebar="nav"\`), so assistive tech can jump straight to it and tell it apart from the activity bar's own landmark.
- Active links set \`aria-current="page"\`.
- Collapsible rows and groups set \`aria-expanded\`.
- Disabled buttons use \`disabled\`; disabled links omit \`href\`, use \`aria-disabled\` and \`tabindex=-1\`, and block activation.
- Mobile drawer includes a backdrop button labelled "Close Sidebar".
- Icon-collapsed rows keep their labels mounted and visually fade them, preserving accessible names and stable icon geometry.
- Search, group controls, actions, and nested rows become inert before collapse can remove or hide them; focus returns to the owning visible row.
- A row's \`suffix\` is a sibling of its link or button, between it and the row's \`action\`: Tab reaches its controls right after the row, its content describes the row (\`aria-describedby\`), and it is \`inert\` and \`aria-hidden\` whenever the Sidebar is collapsed to icons, focus inside it returning to the row.
- A submenu row's \`action\` is a sibling of its link, so Tab reaches the action button right after the row; its trigger takes \`label\` as its accessible name, and Escape closes its menu and returns focus to the trigger. It is \`inert\` and \`aria-hidden\` whenever the Sidebar is collapsed to icons.
- Collapsible groups, tree branches, and inline submenus are disclosure panels (the shared \`disclosurePanel\` Collapsible and Accordion use): the toggle sets \`aria-expanded\` and, while the panel is rendered, \`aria-controls\` to its id; the panel carries \`data-open\` / \`data-closed\` and \`data-entering\` / \`data-exiting\`, exposes \`--disclosure-panel-height\` while it animates, and stays \`inert\` while it closes. Open, close and sidebar-collapse changes animate the panel's height and reverse from where they are when interrupted; the \`motion\` slot's duration, delay and easing time them.
- Tree roots use menu-row styling and nested tree nodes use submenu-row styling. In desktop icon mode, a root folder, and a menu row with \`items\` and no \`href\`, \`view\` or \`menu\`, is a disclosure button (\`aria-expanded\`, \`aria-controls\`) that opens a flyout holding a named \`<nav>\` of links, with NavigationMenu's semantics: nested folders are named sub-lists, a row with an \`onclick\` and no \`href\` is a button, a disabled sub entry stays listed without a destination, and a press on any row closes the flyout (the row's own handler runs first, and \`preventDefault()\` keeps it open). Opening from the keyboard keeps focus on the row; Tab enters the flyout's links, Tab past the last one continues after the row and closes it, Shift+Tab from the first returns to the row, and Escape closes it and refocuses the row. There is no \`role="menu"\`; root leaves retain direct navigation and tooltips.
- Row menus, flyouts and tooltips open toward the page: at the inline end of a \`left\` sidebar and the inline start of a \`right\` one, the side the layout row puts the page on in either reading direction (a \`left\` sidebar is the row's start, on the right in right-to-left). An explicit \`menuSide\` wins.
- When \`rail\` and \`resizable\` are both enabled, one edge control owns double-click-to-toggle, drag resize, and keyboard resize without overlapping hitboxes.
- Hidden offcanvas sidebars keep that combined edge control while temporarily revealed. Resizing does not pin the sidebar open; leaving the panel, trigger, and handle tolerance re-hides it without discarding the configured width.
- Both peeks (edge reveal and \`expandOnHover\`) stay open while focus is inside the panel or while an overlay opened from inside it is open, including nested submenus. They release about 120ms after the pointer, focus, and every such overlay are gone.
- The activity bar is its own \`<nav>\` landmark with a \`<ul>\` of items, a roving tabindex, and ArrowUp/ArrowDown/Home/End navigation that loops and skips disabled items. Tab lands on the \`isActive\` item. Each square takes its accessible name from \`label\`, with a string or number \`badge\` appended to it, and shows \`label\` as a tooltip on hover and focus.
- A hidden offcanvas panel is \`inert\`, so Tab never lands in a panel parked off screen; a peek makes it interactive again.
- Views: when focus sat in the view being replaced, it lands on the back row after going deeper and on the row that opened the view after coming back. A view change from outside the panel (a route) leaves focus where it is. The back swipe is a shortcut; the back row stays the accessible path.

## Notes

- Dropdown menus use Entasis \`PopupMenu\` and \`MenuItem[]\`.
- The component uses semantic Entasis tokens. Do not add shadcn \`sidebar-*\` color tokens.
- Snippet icons from \`entasis/icons/*\` are the preferred icon format.

## AI agents

Under \`<Theme webmcp>\`, its links on this site join the \`navigate\` tool of AI agents, and its rows that only run a handler join \`run_command\`. \`tool={false}\` keeps them from agents. See \`entasis/webmcp\`.
`;
