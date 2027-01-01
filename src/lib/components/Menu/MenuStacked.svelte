<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		back: en.back,
		noResults: en.noResults,
		search: en.search,
		searchEllipsis: en.searchEllipsis
	};
</script>

<script lang="ts">
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { useNavigation } from '$lib/utils/useNavigation.svelte.js';
	import MenuOption from '../MenuOption/MenuOption.svelte';
	import { usePopoverContext } from '../Popover/popover.state.svelte.js';
	import Separator from '../Separator/Separator.svelte';
	import Slot from '../Slot/Slot.svelte';
	import Stepper from '../Stepper/Stepper.svelte';
	import MenuRows from './MenuRows.svelte';
	import MenuSearchField from './MenuSearchField.svelte';
	import MenuStackedBackHeader from './MenuStackedBackHeader.svelte';
	import {
		createSearchKeys,
		rowValue,
		useMenuSearch,
		watchHighlight
	} from './menu.filter.svelte.js';
	import type { MenuFilterOptions, MenuItem, MenuProps } from './menu.props.js';
	import {
		focusMenuOnMount,
		omitKeys,
		submenuFields,
		useMenuDirection,
		type SubmenuItem,
		type SubmenuRow
	} from './menu.shared.svelte.js';
	import { useMenuTheme } from './menu.theme.js';
	import {
		filterMenuItems,
		findSubmenu,
		getMenuMaxDepth,
		hasMenuRows,
		submenuKey
	} from './menuTree.js';

	type MenuPathEntry = {
		/** The row as it was when the level opened. */
		item: SubmenuItem;
		/** Finds the row again among the current items. */
		key: string | undefined;
		/** The row that opened the level, which takes focus back when the level closes. */
		trigger: HTMLElement | null;
	};

	let {
		items,
		class: className = '',
		theme,
		density: densityProp,
		size = 'normal',
		color,
		header,
		footer,
		focusOnMount,
		filter,
		search = $bindable(),
		defaultSearch,
		onSearchChange,
		onHighlightChange,
		empty,
		...attachments
	}: MenuProps = $props();

	const density = $derived(useDefaultDensity(densityProp));

	const id = $props.id();
	const parentPopover = usePopoverContext();
	const classes = $derived(useMenuTheme(theme));
	const t = $derived(useScopedI18n(I18N));
	const maxDepth = $derived(getMenuMaxDepth(items));
	const panels = $derived(Array.from({ length: maxDepth + 1 }, (_, depth) => depth));

	const direction = useMenuDirection(parentPopover);

	let opened = $state<MenuPathEntry[]>([]);
	// The open levels as `items` gives them now: a parent that rebuilds its items (a checkbox it
	// flips) is what an open level shows, not the row it was opened from.
	const path = $derived.by(() => {
		let level = items;
		return opened.map((entry) => {
			const item = findSubmenu(level, entry.key) ?? entry.item;
			level = item.menu ?? [];
			return { ...entry, item };
		});
	});
	const activeStep = $derived(path.length);
	let listElement: HTMLElement | null = null;

	// The search text of the root level is the menu's own `search`; a submenu level keeps its text
	// here while it is open, and starts empty each time it opens.
	const rootQuery = useMenuSearch({
		filter: () => filter,
		search: () => search,
		write: (next) => {
			search = next;
		},
		defaultSearch: () => defaultSearch,
		onSearchChange: () => onSearchChange
	});
	let levelSearches = $state<string[]>([]);

	/** The filter of a level, `null` when it has none. */
	const levelFilter = (depth: number): MenuFilterOptions | null => {
		const option = depth === 0 ? filter : path[depth - 1]?.item.filter;
		if (option === undefined || option === false) return null;
		return option === true ? {} : option;
	};
	const levelSearch = (depth: number) =>
		depth === 0 ? rootQuery.search : (levelSearches[depth] ?? '');
	const activeFilter = $derived(levelFilter(activeStep));

	const navigation = useNavigation({
		typeahead: true,
		// A level with a search field keeps focus in the field: its rows are only highlighted.
		get virtualFocus() {
			return activeFilter !== null;
		},
		orientation: () => 'vertical',
		loop: true,
		id,
		enableHoverFocus: true,
		defaultFocusedIndex: () => navigation.lastFocusedIndex ?? 0
	});

	$effect(() => {
		if (opened.length > maxDepth) opened = opened.slice(0, maxDepth);
	});

	let searchField = $state<HTMLInputElement | null>(null);

	focusMenuOnMount({
		focusOnMount: () => focusOnMount,
		navigation,
		searchable: () => activeFilter !== null,
		searchField: () => searchField
	});

	const getPanelItems = (depth: number): MenuItem[] => {
		const level = depth === 0 ? items : (path[depth - 1]?.item.menu ?? []);
		const options = levelFilter(depth);
		if (!options) return level;
		return depth === 0
			? rootQuery.visible(level)
			: filterMenuItems(level, levelSearch(depth), options);
	};

	const getPanelEntry = (depth: number) => path[depth - 1] ?? null;

	/** The first row of a level a key can land on: after its back control, skipping disabled rows. */
	const focusFirstRowOf = (depth: number) => {
		if (levelFilter(depth)) {
			searchField?.focus({ preventScroll: true });
			return;
		}
		const panel = listElement?.querySelector<HTMLElement>(`[data-menu-depth="${depth}"]`);
		const rows = Array.from(panel?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
		const first = rows.find(
			(row, index) =>
				index > 0 && !row.matches(':disabled') && row.getAttribute('aria-disabled') !== 'true'
		);
		(first ?? rows[0])?.focus();
	};

	const openSubmenu = async (depth: number, trigger: HTMLElement, item: SubmenuItem) => {
		levelSearches = levelSearches.slice(0, depth + 1);
		const level = depth === 0 ? items : (path[depth - 1]?.item.menu ?? []);
		opened = [...opened.slice(0, depth), { item, key: submenuKey(level, item), trigger }];
		await tick();
		focusFirstRowOf(depth + 1);
	};

	const closeSubmenu = async () => {
		const currentEntry = path.at(-1);
		if (!currentEntry) return;
		levelSearches = levelSearches.slice(0, path.length);
		opened = opened.slice(0, -1);
		await tick();
		if (searchField) searchField.focus({ preventScroll: true });
		else if (currentEntry.trigger?.isConnected) currentEntry.trigger.focus();
	};

	/** Edits the text of the active level; the first match is highlighted so Enter presses it. */
	const editSearch = (next: string) => {
		const depth = activeStep;
		if (depth === 0) rootQuery.set(next);
		else levelSearches[depth] = next;
		void tick().then(() => {
			if (next.trim() === '') navigation.clearFocus();
			else navigation.focusFirst();
		});
	};

	// The rows of the level on show, for the search field's arrow keys.
	const activePanel = () =>
		listElement?.querySelector<HTMLElement>(`[data-menu-depth="${activeStep}"]`) ?? null;
	const searchKeys = createSearchKeys({
		navigation,
		list: activePanel,
		rtl: () => getComputedStyle(listElement ?? document.body).direction === 'rtl',
		leave: () => leaveSubmenu()
	});

	// The highlighted row names the field's active descendant and goes to `onHighlightChange`.
	let activeId = $state<string | undefined>();
	const trackHighlight = $derived(
		!!onHighlightChange || path.some((entry) => !!entry.item.onHighlightChange)
	);
	const watchList = (node: HTMLElement) =>
		watchHighlight(node, (row) => {
			activeId = row?.id || undefined;
			const report =
				activeStep === 0 ? onHighlightChange : path[activeStep - 1]?.item.onHighlightChange;
			report?.(rowValue(row));
		});

	// A press on a row keeps focus in the search field.
	const keepFocusInField = (event: MouseEvent) => {
		if (activeFilter) event.preventDefault();
	};

	const getBackControlLabel = (entry: MenuPathEntry | null) => {
		const title = entry?.item.title;
		return typeof title === 'string' ? `${t.back}: ${title}` : t.back;
	};

	const attachItemReference = (isActivePanel: boolean) => (node: HTMLElement) => {
		if (!isActivePanel) return;
		return navigation.itemReference(node);
	};

	// Returns whether there was a level to leave: on a root row ArrowLeft stays unhandled.
	const leaveSubmenu = () => {
		if (path.length === 0) return false;
		void closeSubmenu();
		return true;
	};

	const attachPrevious = (node: HTMLElement) => {
		Object.assign(node, { onPrevious: leaveSubmenu });
	};

	/** Registers a row of the active level with this menu's navigation. */
	const rowAttach = (isActivePanel: boolean): Attachment<HTMLElement> => {
		const register = attachItemReference(isActivePanel);
		return (node) => {
			const off = register(node);
			attachPrevious(node);
			return off;
		};
	};
</script>

<div
	class={classes.root({ density, className })}
	data-size={size}
	data-density={density}
	data-color={color}
	{...direction.panel ? { dir: direction.panel } : {}}
	{...attachments}
>
	{#if activeStep === 0}
		<Slot render={header} renderIf={!!header} class={classes.header()} />
	{/if}

	<!-- The search field of the level on show; keyed by level, so each level starts on a field of its own. -->
	{#key activeStep}
		{#if activeFilter}
			<MenuSearchField
				bind:input={searchField}
				value={levelSearch(activeStep)}
				placeholder={activeFilter.placeholder ?? t.searchEllipsis}
				label={activeFilter.label ?? activeFilter.placeholder ?? t.search}
				{size}
				{theme}
				listId={`${id}-list`}
				{activeId}
				oninput={editSearch}
				onkeydown={searchKeys}
			/>
		{/if}
	{/key}

	<div
		id={`${id}-list`}
		class={classes.list({ density })}
		role="menu"
		tabindex="-1"
		data-size={size}
		data-density={density}
		data-color={color}
		bind:this={listElement}
		onmousedown={keepFocusInField}
		{@attach navigation.containerReference}
		{@attach trackHighlight || activeFilter ? watchList : undefined}
	>
		<Stepper
			items={panels}
			value={activeStep}
			panelRole={null}
			panelAriaLabelledby={false}
			transition={{
				in: { duration: 240, easing: 'quintOut' },
				out: { duration: 240, easing: 'quintOut' }
			}}
		>
			{#snippet children({ item: depth })}
				{@const isActivePanel = depth === activeStep}
				{@const panelItems = getPanelItems(depth)}
				{@const panelEntry = getPanelEntry(depth)}
				{@const hasBackControl = depth > 0}

				{#if depth <= activeStep}
					<div class={classes.list({ density })} data-menu-depth={depth}>
						{#if hasBackControl}
							<MenuStackedBackHeader
								opener={panelEntry?.item ?? null}
								label={getBackControlLabel(panelEntry)}
								{density}
								{size}
								{color}
								{theme}
								onBack={() => {
									void closeSubmenu();
								}}
								itemReference={attachItemReference(isActivePanel)}
								backReference={attachPrevious}
							/>
							<Separator theme={theme?.separator} />
						{/if}

						{#snippet submenu(item: SubmenuItem, { caret, attrs }: SubmenuRow)}
							<MenuOption
								role="menuitem"
								{density}
								{size}
								{...color ? { color } : {}}
								{...omitKeys(item, submenuFields)}
								suffix={item.suffix ?? caret}
								theme={theme?.submenu}
								attrs={{
									...item.attrs,
									...attrs,
									'aria-haspopup': 'menu',
									'aria-expanded': 'false',
									'data-menu-keep-open': 'true'
								}}
								onclick={(event) => {
									item.onclick?.(event);
									if (item.openOnClick ?? true)
										void openSubmenu(depth, event.currentTarget as HTMLElement, item);
								}}
								{@attach attachItemReference(isActivePanel)}
								{@attach (node) => {
									Object.assign(node, {
										onNext: () => {
											void openSubmenu(depth, node, item);
										},
										onPrevious: leaveSubmenu
									});
								}}
							/>
						{/snippet}
						<MenuRows
							items={panelItems}
							id={`${id}-${depth}`}
							{density}
							{size}
							{color}
							{theme}
							{trackHighlight}
							rowAttach={rowAttach(isActivePanel)}
							{submenu}
						/>
					</div>
				{/if}
			{/snippet}
		</Stepper>
	</div>

	{#if activeFilter && !hasMenuRows(getPanelItems(activeStep))}
		<!-- Outside the menu: it may only own rows. A status region, so the message is announced. -->
		<div role="status" class={classes.empty({ density })}>
			{#if empty}
				{@render empty()}
			{:else}
				{t.noResults}
			{/if}
		</div>
	{/if}

	{#if activeStep === 0}
		<Slot render={footer} renderIf={!!footer} class={classes.footer()} />
	{/if}
</div>
