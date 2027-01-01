<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		resourceListBulkActions: en.resourceListBulkActions,
		resourceListClearSelection: en.resourceListClearSelection,
		resourceListEmpty: en.resourceListEmpty,
		resourceListLabel: en.resourceListLabel,
		resourceListLoading: en.resourceListLoading,
		resourceListRowActions: en.resourceListRowActions,
		resourceListSectionCollapsed: en.resourceListSectionCollapsed,
		resourceListSectionExpanded: en.resourceListSectionExpanded,
		resourceListSelectedCount: en.resourceListSelectedCount,
		resourceListSelectionCleared: en.resourceListSelectionCleared,
		resourceListSelectSection: en.resourceListSelectSection,
		resourceListStatus: en.resourceListStatus
	};
</script>

<script lang="ts" generics="T extends ResourceListItem = ResourceListItem">
	import { onDestroy, tick } from 'svelte';
	import { on } from 'svelte/events';
	import { useDefaultColor, useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import { linkClickStaysOnPage, safeHref } from '$lib/utils/safeHref.js';
	import { composeHandlers } from '$lib/utils/handlers.js';
	import { useLiveRegions } from '$lib/utils/useLiveAnnouncer.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import Avatar from '$lib/components/Avatar/Avatar.svelte';
	import Button from '$lib/components/Button/Button.svelte';
	import Empty from '$lib/components/Empty/Empty.svelte';
	import PopupMenu from '$lib/components/PopupMenu/PopupMenu.svelte';
	import Skeleton from '$lib/components/Skeleton/Skeleton.svelte';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import type { MenuItem } from '$lib/components/Menu/menu.props.js';
	import { caretDownIcon } from '$lib/components/Icons/caretDown.js';
	import { checkIcon } from '$lib/components/Icons/check.js';
	import { dotsThreeIcon } from '$lib/components/Icons/dotsThree.js';
	import { minusIcon } from '$lib/components/Icons/minus.js';
	import { xIcon } from '$lib/components/Icons/x.js';
	import ResourceListSectionPanel from './ResourceListSectionPanel.svelte';
	import { collapseSlide, softFade, useResourceListMotionTokens } from './resourceList.motion.js';
	import type {
		ResourceListAction,
		ResourceListBulkAction,
		ResourceListBulkBarPayload,
		ResourceListItem,
		ResourceListItemPayload,
		ResourceListProps,
		ResourceListSectionPayload
	} from './resourceList.props.js';
	import {
		ResourceListState,
		isNestedInteractiveTarget,
		rowStopKey,
		safeDomToken,
		sectionStopKey,
		type NormalizedSection,
		type VisibleRowEntry
	} from './resourceList.state.svelte.js';
	import { useResourceListTheme } from './resourceList.theme.js';
	import type { ResourceListToolSource } from './resourceList.webmcp.js';

	let {
		ref = $bindable(null),
		class: className,
		items,
		sections,
		label,
		selectionMode = 'none',
		value = $bindable(),
		defaultValue,
		onValueChange,
		activeId = null,
		onActivate,
		bulkActions,
		size = 'normal',
		density: densityProp,
		color,
		variant = 'bordered',
		showSectionCounts = true,
		dividers = true,
		disabled = false,
		loading = false,
		loadingRows = 4,
		tool,
		i18n,
		theme,
		item: itemSnippet,
		leading: leadingSnippet,
		trailing: trailingSnippet,
		sectionHeader: sectionHeaderSnippet,
		bulkBar: bulkBarSnippet,
		empty: emptySnippet,
		onkeydown: consumerKeydown,
		onclick: consumerClick,
		onpointerdown: consumerPointerDown,
		onfocusin: consumerFocusIn,
		onfocusout: consumerFocusOut,
		...attachments
	}: ResourceListProps<T> = $props();

	const baseId = $props.id();
	const t = $derived(useScopedI18n(I18N, i18n));
	const density = $derived(useDefaultDensity(densityProp));
	const resolvedColor = $derived(useDefaultColor(color));
	const classes = $derived(useResourceListTheme(theme));
	const getMotionTokens = useResourceListMotionTokens();
	const live = useLiveRegions(baseId, 'live');

	let rootEl = $state<HTMLElement | null>(null);
	let listEl = $state<HTMLElement | null>(null);
	let bulkBarEl = $state<HTMLElement | null>(null);

	// Tracks the currently focused roving stop (`row:<id>` or `sec:<id>`, including focus inside
	// a row's actions menu trigger or section controls) so reorders, removals, disables, and
	// section collapses restore focus cleanly without stealing focus from external controls/iframes.
	let focusedStopKey: string | null = null;
	let bulkBarHadFocus = false;
	let pointerInBulkBar = false;
	let lastStopKeys: string[] = [];
	let openMenuContext: { stopKey: string; prevKeys: string[] } | null = null;
	let pendingRestoreAfterLoad: { prevKeys: string[]; lostKey: string | null } | null = null;

	const listState = new ResourceListState<T>({
		getItems: () => items,
		getSections: () => sections,
		getSelectionMode: () => selectionMode,
		getValue: () => value,
		setValue: (next) => {
			value = next;
		},
		getDefaultValue: () => defaultValue,
		onValueChange: () => onValueChange,
		getActiveId: () => activeId,
		getDisabled: () => disabled,
		getLoading: () => loading,
		onAnnounce: (msg) => live.announce(msg),
		formatSelectionAnnouncement: (count) =>
			count === 0 ? t.resourceListSelectionCleared : t.resourceListSelectedCount(count),
		formatSectionToggleAnnouncement: (sectionLabel, collapsed) =>
			collapsed
				? t.resourceListSectionCollapsed(sectionLabel)
				: t.resourceListSectionExpanded(sectionLabel)
	});

	onDestroy(() => {
		listState.destroy();
	});

	const resolvedLabel = $derived(label ?? t.resourceListLabel);
	const skeletonCount = $derived(
		Number.isFinite(loadingRows) ? Math.max(1, Math.min(20, Math.floor(loadingRows))) : 4
	);
	const avatarSize = $derived(size === 'large' ? 'normal' : 'small');
	const showBulkBar = $derived(
		selectionMode === 'multiple' && listState.existingSelectedIds.length > 0 && !loading
	);

	const resolveSafeHref = (href: string | undefined): string | undefined => safeHref(href);

	const isRtl = () => {
		if (typeof getComputedStyle === 'undefined' || !rootEl) return false;
		return getComputedStyle(rootEl).direction === 'rtl';
	};

	/**
	 * Activates a row from keyboard Enter or WebMCP. For safe `<a href>` rows, clicks the native
	 * anchor so both `onActivate` (via delegated click) and navigation run consistently (H4).
	 * Returns `true` only when an activation, navigation, or selection toggle actually ran (M7).
	 */
	const activateEntry = (entry: VisibleRowEntry<T>): boolean => {
		if (entry.disabled) return false;
		const url = resolveSafeHref(entry.item.href);
		if (url) {
			const node = listState.getOptionNode(entry.item.id);
			if (node instanceof HTMLAnchorElement) {
				node.click();
				return true;
			}
		}
		if (onActivate) {
			onActivate({
				item: entry.item,
				index: entry.indexInSection,
				sectionId: entry.sectionId
			});
			return true;
		}
		if (!url && selectionMode !== 'none') {
			listState.toggleItem(entry.item.id);
			return true;
		}
		return false;
	};

	const handleOptionClick = (event: MouseEvent, entry: VisibleRowEntry<T>) => {
		if (entry.disabled) {
			event.preventDefault();
			return;
		}
		const modality = event.detail === 0 ? 'keyboard' : 'pointer';
		listState.setHighlightedKey(rowStopKey(entry.item.id), modality);

		if (selectionMode === 'multiple' && event.shiftKey) {
			event.preventDefault();
			listState.toggleItem(entry.item.id, { range: true });
			return;
		}

		const url = resolveSafeHref(entry.item.href);
		if (url && linkClickStaysOnPage(event, { target: entry.item.target })) return;

		if (onActivate) {
			listState.resetArrowRangeAnchor();
			onActivate({
				item: entry.item,
				index: entry.indexInSection,
				sectionId: entry.sectionId
			});
			return;
		}
		if (!url && selectionMode !== 'none') {
			listState.toggleItem(entry.item.id);
		}
	};

	// Delegated click handler on the root so consumer `onclick` always runs first and
	// `event.preventDefault()` cancels built-in clicks (Law 3 / M10).
	const handleBuiltInClick = (event: MouseEvent) => {
		if (event.defaultPrevented || disabled || loading) return;
		const target = event.target instanceof Element ? event.target : null;
		if (!target || !rootEl?.contains(target)) return;
		const modality = event.detail === 0 ? 'keyboard' : 'pointer';

		// Ignore clicks inside bulk bar, row/section action menus, or open menus.
		if (
			target.closest(
				'[data-slot="resource-list-bulk-bar"], [data-slot="resource-list-actions"], [data-slot="resource-list-section-actions"], [role="menu"]'
			)
		) {
			return;
		}

		// Section checkbox click.
		const secCheckbox = target.closest<HTMLElement>('[data-slot="resource-list-section-checkbox"]');
		if (secCheckbox && listEl?.contains(secCheckbox)) {
			const sectionId = secCheckbox.closest<HTMLElement>('[data-section]')?.dataset.section;
			if (sectionId) {
				listState.setHighlightedKey(sectionStopKey(sectionId), modality);
				listState.toggleSectionSelection(sectionId);
			}
			return;
		}

		// Section collapse toggle click.
		const secToggle = target.closest<HTMLElement>('[data-slot="resource-list-section-toggle"]');
		if (secToggle && listEl?.contains(secToggle)) {
			const sectionId = secToggle.closest<HTMLElement>('[data-section]')?.dataset.section;
			if (sectionId) {
				listState.setHighlightedKey(sectionStopKey(sectionId), modality);
				listState.toggleSection(sectionId);
			}
			return;
		}

		// Row decorative checkbox click: toggles selection without activating or navigating.
		const rowCheckbox = target.closest<HTMLElement>('[data-slot="resource-list-checkbox"]');
		if (rowCheckbox && listEl?.contains(rowCheckbox)) {
			event.preventDefault();
			const rowId = rowCheckbox.closest<HTMLElement>('[data-slot="resource-list-row"]')?.dataset
				.rowId;
			if (rowId) {
				const entry = listState.visibleRows.find((r) => r.item.id === rowId);
				if (entry && !entry.disabled) {
					listState.setHighlightedKey(rowStopKey(entry.item.id), modality);
					listState.toggleItem(entry.item.id, { range: event.shiftKey });
				}
			}
			return;
		}

		// Row option click.
		const optionEl = target.closest<HTMLElement>('[data-slot="resource-list-option"]');
		if (optionEl && listEl?.contains(optionEl)) {
			if (isNestedInteractiveTarget(target, optionEl)) return;
			const rowId = optionEl.dataset.rowId;
			if (!rowId) return;
			const entry = listState.visibleRows.find((r) => r.item.id === rowId);
			if (entry) handleOptionClick(event, entry);
		}
	};

	const handleBuiltInKeydown = (event: KeyboardEvent) => {
		listState.handleListKeydown(event, {
			gridEl: listEl,
			isRtl,
			onActivateRow: (entry) => {
				activateEntry(entry);
			}
		});
	};

	const handleRootPointerDown = (event: PointerEvent) => {
		listState.setModality('pointer');
		if (bulkBarEl && event.target instanceof Node && !bulkBarEl.contains(event.target)) {
			bulkBarHadFocus = false;
			pointerInBulkBar = false;
		}
	};

	const handleBulkBarPointerDown = (event: PointerEvent) => {
		if (
			event.target instanceof Element &&
			event.target.closest('button, a[href], [role="button"], [tabindex]')
		) {
			pointerInBulkBar = true;
			bulkBarHadFocus = true;
		}
	};

	const handleBulkBarPointerUp = () => {
		pointerInBulkBar = false;
	};

	// L1 (WebKit): buttons don't receive focus on pointer click in WebKit, so clicking elsewhere on
	// the page later does not fire `focusout`. Clear `bulkBarHadFocus` on any pointer press outside
	// the bulk bar while it is visible.
	$effect(() => {
		if (!showBulkBar || !rootEl) return;
		return on(
			rootEl.ownerDocument,
			'pointerdown',
			(event) => {
				if (bulkBarEl && event.target instanceof Node && bulkBarEl.contains(event.target)) return;
				bulkBarHadFocus = false;
				pointerInBulkBar = false;
			},
			{ capture: true }
		);
	});

	const composedClick = $derived(composeHandlers(consumerClick, handleBuiltInClick));
	const composedKeydown = $derived(composeHandlers(consumerKeydown, handleBuiltInKeydown));
	const composedPointerDown = $derived(composeHandlers(consumerPointerDown, handleRootPointerDown));

	const registerOption = (node: HTMLElement) => {
		const id = node.dataset.rowId;
		if (!id) return;
		listState.registerOption(id, node);
		return () => listState.registerOption(id, null);
	};

	const registerRow = (node: HTMLElement) => {
		const id = node.dataset.rowId;
		if (!id) return;
		listState.registerRow(id, node);
		return () => listState.registerRow(id, null);
	};

	const registerSectionHeader = (node: HTMLElement) => {
		const sectionId = node.closest<HTMLElement>('[data-section]')?.dataset.section;
		if (!sectionId) return;
		listState.registerSectionHeader(sectionId, node);
		return () => listState.registerSectionHeader(sectionId, null);
	};

	const registerSectionPrimary = (node: HTMLElement) => {
		const sectionId = node.closest<HTMLElement>('[data-section]')?.dataset.section;
		if (!sectionId) return;
		listState.registerSectionPrimary(sectionId, node);
		return () => listState.registerSectionPrimary(sectionId, null);
	};

	const isPageLevelFocus = (doc: Document, active: Element | null): boolean =>
		!active || active === doc.body || active === doc.documentElement;

	const handleRootFocusIn = (event: FocusEvent) => {
		const target = event.target instanceof HTMLElement ? event.target : null;
		if (!target || !rootEl?.contains(target)) return;
		pendingRestoreAfterLoad = null;

		// L7: keep data-modality accurate when focus arrives via Tab / keyboard.
		if (target.matches(':focus-visible')) {
			listState.setModality('keyboard');
		}

		if (showBulkBar && bulkBarEl?.contains(target)) {
			bulkBarHadFocus = true;
			focusedStopKey = null;
			return;
		}
		bulkBarHadFocus = false;

		if (!listEl?.contains(target)) {
			focusedStopKey = null;
			return;
		}

		// Track both option AND row actions (⋯ menu trigger) under the row's stop key (H3).
		const rowEl = target.closest<HTMLElement>('[data-slot="resource-list-row"]');
		if (rowEl && listEl.contains(rowEl) && rowEl.dataset.rowId) {
			const rk = rowStopKey(rowEl.dataset.rowId);
			focusedStopKey = rk;
			listState.setHighlightedKey(rk);
			return;
		}

		const headerEl = target.closest<HTMLElement>('[data-slot="resource-list-section-header"]');
		if (headerEl && listEl.contains(headerEl)) {
			const sectionId = headerEl.closest<HTMLElement>('[data-section]')?.dataset.section;
			if (sectionId) {
				const sk = sectionStopKey(sectionId);
				focusedStopKey = sk;
				listState.setHighlightedKey(sk);
				return;
			}
		}

		focusedStopKey = null;
	};

	const handleRootFocusOut = (event: FocusEvent) => {
		if (!rootEl) return;
		if (event.relatedTarget instanceof Node && rootEl.contains(event.relatedTarget)) {
			return;
		}
		if (event.relatedTarget !== null) {
			// Focus moved deliberately to another focusable element outside ResourceList (including iframes).
			focusedStopKey = null;
			bulkBarHadFocus = false;
			pendingRestoreAfterLoad = null;
			return;
		}
		// `relatedTarget === null` can be either a click on empty body OR a browser blur caused by
		// removing/moving/disabling the focused control during a reactive DOM update. Defer clearing
		// until after the current flush so the restoration `$effect` sees it if the node was lost.
		const prevStop = focusedStopKey;
		const prevBulk = bulkBarHadFocus;
		const doc = rootEl.ownerDocument;
		queueMicrotask(() => {
			const active = doc.activeElement;
			if (!isPageLevelFocus(doc, active)) {
				if (!rootEl?.contains(active)) {
					if (focusedStopKey === prevStop) focusedStopKey = null;
					if (bulkBarHadFocus === prevBulk) bulkBarHadFocus = false;
					pendingRestoreAfterLoad = null;
				}
				return;
			}
			if (prevStop && focusedStopKey === prevStop && !pendingRestoreAfterLoad) {
				const stopNode = listState.getStopNode(prevStop);
				const stillEnabled = listState.navigableStops.some(
					(s) => s.key === prevStop && !s.disabled
				);
				if (stopNode?.isConnected && stillEnabled) {
					focusedStopKey = null;
				}
			}
			if (prevBulk && bulkBarHadFocus && bulkBarEl?.isConnected && !pointerInBulkBar) {
				bulkBarHadFocus = false;
			}
		});
	};

	const composedFocusIn = $derived(composeHandlers(consumerFocusIn, handleRootFocusIn));
	const composedFocusOut = $derived(composeHandlers(consumerFocusOut, handleRootFocusOut));

	// M3 / L2: focus a stop, retrying once after `tick()` if focus remained page-level because a
	// newly switched section primary control (e.g. checkbox removed -> rowheader) had not attached yet.
	const focusStopSafe = (key: string, modality: 'keyboard' | 'pointer') => {
		listState.focusStop(key, modality);
		if (!rootEl) return;
		const doc = rootEl.ownerDocument;
		if (isPageLevelFocus(doc, doc.activeElement)) {
			void tick().then(() => {
				if (!rootEl || !listEl || loading || disabled) return;
				if (!isPageLevelFocus(doc, doc.activeElement)) return;
				const stillEnabled = listState.navigableStops.some((s) => s.key === key && !s.disabled);
				const targetKey = stillEnabled ? key : listState.tabStopKey;
				if (targetKey) {
					focusedStopKey = targetKey;
					listState.focusStop(targetKey, modality);
				}
			});
		}
	};

	// H3 (Opus v2 #2, v3 M4): when a row or section ⋯ PopupMenu closes after deleting/disabling its owner
	// or entering a loading/disabled state, keep focus inside the list on the nearest surviving stop instead
	// of letting useFocusScope skip tabindex=-1 siblings and jump outside the list.
	const resolveMenuFocusOnClose = (stopKey: string) => () => {
		const prevKeys = openMenuContext?.stopKey === stopKey ? openMenuContext.prevKeys : lastStopKeys;
		if (openMenuContext?.stopKey === stopKey) openMenuContext = null;

		if (loading || disabled) {
			pendingRestoreAfterLoad = { prevKeys, lostKey: stopKey };
			focusedStopKey = stopKey;
			return false;
		}
		const stillEnabled = listState.navigableStops.some((s) => s.key === stopKey && !s.disabled);
		const container = listState.getStopContainerNode(stopKey);
		if (stillEnabled && container?.isConnected) {
			return true;
		}
		const nextKey = listState.findNearestEnabledSurvivor(prevKeys, stopKey) ?? listState.tabStopKey;
		if (nextKey) {
			focusedStopKey = nextKey;
			listState.setHighlightedKey(nextKey);
			return listState.getStopNode(nextKey) ?? false;
		}
		focusedStopKey = null;
		return false;
	};

	// H3 / L13 / M4: restore focus into the list when the bulk bar unmounts or disables while holding
	// focus (e.g. Clear selection, a bulk action that empties selection, or entering loading/disabled).
	$effect(() => {
		const barVisible = showBulkBar;
		const isDisabled = disabled;
		if ((barVisible && !isDisabled) || !bulkBarHadFocus || !rootEl) return;
		bulkBarHadFocus = false;
		pointerInBulkBar = false;
		const doc = rootEl.ownerDocument;
		const active = doc.activeElement;
		if (!isPageLevelFocus(doc, active)) return;
		if (loading || isDisabled) {
			pendingRestoreAfterLoad = { prevKeys: lastStopKeys, lostKey: listState.tabStopKey };
			return;
		}
		const targetKey = listState.tabStopKey;
		if (targetKey) {
			focusedStopKey = targetKey;
			focusStopSafe(targetKey, listState.modality);
		}
	});

	// H2 / H3 / M3 / M4 / L2 / Law 7: restore focus after reorders, removals, disables, loading phases,
	// section primary-control swaps, or collapses, without ever stealing focus from external controls/iframes.
	$effect(() => {
		const stops = listState.navigableStops;
		const isLoading = loading;
		const isDisabled = disabled;
		const isInactive = isLoading || isDisabled;
		// Track selectionMode and per-section enabled counts so emptying/disabling a section or turning
		// selectionMode off while a section checkbox has focus re-runs restoration (M3 / L2).
		void selectionMode;
		for (const section of listState.sections) {
			void listState.sectionSelectionState(section).itemEnabledCount;
		}
		const prevKeys = lastStopKeys;
		if (!isInactive) {
			lastStopKeys = stops.map((s) => s.key);
		}
		if (!rootEl) return;

		const doc = rootEl.ownerDocument;
		const active = doc.activeElement;

		// While inactive (loading / disabled / empty): preserve pending restore if focus is page-level
		// or still inside this list (e.g. an exiting/disabled row), and drop tracked focus immediately
		// only if the user deliberately moved focus to an external control/iframe (H2 / M4).
		if (!listEl || isInactive) {
			if (!isPageLevelFocus(doc, active) && !rootEl.contains(active)) {
				focusedStopKey = null;
				pendingRestoreAfterLoad = null;
			} else if (focusedStopKey && !pendingRestoreAfterLoad) {
				pendingRestoreAfterLoad = { prevKeys, lostKey: focusedStopKey };
			}
			return;
		}

		if (pendingRestoreAfterLoad) {
			const pending = pendingRestoreAfterLoad;
			pendingRestoreAfterLoad = null;
			if (!isPageLevelFocus(doc, active) && !rootEl.contains(active)) {
				focusedStopKey = null;
				return;
			}
			const targetKey =
				(pending.lostKey && stops.some((s) => s.key === pending.lostKey && !s.disabled)
					? pending.lostKey
					: null) ??
				(pending.lostKey
					? listState.findNearestEnabledSurvivor(pending.prevKeys, pending.lostKey)
					: null) ??
				listState.tabStopKey;
			if (targetKey) {
				focusedStopKey = targetKey;
				focusStopSafe(targetKey, listState.modality);
			} else {
				focusedStopKey = null;
			}
			return;
		}

		if (!focusedStopKey) return;
		const key = focusedStopKey;

		const stillEnabled = stops.some((s) => s.key === key && !s.disabled);
		const stopContainer = listState.getStopContainerNode(key);
		const activeInStop = Boolean(stopContainer && active && stopContainer.contains(active));
		const activeIsLostOrSelf = isPageLevelFocus(doc, active) || activeInStop;

		// Never steal focus from another element (external input, button, menu, dialog, or iframe) (H2).
		if (!activeIsLostOrSelf) {
			focusedStopKey = null;
			return;
		}

		if (stillEnabled) {
			if (isPageLevelFocus(doc, active)) {
				focusStopSafe(key, listState.modality);
			}
			return;
		}

		const nextKey = listState.findNearestEnabledSurvivor(prevKeys, key) ?? listState.tabStopKey;
		if (nextKey) {
			focusedStopKey = nextKey;
			focusStopSafe(nextKey, listState.modality);
		} else {
			focusedStopKey = null;
		}
	});

	const rowMenuItems = (
		actions: readonly ResourceListAction[],
		item: T,
		index: number
	): MenuItem[] =>
		actions.map((action) => ({
			type: 'option' as const,
			key: action.id,
			value: action.id,
			children: action.label,
			prefix: action.icon,
			color: action.color,
			disabled: disabled || Boolean(item.disabled) || Boolean(action.disabled),
			onclick: (event: MouseEvent) => {
				listState.setModality(
					event instanceof MouseEvent && event.detail === 0 ? 'keyboard' : 'pointer'
				);
				const rk = rowStopKey(item.id);
				openMenuContext = {
					stopKey: rk,
					prevKeys: listState.navigableStops.map((s) => s.key)
				};
				focusedStopKey = rk;
				action.onSelect?.({ item, index });
			}
		}));

	// M6: section.actions passes enabled items only and includes `sectionId`.
	const sectionMenuItems = (
		actions: readonly ResourceListBulkAction<T>[],
		section: NormalizedSection<T>
	): MenuItem[] =>
		actions.map((action) => ({
			type: 'option' as const,
			key: action.id,
			value: action.id,
			children: action.label,
			prefix: action.icon,
			color: action.color,
			disabled: disabled || Boolean(action.disabled),
			onclick: (event: MouseEvent) => {
				listState.setModality(
					event instanceof MouseEvent && event.detail === 0 ? 'keyboard' : 'pointer'
				);
				const sk = sectionStopKey(section.id);
				openMenuContext = {
					stopKey: sk,
					prevKeys: listState.navigableStops.map((s) => s.key)
				};
				focusedStopKey = sk;
				const enabledItems = section.items.filter((i) => !i.disabled);
				action.onSelect?.({
					ids: enabledItems.map((i) => i.id),
					items: enabledItems,
					sectionId: section.id
				});
			}
		}));

	const makeItemPayload = (entry: VisibleRowEntry<T>): ResourceListItemPayload<T> => ({
		item: entry.item,
		index: entry.indexInSection,
		sectionId: entry.sectionId,
		selected: listState.isSelected(entry.item.id),
		highlighted: listState.tabStopKey === rowStopKey(entry.item.id),
		active: activeId != null && activeId === entry.item.id,
		disabled: entry.disabled
	});

	const makeSectionPayload = (section: NormalizedSection<T>): ResourceListSectionPayload<T> => ({
		section: section.raw ?? {
			id: section.id,
			label: section.label,
			description: section.description,
			count: section.count,
			collapsible: section.collapsible,
			defaultOpen: section.defaultOpen,
			items: section.items,
			actions: section.actions
		},
		collapsed: listState.isSectionCollapsed(section),
		count: section.items.length,
		selectedCount: listState.sectionSelectionState(section).selectedCount,
		toggleCollapse: () => listState.toggleSection(section.id)
	});

	const bulkBarPayload = $derived<ResourceListBulkBarPayload<T>>({
		ids: listState.existingSelectedIds,
		items: listState.selectedItems,
		count: listState.existingSelectedIds.length,
		clearSelection: () => listState.clearSelection(),
		selectAll: () => listState.selectAllVisible()
	});

	const statusText = (status: NonNullable<ResourceListItem['status']>): string =>
		status.label ?? status.srLabel ?? t.resourceListStatus(status.color ?? 'neutral');

	// Dynamic WebMCP exposure: `resourceList.webmcp.ts` is never statically imported (bundle-absent).
	useWebMCPExposure<ResourceListToolSource>(() => import('./resourceList.webmcp.js'), {
		get tool() {
			return tool;
		},
		get root() {
			return rootEl;
		},
		get label() {
			return resolvedLabel;
		},
		get selectionMode() {
			return selectionMode;
		},
		get disabled() {
			return disabled;
		},
		get loading() {
			return loading;
		},
		get activeId() {
			return activeId ?? null;
		},
		get selectedIds() {
			return listState.selectedIds;
		},
		get existingSelectedIds() {
			return listState.existingSelectedIds;
		},
		get hasCustomItemSnippet() {
			return Boolean(itemSnippet);
		},
		get hasCustomSectionHeaderSnippet() {
			return Boolean(sectionHeaderSnippet);
		},
		get hasLeadingSnippet() {
			return Boolean(leadingSnippet);
		},
		get hasTrailingSnippet() {
			return Boolean(trailingSnippet);
		},
		get showSectionCounts() {
			return showSectionCounts;
		},
		get sections() {
			// When totalItemCount === 0 the empty state renders instead of sections, so hide sections from agents too (M11).
			if (listState.totalItemCount === 0) return [];
			return listState.sections.map((section) => ({
				id: section.id,
				label: section.label,
				description: section.description,
				hasHeader: listState.hasSections,
				collapsible: section.collapsible,
				collapsed: listState.isSectionCollapsed(section),
				count: section.items.length,
				displayCount: section.count,
				items: section.items.map((item) => ({
					id: item.id,
					label: item.label,
					description: item.description,
					meta: item.meta,
					status: item.status ? statusText(item.status) : undefined,
					disabled: disabled || Boolean(item.disabled),
					selected: listState.isSelected(item.id),
					active: activeId != null && activeId === item.id,
					href: resolveSafeHref(item.href),
					actions: (item.actions ?? []).map((a) => ({
						id: a.id,
						label: a.label,
						disabled: disabled || Boolean(item.disabled) || Boolean(a.disabled)
					}))
				})),
				actions: (section.actions ?? []).map((a) => ({
					id: a.id,
					label: a.label,
					disabled: disabled || Boolean(a.disabled)
				}))
			}));
		},
		get visibleIds() {
			return listState.visibleRows.map((r) => r.item.id);
		},
		get bulkActions() {
			return (bulkActions ?? []).map((a) => ({
				id: a.id,
				label: a.label,
				disabled: disabled || Boolean(a.disabled)
			}));
		},
		get canActivate() {
			return (
				!disabled &&
				!loading &&
				(Boolean(onActivate) ||
					listState.visibleRows.some(
						(r) =>
							!r.disabled &&
							(Boolean(resolveSafeHref(r.item.href)) || Boolean(r.item.actions?.length))
					))
			);
		},
		getOptionNode: (id) => listState.getOptionNode(id),
		getSectionHeaderNode: (sectionId) => listState.getSectionHeaderNode(sectionId),
		replaceSelection: (ids) => listState.replaceSelection(ids),
		addSelection: (ids) => listState.addSelection(ids),
		removeSelection: (ids) => listState.removeSelection(ids),
		toggle: (id) => listState.toggleItem(id),
		selectAll: () => listState.selectAllVisible(),
		clearSelection: () => listState.clearSelection(),
		toggleSection: (sectionId) => listState.toggleSection(sectionId),
		activate: (id) => {
			if (disabled || loading) return false;
			const entry = listState.visibleRows.find((r) => r.item.id === id);
			if (!entry || entry.disabled) return false;
			return activateEntry(entry);
		},
		runRowAction: (id, actionId) => {
			if (disabled || loading) return false;
			const entry = listState.visibleRows.find((r) => r.item.id === id);
			if (!entry || entry.disabled) return false;
			const action = entry.item.actions?.find((a) => a.id === actionId);
			if (!action || action.disabled) return false;
			action.onSelect?.({ item: entry.item, index: entry.indexInSection });
			return true;
		},
		runSectionAction: (sectionId, actionId) => {
			if (disabled || loading || listState.totalItemCount === 0) return false;
			const section = listState.sections.find((s) => s.id === sectionId);
			if (!section) return false;
			const action = section.actions?.find((a) => a.id === actionId);
			if (!action || action.disabled) return false;
			const enabledItems = section.items.filter((i) => !i.disabled);
			action.onSelect?.({
				ids: enabledItems.map((i) => i.id),
				items: enabledItems,
				sectionId: section.id
			});
			return true;
		},
		runBulkAction: (actionId) => {
			if (
				disabled ||
				loading ||
				selectionMode !== 'multiple' ||
				listState.existingSelectedIds.length === 0
			) {
				return false;
			}
			const action = bulkActions?.find((a) => a.id === actionId);
			if (!action || action.disabled) return false;
			action.onSelect?.({
				ids: listState.existingSelectedIds,
				items: listState.selectedItems
			});
			return true;
		}
	});
</script>

{#snippet optionBody(entry: VisibleRowEntry<T>)}
	{@const payload = makeItemPayload(entry)}
	{@const isSelected = payload.selected}
	{#if selectionMode !== 'none'}
		<!-- Decorative checkbox indicator inside the cell (row owns `aria-selected`). -->
		<span
			data-slot="resource-list-checkbox"
			aria-hidden="true"
			class={classes.checkbox({
				checked: isSelected,
				disabled: !disabled && Boolean(entry.item.disabled)
			})}
		>
			<span
				class="duration-fast ease-emphasized inline-flex items-center justify-center transition-[opacity,transform] motion-reduce:transition-none {isSelected
					? 'scale-100 opacity-100'
					: 'scale-50 opacity-0'}"
			>
				{@render checkIcon({ size: '0.75rem' })}
			</span>
		</span>
	{/if}

	{#if itemSnippet}
		<div class="min-w-0 flex-1">
			{@render itemSnippet(payload)}
		</div>
	{:else}
		{#if leadingSnippet}
			<span data-slot="resource-list-media" class={classes.media()}>
				{@render leadingSnippet(payload)}
			</span>
		{:else if entry.item.avatar}
			<span data-slot="resource-list-media" class={classes.media()} aria-hidden="true">
				<Avatar
					size={avatarSize}
					src={entry.item.avatar.src}
					name={entry.item.avatar.name ?? entry.item.label}
					alt=""
				/>
			</span>
		{:else if entry.item.icon}
			<span data-slot="resource-list-media" class={classes.media()} aria-hidden="true">
				<Slot render={entry.item.icon} />
			</span>
		{/if}

		<div data-slot="resource-list-content" class={classes.content()}>
			<div class={classes.textGroup()}>
				<span data-slot="resource-list-title" class={classes.title({ size })}>
					{entry.item.label}
				</span>
				{#if entry.item.description}
					<span data-slot="resource-list-description" class={classes.description({ size })}>
						{entry.item.description}
					</span>
				{/if}
			</div>

			{#if entry.item.meta || entry.item.status}
				<div class={classes.metaGroup()}>
					{#if entry.item.meta}
						<span data-slot="resource-list-meta" class={classes.meta({ size })}>
							{entry.item.meta}
						</span>
					{/if}

					{#if entry.item.status}
						<span data-slot="resource-list-status" class={classes.status()}>
							<span
								data-slot="resource-list-status-dot"
								data-color={entry.item.status.color ?? 'neutral'}
								class={classes.statusDot()}
								aria-hidden="true"
							></span>
							{#if entry.item.status.label}
								<span class="min-w-0 truncate">{entry.item.status.label}</span>
							{:else}
								<span class="sr-only">{statusText(entry.item.status)}</span>
							{/if}
						</span>
					{/if}
				</div>
			{/if}
		</div>

		{#if trailingSnippet}
			<span data-slot="resource-list-trailing" class="inline-flex shrink-0 items-center">
				{@render trailingSnippet(payload)}
			</span>
		{/if}
	{/if}
{/snippet}

<div
	bind:this={rootEl}
	{@attach (node) => {
		ref = node;
		return () => {
			if (ref === node) ref = null;
		};
	}}
	{@attach live.host}
	data-slot="resource-list"
	data-color={resolvedColor}
	data-size={size}
	data-density={density}
	data-variant={variant}
	data-selection-mode={selectionMode}
	data-modality={listState.modality}
	data-loading={loading ? '' : undefined}
	data-disabled={disabled ? '' : undefined}
	class={classes.root({ variant, disabled, class: className })}
	{...attachments}
	onclick={composedClick}
	onkeydown={composedKeydown}
	onpointerdown={composedPointerDown}
	onfocusin={composedFocusIn}
	onfocusout={composedFocusOut}
>
	{#if showBulkBar}
		<div
			bind:this={bulkBarEl}
			role="group"
			aria-label={t.resourceListBulkActions}
			aria-disabled={disabled ? 'true' : undefined}
			data-slot="resource-list-bulk-bar"
			class={bulkBarSnippet ? undefined : classes.bulkBar({ density })}
			in:collapseSlide|local={{ mode: 'in', getTokens: getMotionTokens, y: 10 }}
			out:collapseSlide|local={{ mode: 'out', getTokens: getMotionTokens, y: 6 }}
			onpointerdown={handleBulkBarPointerDown}
			onpointerup={handleBulkBarPointerUp}
		>
			{#if bulkBarSnippet}
				{@render bulkBarSnippet(bulkBarPayload)}
			{:else}
				<div class="gap-sm flex min-w-0 items-center">
					<Button
						type="button"
						variant="ghost"
						size="small"
						squared
						tool={false}
						{disabled}
						label={t.resourceListClearSelection}
						onclick={() => {
							bulkBarHadFocus = true;
							listState.clearSelection();
						}}
					>
						{@render xIcon({ size: '0.875rem' })}
					</Button>
					<span data-slot="resource-list-bulk-count" class={classes.bulkCount()}>
						{t.resourceListSelectedCount(listState.existingSelectedIds.length)}
					</span>
				</div>
				{#if bulkActions?.length}
					<div data-slot="resource-list-bulk-actions" class={classes.bulkActions()}>
						{#each bulkActions as action (action.id)}
							<Button
								type="button"
								variant="ghost"
								size="small"
								tool={false}
								color={action.color}
								disabled={disabled || action.disabled}
								prefix={action.icon}
								onclick={() => {
									bulkBarHadFocus = true;
									action.onSelect?.({
										ids: listState.existingSelectedIds,
										items: listState.selectedItems
									});
								}}
							>
								{action.label}
							</Button>
						{/each}
					</div>
				{/if}
			{/if}
		</div>
	{/if}

	{#if loading}
		<div
			data-slot="resource-list-loading"
			role="status"
			aria-busy="true"
			aria-label={t.resourceListLoading}
			class={classes.list()}
			in:softFade|local={{ getTokens: getMotionTokens, y: 0 }}
		>
			{#each Array.from({ length: skeletonCount }, (_, i) => i) as idx (idx)}
				<div data-slot="resource-list-skeleton" class={classes.skeleton({ density })}>
					<Skeleton class="size-8 shrink-0 rounded-full" />
					<div class="gap-xs flex min-w-0 flex-1 flex-col">
						<Skeleton class="h-3.5 w-2/5 rounded-sm" />
						<Skeleton class="h-3 w-3/5 rounded-sm" />
					</div>
					<Skeleton class="h-3 w-12 shrink-0 rounded-sm" />
				</div>
			{/each}
		</div>
	{:else if listState.totalItemCount === 0}
		<div
			data-slot="resource-list-empty"
			class={classes.empty()}
			in:softFade|local={{ getTokens: getMotionTokens, y: 4 }}
		>
			{#if emptySnippet}
				{@render emptySnippet()}
			{:else}
				<Empty {size} title={t.resourceListEmpty} />
			{/if}
		</div>
	{:else}
		<div
			bind:this={listEl}
			role="grid"
			tabindex={-1}
			aria-label={resolvedLabel}
			aria-multiselectable={selectionMode === 'multiple' ? 'true' : undefined}
			aria-disabled={disabled ? 'true' : undefined}
			data-slot="resource-list-body"
			class={classes.list()}
			in:softFade|local={{ getTokens: getMotionTokens, y: 0 }}
		>
			{#each listState.sections as section (section.id)}
				{@const collapsed = listState.isSectionCollapsed(section)}
				{@const secDomToken = safeDomToken(section.id)}
				{@const sectionLabelId = `${baseId}-sec-${secDomToken}`}
				{@const sectionItemsId = `${baseId}-items-${secDomToken}`}
				{@const secSel = listState.sectionSelectionState(section)}
				{@const sectionEntries = listState.sectionRowEntries(section.id)}
				{@const secKey = sectionStopKey(section.id)}
				{@const isSecTabStop = listState.tabStopKey === secKey}
				{@const hasSecCheckbox = selectionMode === 'multiple' && secSel.itemEnabledCount > 0}
				{@const primaryControl =
					section.collapsible && !sectionHeaderSnippet
						? 'toggle'
						: hasSecCheckbox
							? 'checkbox'
							: section.actions?.length
								? 'actions'
								: 'lead'}
				<div
					role="rowgroup"
					aria-labelledby={listState.hasSections ? sectionLabelId : undefined}
					data-slot="resource-list-section"
					data-section={listState.hasSections ? section.id : undefined}
					data-collapsed={collapsed ? '' : undefined}
					class={classes.section()}
				>
					{#if listState.hasSections}
						<div
							{@attach registerSectionHeader}
							role="row"
							aria-disabled={disabled ? 'true' : undefined}
							data-slot="resource-list-section-header"
							data-highlighted={isSecTabStop ? '' : undefined}
							class={classes.sectionHeader({ density })}
						>
							<div
								role="rowheader"
								{@attach primaryControl === 'lead' ? registerSectionPrimary : undefined}
								tabindex={primaryControl === 'lead' ? (isSecTabStop ? 0 : -1) : undefined}
								class={classes.sectionLead()}
							>
								{#if hasSecCheckbox}
									<button
										{@attach primaryControl === 'checkbox' ? registerSectionPrimary : undefined}
										type="button"
										role="checkbox"
										tabindex={primaryControl === 'checkbox' ? (isSecTabStop ? 0 : -1) : -1}
										aria-checked={secSel.indeterminate
											? 'mixed'
											: secSel.checked
												? 'true'
												: 'false'}
										aria-label={t.resourceListSelectSection(section.label)}
										data-slot="resource-list-section-checkbox"
										data-indeterminate={secSel.indeterminate ? '' : undefined}
										{disabled}
										class={classes.checkbox({
											checked: secSel.checked || secSel.indeterminate,
											disabled: false
										})}
									>
										<span
											class="duration-fast ease-emphasized inline-flex items-center justify-center transition-[opacity,transform] motion-reduce:transition-none {secSel.indeterminate ||
											secSel.checked
												? 'scale-100 opacity-100'
												: 'scale-50 opacity-0'}"
										>
											{#if secSel.indeterminate}
												{@render minusIcon({ size: '0.75rem' })}
											{:else}
												{@render checkIcon({ size: '0.75rem' })}
											{/if}
										</span>
									</button>
								{/if}

								{#if sectionHeaderSnippet}
									<div id={sectionLabelId} class="min-w-0 flex-1">
										{@render sectionHeaderSnippet(makeSectionPayload(section))}
									</div>
								{:else if section.collapsible}
									<button
										{@attach primaryControl === 'toggle' ? registerSectionPrimary : undefined}
										type="button"
										tabindex={primaryControl === 'toggle' ? (isSecTabStop ? 0 : -1) : -1}
										aria-expanded={!collapsed}
										aria-controls={sectionItemsId}
										data-slot="resource-list-section-toggle"
										{disabled}
										class={classes.sectionToggle()}
									>
										<span class={classes.sectionChevron({ collapsed })} aria-hidden="true">
											{@render caretDownIcon({ size: '0.75rem' })}
										</span>
										<span id={sectionLabelId} class={classes.sectionTitle()}>
											{section.label}
										</span>
									</button>
									{#if section.description}
										<span class={classes.sectionDescription()}>{section.description}</span>
									{/if}
								{:else}
									<span id={sectionLabelId} class={classes.sectionTitle()}>
										{section.label}
									</span>
									{#if section.description}
										<span class={classes.sectionDescription()}>{section.description}</span>
									{/if}
								{/if}
							</div>

							<div role="gridcell" class={classes.sectionTrail()}>
								{#if showSectionCounts}
									<span data-slot="resource-list-section-count" class={classes.sectionCount()}>
										{section.count ?? section.items.length}
									</span>
								{/if}
								{#if section.actions?.length}
									<span
										data-slot="resource-list-section-actions"
										class="inline-flex shrink-0 items-center"
									>
										<PopupMenu
											position="bottom-end"
											tool={false}
											onOpenChange={(open) => {
												if (open) {
													openMenuContext = {
														stopKey: secKey,
														prevKeys: listState.navigableStops.map((s) => s.key)
													};
												}
											}}
											focusOnClose={resolveMenuFocusOnClose(secKey)}
											menu={{ items: sectionMenuItems(section.actions, section) }}
										>
											{#snippet trigger(popover)}
												<Button
													type="button"
													{@attach popover.trigger}
													{@attach primaryControl === 'actions'
														? registerSectionPrimary
														: undefined}
													variant="ghost"
													size="small"
													squared
													tool={false}
													tabindex={primaryControl === 'actions' ? (isSecTabStop ? 0 : -1) : -1}
													{disabled}
													label={t.resourceListRowActions(section.label)}
												>
													{@render dotsThreeIcon({ size: '1rem' })}
												</Button>
											{/snippet}
										</PopupMenu>
									</span>
								{/if}
							</div>
						</div>
					{/if}

					<ResourceListSectionPanel
						id={sectionItemsId}
						open={!collapsed}
						class={classes.sectionItems()}
					>
						{#each sectionEntries as entry (entry.item.id)}
							{@const isSelected = listState.isSelected(entry.item.id)}
							{@const rk = rowStopKey(entry.item.id)}
							{@const isTabStop = listState.tabStopKey === rk}
							{@const isActive = activeId != null && activeId === entry.item.id}
							{@const optionId = `${baseId}-opt-${safeDomToken(entry.item.id)}`}
							{@const safeUrl = resolveSafeHref(entry.item.href)}
							{@const interactiveRow =
								!entry.disabled &&
								(Boolean(onActivate) || Boolean(safeUrl) || selectionMode !== 'none')}
							<div
								{@attach registerRow}
								role="row"
								aria-selected={selectionMode !== 'none'
									? isSelected
										? 'true'
										: 'false'
									: undefined}
								aria-disabled={entry.disabled ? 'true' : undefined}
								aria-current={isActive ? 'true' : undefined}
								data-slot="resource-list-row"
								data-row-id={entry.item.id}
								data-selected={isSelected ? '' : undefined}
								data-highlighted={isTabStop ? '' : undefined}
								data-active={isActive ? '' : undefined}
								data-disabled={entry.disabled ? '' : undefined}
								class={classes.row({
									dividers,
									selected: isSelected,
									active: isActive,
									disabled: !disabled && Boolean(entry.item.disabled)
								})}
								in:collapseSlide|local={{ mode: 'in', getTokens: getMotionTokens, y: 0 }}
								out:collapseSlide|local={{ mode: 'out', getTokens: getMotionTokens, y: 0 }}
							>
								{#if safeUrl && !entry.disabled}
									<div role="gridcell" class="flex min-w-0 flex-1">
										<!-- eslint-disable svelte/no-navigation-without-resolve -- Package consumers supply URLs; library links cannot depend on SvelteKit routing. -->
										<a
											{@attach registerOption}
											id={optionId}
											href={safeUrl}
											target={entry.item.target}
											rel={entry.item.rel ??
												(entry.item.target === '_blank' ? 'noopener noreferrer' : undefined)}
											tabindex={isTabStop ? 0 : -1}
											data-slot="resource-list-option"
											data-row-id={entry.item.id}
											data-selected={isSelected ? '' : undefined}
											data-highlighted={isTabStop ? '' : undefined}
											data-active={isActive ? '' : undefined}
											data-disabled={entry.disabled ? '' : undefined}
											class={classes.option({ density, interactive: interactiveRow })}
											onmousedown={(event) => {
												if (event.shiftKey && selectionMode === 'multiple') {
													event.preventDefault();
												}
											}}
											onfocus={() => listState.setHighlightedKey(rk)}
										>
											{@render optionBody(entry)}
										</a>
										<!-- eslint-enable svelte/no-navigation-without-resolve -->
									</div>
								{:else}
									<div
										{@attach registerOption}
										id={optionId}
										role="gridcell"
										tabindex={isTabStop ? 0 : -1}
										data-slot="resource-list-option"
										data-row-id={entry.item.id}
										data-selected={isSelected ? '' : undefined}
										data-highlighted={isTabStop ? '' : undefined}
										data-active={isActive ? '' : undefined}
										data-disabled={entry.disabled ? '' : undefined}
										class={classes.option({ density, interactive: interactiveRow })}
										onmousedown={(event) => {
											if (event.shiftKey && selectionMode === 'multiple') {
												event.preventDefault();
											}
										}}
										onfocus={() => listState.setHighlightedKey(rk)}
									>
										{@render optionBody(entry)}
									</div>
								{/if}

								{#if entry.item.actions?.length}
									<div
										role="gridcell"
										data-slot="resource-list-actions"
										class={classes.actions({ density })}
									>
										<PopupMenu
											position="bottom-end"
											tool={false}
											onOpenChange={(open) => {
												if (open) {
													openMenuContext = {
														stopKey: rk,
														prevKeys: listState.navigableStops.map((s) => s.key)
													};
												}
											}}
											focusOnClose={resolveMenuFocusOnClose(rk)}
											menu={{
												items: rowMenuItems(entry.item.actions, entry.item, entry.indexInSection)
											}}
										>
											{#snippet trigger(popover)}
												<Button
													type="button"
													{@attach popover.trigger}
													variant="ghost"
													size="small"
													squared
													tool={false}
													tabindex={-1}
													disabled={entry.disabled}
													label={t.resourceListRowActions(entry.item.label)}
												>
													{@render dotsThreeIcon({ size: '1rem' })}
												</Button>
											{/snippet}
										</PopupMenu>
									</div>
								{/if}
							</div>
						{/each}
					</ResourceListSectionPanel>
				</div>
			{/each}
		</div>
	{/if}
</div>
