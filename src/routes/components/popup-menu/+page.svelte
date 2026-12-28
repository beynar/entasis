<script lang="ts">
	import { Button } from 'entasis/button';
	import { tick } from 'svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { arrowControl, arrowCode, arrowProp } from '../popover/arrowControl.js';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import DocPage from '../../DocPage.svelte';
	import { PopupMenu, type MenuItem } from 'entasis/popup-menu';
	import { densities, sizes } from '$lib/utils/tokens.js';
	import { userIcon } from 'entasis/icons/user';
	import { gearIcon } from 'entasis/icons/gear';
	import { signOutIcon } from 'entasis/icons/signOut';
	import { questionIcon } from 'entasis/icons/question';
	import { checkIcon } from 'entasis/icons/check';
	import { caretRightIcon } from 'entasis/icons/caretRight';
	import { trashIcon } from 'entasis/icons/trash';
	import { bellIcon } from 'entasis/icons/bell';
	import { lockIcon } from 'entasis/icons/lock';
	import { houseIcon } from 'entasis/icons/house';
	import { dotsThreeVerticalIcon } from 'entasis/icons/dotsThreeVertical';
	import { plusIcon } from 'entasis/icons/plus';

	let clickCount = $state(0);
	let lastChosen = $state('nothing yet');
	let externalMenuOpen = $state(false);
	let contextMenuOpen = $state(false);
	// A floating-ui virtual element: a zero-size rect at the cursor, so the menu anchors to the pointer.
	let contextMenuRef = $state<{ getBoundingClientRect: () => DOMRect } | null>(null);

	const controls = createComponentControls([
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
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
		arrowControl
	]);

	// Basic menu items
	const basicItems: MenuItem[] = [
		{ type: 'option', title: 'New File' },
		{ type: 'option', title: 'Open...' },
		{ type: 'option', title: 'Save' },
		{ type: 'separator' },
		{ type: 'option', title: 'Exit' },
		{
			type: 'submenu',
			title: 'Submenu',
			menu: [
				{ type: 'option', title: 'New File' },
				{ type: 'option', title: 'Open...' },
				{ type: 'option', title: 'Save' },
				{ type: 'separator' },
				{ type: 'option', title: 'Exit' }
			]
		}
	];

	// User profile menu
	const profileItems: MenuItem[] = [
		{
			type: 'option',
			prefix: userIcon,
			title: 'John Doe',
			description: 'john.doe@example.com'
		},
		{ type: 'separator' },
		{ type: 'option', prefix: houseIcon, title: 'Dashboard' },
		{ type: 'option', prefix: userIcon, title: 'Profile' },
		{ type: 'option', prefix: gearIcon, title: 'Settings' },
		{
			type: 'submenu',
			prefix: bellIcon,
			title: 'Notifications',
			suffix: caretRightIcon,
			menu: [
				{ type: 'option', title: 'Email Notifications' },
				{ type: 'option', title: 'Push Notifications' },
				{ type: 'separator' },
				{ type: 'option', title: 'Notification Settings' }
			]
		},
		{ type: 'separator' },
		{ type: 'option', prefix: questionIcon, title: 'Help & Support' },
		{ type: 'separator' },
		{ type: 'option', prefix: signOutIcon, title: 'Log Out', color: 'danger' }
	];

	// Actions menu with buttons
	const actionItems: MenuItem[] = [
		{
			type: 'button',
			children: 'Save Draft',
			variant: 'ghost',
			fullWidth: true,
			onclick: () => alert('Saved as draft')
		},
		{
			type: 'button',
			children: 'Publish',
			variant: 'solid',
			color: 'primary',
			fullWidth: true,
			onclick: () => alert('Published!')
		},
		{ type: 'separator' },
		{
			type: 'button',
			children: 'Delete',
			variant: 'soft',
			color: 'danger',
			fullWidth: true,
			onclick: () => alert('Deleted')
		}
	];

	// Context menu items
	const contextItems: MenuItem[] = [
		{ type: 'option', title: 'Open', onclick: () => alert('Open') },
		{ type: 'option', title: 'Open in New Tab', onclick: () => alert('Open in new tab') },
		{ type: 'separator' },
		{ type: 'option', title: 'Copy Link', onclick: () => alert('Link copied') },
		{ type: 'option', title: 'Share', suffix: caretRightIcon },
		{ type: 'separator' },
		{ type: 'option', prefix: trashIcon, title: 'Delete', color: 'danger' }
	];

	// Interactive items
	const interactiveItems: MenuItem[] = $derived([
		{
			type: 'option',
			title: `Clicked ${clickCount} times`,
			onclick: () => clickCount++
		},
		{ type: 'separator' },
		{
			type: 'button',
			children: 'Reset Counter',
			variant: 'ghost',
			fullWidth: true,
			onclick: () => (clickCount = 0)
		}
	]);

	// Edit menu
	const editItems: MenuItem[] = [
		{ type: 'option', title: 'Undo' },
		{ type: 'option', title: 'Redo' },
		{ type: 'separator' },
		{ type: 'option', title: 'Cut' },
		{ type: 'option', title: 'Copy' },
		{ type: 'option', title: 'Paste' }
	];

	// View menu
	const viewItems: MenuItem[] = [
		{ type: 'option', title: 'Zoom In' },
		{ type: 'option', title: 'Zoom Out' },
		{ type: 'option', title: 'Reset Zoom' },
		{ type: 'separator' },
		{ type: 'option', title: 'Full Screen' }
	];

	// Settings menu with colors
	const settingsItems: MenuItem[] = [
		{ type: 'option', title: 'Account', color: 'primary', prefix: checkIcon },
		{ type: 'option', title: 'Privacy', color: 'success', prefix: lockIcon },
		{ type: 'option', title: 'Notifications', color: 'info', prefix: bellIcon },
		{ type: 'separator' },
		{ type: 'option', title: 'Delete Account', color: 'danger', prefix: trashIcon }
	];

	// Two submenu levels: choosing an item at any depth closes the whole tree.
	const nestedItems: MenuItem[] = [
		{ type: 'option', title: 'Rename', onclick: () => (lastChosen = 'Rename') },
		{
			type: 'submenu',
			title: 'Share',
			menu: [
				{ type: 'option', title: 'Copy link', onclick: () => (lastChosen = 'Copy link') },
				{
					type: 'submenu',
					title: 'Export',
					menu: [
						{ type: 'option', title: 'PDF', onclick: () => (lastChosen = 'Export as PDF') },
						{
							type: 'option',
							title: 'Markdown',
							onclick: () => (lastChosen = 'Export as Markdown')
						}
					]
				}
			]
		}
	];

	const debugSafeAreaItems: MenuItem[] = [
		{ type: 'option', title: 'Option 1' },
		{
			type: 'submenu',
			title: 'Debug hover',
			openOnHover: true,
			openOnClick: false,
			debugSafeArea: true,
			menu: [
				{ type: 'option', title: 'Sub 1' },
				{ type: 'option', title: 'Sub 2' }
			]
		},
		{ type: 'option', title: 'Option 2' }
	];

	async function handleContextMenu(e: MouseEvent) {
		e.preventDefault();
		const x = e.clientX;
		const y = e.clientY;
		// Close first (if already open) so a second right-click re-mounts and repositions.
		contextMenuOpen = false;
		await tick();
		// Anchor to the cursor via a virtual element instead of the container.
		contextMenuRef = { getBoundingClientRect: () => new DOMRect(x, y, 0, 0) };
		contextMenuOpen = true;
	}
</script>

<DocPage
	title="Popup menu"
	subtitle="A contextual menu that floats near its trigger."
	component="PopupMenu"
	features={[
		'Styling hooks: Popover panel attributes on the popup, data-popup-open on the trigger, row state attributes (menuDataAttributes)',
		'Popover + Menu composition',
		'Bindable open for external control',
		{ label: 'Hover or click open, escape dismiss', test: 'a11y:popup-menu.escape' },
		{
			label: 'Trigger carries aria-haspopup, aria-expanded, aria-controls',
			test: 'a11y:popup-menu.trigger-aria'
		},
		'Mobile-sheet submenus stack automatically',
		{
			label: 'Choosing an item at any depth closes the menu; floating menus refocus the trigger',
			test: 'a11y:popup-menu.item-closes-tree'
		},
		{
			label: 'A keyboard open highlights the first row, a pointer open focuses the menu',
			test: 'a11y:popup-menu.initial-focus'
		},
		{
			label: 'Tab closes the menu and moves on after the trigger',
			test: 'a11y:popup-menu.tab-leaves'
		},
		{
			label: 'Repeating a keyboard press on a submenu row closes it',
			test: 'a11y:popup-menu.submenu-toggle'
		},
		'Context menu via external ref',
		'morph turns the trigger into the menu and back, without moving the page'
	]}
>
	<ComponentCard
		{controls}
		description="A basic dropdown menu anchored to a trigger button."
		code={`<PopupMenu
	trigger={{ content: 'File', variant: 'outline' }}
	position="bottom-start"
	size="${controls.value.size}"${arrowCode(controls.value.arrow)}
	menu={{
		density: '${controls.value.density}',
		items: [
			{ type: 'option', title: 'New File' },
			{ type: 'option', title: 'Open...' },
			{ type: 'option', title: 'Save' },
			{ type: 'separator' },
			{ type: 'option', title: 'Exit' },
			{
				type: 'submenu',
				title: 'Submenu',
				menu: [
					{ type: 'option', title: 'New File' },
					{ type: 'option', title: 'Open...' },
					{ type: 'option', title: 'Save' },
					{ type: 'separator' },
					{ type: 'option', title: 'Exit' }
				]
			}
		]
	}}
/>`}
	>
		<PopupMenu
			trigger={{ content: 'File', variant: 'outline' }}
			position="bottom-start"
			size={controls.value.size}
			arrow={arrowProp(controls.value.arrow)}
			menu={{ items: basicItems, density: controls.value.density }}
		/>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Custom trigger"
			description="A single button in the snippet automatically opens the menu. For multiple controls, attach popover.trigger to the intended one."
			code={`<PopupMenu menu={{items}}>
	{#snippet trigger()}<Button variant="outline">Actions</Button>{/snippet}
</PopupMenu>`}
		>
			<PopupMenu menu={{ items: basicItems }}>
				{#snippet trigger()}<Button variant="outline">Actions</Button>{/snippet}
			</PopupMenu>
		</ComponentCard>
		<ComponentCard
			title="Morph"
			description="morph turns the trigger itself into the menu, and the menu back into it. The box grows from the edges, radius and shadow of the trigger to those of the menu, the background of the trigger fades where it is, and the two contents fade and slide toward the side the menu opens on. The trigger keeps its place, so nothing around it moves. Submenus open as usual."
			code={`<PopupMenu
	morph
	trigger={{ content: 'New', prefix: plusIcon }}
	position="bottom-start"
	menu={{ items }}
/>
<PopupMenu
	morph
	trigger={{ prefix: dotsThreeVerticalIcon, variant: 'ghost', squared: true, label: 'More' }}
	position="bottom-end"
	menu={{ items }}
/>`}
		>
			<div class="flex flex-wrap items-center gap-4">
				<PopupMenu
					morph
					trigger={{ content: 'New', prefix: plusIcon }}
					position="bottom-start"
					menu={{ items: basicItems }}
				/>
				<PopupMenu
					morph
					trigger={{ content: 'Options', variant: 'outline' }}
					position="bottom"
					menu={{ items: settingsItems }}
				/>
				<PopupMenu
					morph
					trigger={{ content: 'Share', color: 'primary', class: 'rounded-full' }}
					position="top-start"
					menu={{ items: editItems }}
				/>
				<PopupMenu
					morph
					trigger={{
						prefix: dotsThreeVerticalIcon,
						variant: 'ghost',
						squared: true,
						label: 'More'
					}}
					position="bottom-end"
					menu={{ items: profileItems }}
				/>
			</div>
		</ComponentCard>
		<ComponentCard description="File, edit, and view dropdown menus.">
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'File', variant: 'outline' }}
					position="bottom-start"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Edit', variant: 'outline' }}
					position="bottom-start"
					menu={{ items: editItems }}
				/>

				<PopupMenu
					trigger={{ content: 'View', variant: 'outline' }}
					position="bottom-start"
					menu={{ items: viewItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="User profile menu with icons, descriptions, and nested notifications."
		>
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'John Doe', variant: 'outline', prefix: userIcon }}
					position="bottom-end"
					menu={{ items: profileItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="Mobile-sheet popup menus automatically switch nested submenus to stacked views."
		>
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Mobile settings', variant: 'outline', prefix: gearIcon }}
					position="bottom-end"
					mobileSheet
					menu={{ items: profileItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			title="Settings menu"
			description="Checkbox and radio rows keep the menu open, so several settings change in one visit. Escape, Tab or a click outside closes it."
			code={`<PopupMenu
	trigger={{ content: 'View', variant: 'outline' }}
	menu={{
		items: [
			{ type: 'checkbox', title: 'Show hidden files', defaultValue: false },
			{
				type: 'radio-group',
				label: 'Sort by',
				defaultValue: 'name',
				items: [
					{ value: 'name', title: 'Name' },
					{ value: 'date', title: 'Date modified' }
				]
			},
			{ type: 'separator' },
			{ type: 'option', title: 'Done' }
		]
	}}
/>`}
		>
			<PopupMenu
				trigger={{ content: 'View', variant: 'outline' }}
				position="bottom-start"
				menu={{
					items: [
						{ type: 'checkbox', title: 'Show hidden files', defaultValue: false },
						{
							type: 'radio-group',
							label: 'Sort by',
							defaultValue: 'name',
							items: [
								{ value: 'name', title: 'Name' },
								{ value: 'date', title: 'Date modified' }
							]
						},
						{ type: 'separator' },
						{ type: 'option', title: 'Done' }
					]
				}}
			/>
		</ComponentCard>

		<ComponentCard
			title="Command menu with a search field"
			description="filter puts a search field above the rows and focuses it on open. Type to narrow the rows, ArrowDown to highlight, Enter to choose. The Move to submenu has a search field of its own."
			code={`<PopupMenu
	trigger={{ content: 'Commands', variant: 'outline' }}
	menu={{ items, filter: { placeholder: 'Find a command' } }}
/>`}
		>
			<PopupMenu
				trigger={{ content: 'Commands', variant: 'outline' }}
				position="bottom-start"
				menu={{
					filter: { placeholder: 'Find a command' },
					items: [
						{ type: 'option', title: 'Open file' },
						{ type: 'option', title: 'Open folder' },
						{ type: 'option', title: 'Save' },
						{ type: 'option', title: 'Save as' },
						{
							type: 'submenu',
							title: 'Move to',
							filter: { placeholder: 'Pick a folder' },
							menu: [
								{ type: 'option', title: 'Inbox' },
								{ type: 'option', title: 'Archive' },
								{ type: 'option', title: 'Projects' }
							]
						}
					]
				}}
			/>
		</ComponentCard>

		<ComponentCard description="Menu items rendered as full-width action buttons.">
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Actions', color: 'primary' }}
					position="bottom"
					menu={{ items: actionItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Menus anchored on every side and alignment variant.">
			<div class="flex flex-wrap gap-4">
				<PopupMenu
					trigger={{ content: 'Top', variant: 'soft' }}
					position="top"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Bottom', variant: 'soft' }}
					position="bottom"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Left', variant: 'soft' }}
					position="left"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Right', variant: 'soft' }}
					position="right"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Top Start', variant: 'soft' }}
					position="top-start"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Bottom End', variant: 'soft' }}
					position="bottom-end"
					menu={{ items: basicItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Menu items that update state on each click.">
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Counter Menu', variant: 'outline', color: 'secondary' }}
					position="bottom-start"
					menu={{ items: interactiveItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Opens on hover instead of click.">
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Hover Me', variant: 'ghost' }}
					openOnHover={true}
					openOnClick={false}
					delay={200}
					closeOnMouseLeave={true}
					menu={{ items: settingsItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="Debug submenu hover safe areas: blue rectangles show pointer tolerance, orange shows the prediction cone."
		>
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Debug Safe Area', variant: 'outline' }}
					position="bottom-start"
					menu={{ items: debugSafeAreaItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="The first menu closes when you click an item. The second stays open for multiple interactions."
		>
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Closes on Click (default)', variant: 'outline' }}
					position="bottom-start"
					closeOnItemClick={true}
					menu={{ items: interactiveItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Stays Open', variant: 'outline', color: 'secondary' }}
					position="bottom-start"
					closeOnItemClick={false}
					menu={{ items: interactiveItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard
			description="Choosing an item inside a submenu closes every open submenu and the menu together, and focus returns to the trigger."
			code={`<PopupMenu
	trigger={{ content: 'Document', variant: 'outline' }}
	position="bottom-start"
	menu={{
		items: [
			{ type: 'option', title: 'Rename' },
			{
				type: 'submenu',
				title: 'Share',
				menu: [
					{ type: 'option', title: 'Copy link' },
					{
						type: 'submenu',
						title: 'Export',
						menu: [
							{ type: 'option', title: 'PDF' },
							{ type: 'option', title: 'Markdown' }
						]
					}
				]
			}
		]
	}}
/>`}
		>
			<div class="flex items-center gap-4">
				<PopupMenu
					trigger={{ content: 'Document', variant: 'outline' }}
					position="bottom-start"
					menu={{ items: nestedItems }}
				/>
				<span class="text-neutral/70 text-sm">
					Last chosen: <span class="text-neutral font-medium">{lastChosen}</span>
				</span>
			</div>
		</ComponentCard>

		<ComponentCard description="Open and observe menu state from outside the trigger.">
			<div class="flex gap-4">
				<button
					class="border-neutral rounded border px-4 py-2"
					onclick={() => (externalMenuOpen = true)}
				>
					Open Menu Externally
				</button>

				<PopupMenu
					trigger={{ content: 'Controlled Menu', variant: 'outline' }}
					bind:open={externalMenuOpen}
					position="bottom-start"
					menu={{ items: basicItems }}
				/>

				<span class="text-neutral/70 self-center text-sm">
					Menu is {externalMenuOpen ? 'open' : 'closed'}
				</span>
			</div>
		</ComponentCard>

		<ComponentCard description="Context menu opened at the pointer on right-click.">
			<div
				role="region"
				aria-label="Context menu demo area"
				class="bg-surface-raised border-neutral-muted flex h-48 w-full cursor-context-menu items-center justify-center rounded-xl border"
				oncontextmenu={handleContextMenu}
			>
				<p class="text-neutral/70">Right-click anywhere in this area</p>
			</div>

			<PopupMenu
				trigger={false}
				bind:open={contextMenuOpen}
				ref={contextMenuRef}
				position="bottom-start"
				menu={{ items: contextItems }}
			/>
		</ComponentCard>

		<ComponentCard description="Icon-only trigger buttons for compact menus.">
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ prefix: dotsThreeVerticalIcon, variant: 'ghost', squared: true }}
					position="bottom-end"
					menu={{ items: actionItems }}
				/>

				<PopupMenu
					trigger={{ prefix: gearIcon, variant: 'outline', squared: true }}
					position="bottom-end"
					menu={{ items: settingsItems }}
				/>

				<PopupMenu
					trigger={{ prefix: userIcon, variant: 'soft', color: 'primary', squared: true }}
					position="bottom-end"
					menu={{ items: profileItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Trigger button variants: solid, outline, soft, ghost, and link.">
			<div class="flex flex-wrap gap-4">
				<PopupMenu
					trigger={{ content: 'Solid', variant: 'solid', color: 'primary' }}
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Outline', variant: 'outline', color: 'secondary' }}
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Soft', variant: 'soft', color: 'success' }}
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Ghost', variant: 'ghost', color: 'info' }}
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Link', variant: 'link', color: 'neutral' }}
					menu={{ items: basicItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Custom menu theme with larger item gap.">
			<div class="flex gap-4">
				<PopupMenu
					trigger={{ content: 'Large Gap Menu', variant: 'outline' }}
					position="bottom-start"
					menu={{
						items: basicItems,
						theme: {
							root: { base: 'gap-3' }
						}
					}}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Small, normal, and large trigger button sizes.">
			<div class="flex items-center gap-4">
				<PopupMenu
					trigger={{ content: 'Small', variant: 'outline', size: 'small' }}
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Normal', variant: 'outline', size: 'normal' }}
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Large', variant: 'outline', size: 'large' }}
					menu={{ items: basicItems }}
				/>
			</div>
		</ComponentCard>

		<ComponentCard description="Application toolbar with multiple nested popup menus.">
			<div class="bg-surface border-neutral-muted flex gap-1 rounded-xl border p-1">
				<PopupMenu
					trigger={{ content: 'File', variant: 'ghost', size: 'small' }}
					position="bottom-start"
					menu={{ items: basicItems }}
				/>

				<PopupMenu
					trigger={{ content: 'Edit', variant: 'ghost', size: 'small' }}
					position="bottom-start"
					menu={{ items: editItems }}
				/>

				<PopupMenu
					trigger={{ content: 'View', variant: 'ghost', size: 'small' }}
					position="bottom-start"
					menu={{ items: viewItems }}
				/>

				<div class="border-neutral-muted mx-1 border-l"></div>

				<PopupMenu
					trigger={{ prefix: userIcon, variant: 'ghost', size: 'small', squared: true }}
					position="bottom-end"
					menu={{ items: profileItems }}
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
