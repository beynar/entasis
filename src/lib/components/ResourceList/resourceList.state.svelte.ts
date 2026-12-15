/* eslint-disable svelte/prefer-svelte-reactivity -- local ephemeral Sets/Maps and non-reactive DOM node registries */
import { createBindableValue } from '$lib/utils/state.svelte.js';
import { createTypeahead, isTextEntry } from '$lib/utils/typeahead.js';
import type {
	ResourceListItem,
	ResourceListSection,
	ResourceListSelectionMode
} from './resourceList.props.js';

export const IMPLICIT_SECTION_ID = '__resource-list-default__';

/**
 * Injective, SSR-deterministic encoder turning arbitrary consumer IDs (including spaces,
 * slashes, quotes, or unicode) into safe HTML ID tokens without collisions.
 */
export const safeDomToken = (raw: string): string => {
	if (raw.length === 0) return '_empty_';
	let out = '';
	for (const ch of raw) {
		if (ch === '_') out += '__';
		else if (/^[A-Za-z0-9-]$/.test(ch)) out += ch;
		else out += `_${ch.codePointAt(0)!.toString(16)}_`;
	}
	return out;
};

export const sectionStopKey = (sectionId: string): string => `sec:${sectionId}`;
export const rowStopKey = (rowId: string): string => `row:${rowId}`;

export type NormalizedSection<T extends ResourceListItem> = {
	readonly id: string;
	readonly label: string;
	readonly description?: string;
	readonly count?: number | string;
	readonly collapsible: boolean;
	readonly defaultOpen: boolean;
	readonly items: readonly T[];
	readonly actions?: ResourceListSection<T>['actions'];
	readonly raw?: ResourceListSection<T>;
};

export type VisibleRowEntry<T extends ResourceListItem> = {
	readonly item: T;
	readonly section: NormalizedSection<T>;
	readonly sectionId: string | undefined;
	readonly indexInSection: number;
	readonly flatIndex: number;
	readonly disabled: boolean;
};

export type NavStop<T extends ResourceListItem> =
	| {
			readonly kind: 'section';
			readonly key: string;
			readonly sectionId: string;
			readonly section: NormalizedSection<T>;
			readonly label: string;
			readonly disabled: boolean;
	  }
	| {
			readonly kind: 'row';
			readonly key: string;
			readonly rowId: string;
			readonly entry: VisibleRowEntry<T>;
			readonly label: string;
			readonly disabled: boolean;
	  };

export type ResourceListStateOptions<T extends ResourceListItem> = {
	readonly getItems: () => readonly T[] | undefined;
	readonly getSections: () => readonly ResourceListSection<T>[] | undefined;
	readonly getSelectionMode: () => ResourceListSelectionMode;
	readonly getValue: () => string[] | undefined;
	readonly setValue: (next: string[]) => void;
	readonly getDefaultValue: () => readonly string[] | undefined;
	readonly onValueChange: () => ((next: string[]) => void) | undefined;
	readonly getActiveId: () => string | null | undefined;
	readonly getDisabled: () => boolean;
	readonly getLoading: () => boolean;
	readonly onAnnounce: (message: string) => void;
	readonly formatSelectionAnnouncement: (count: number) => string;
	readonly formatSectionToggleAnnouncement: (label: string, collapsed: boolean) => string;
};

export const normalizeSelection = (
	ids: readonly string[],
	mode: ResourceListSelectionMode
): string[] => {
	if (mode === 'none') return [];
	const seen = new Set<string>();
	const unique: string[] = [];
	for (const id of ids) {
		if (typeof id === 'string' && !seen.has(id)) {
			seen.add(id);
			unique.push(id);
		}
	}
	if (mode === 'single') return unique.length > 0 ? [unique[unique.length - 1]!] : [];
	return unique;
};

const arraysEqual = (a: readonly string[], b: readonly string[]): boolean =>
	a.length === b.length && a.every((v, i) => v === b[i]);

const NESTED_INTERACTIVE_SELECTOR =
	'button, a[href], input, select, textarea, label, summary, [role="button"], [role="link"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="radio"], [role="slider"], [role="combobox"], [role="tab"], [role="option"], [contenteditable]:not([contenteditable="false"])';

const BUILTIN_SECTION_CONTROL_SELECTOR =
	'[data-slot="resource-list-section-checkbox"], [data-slot="resource-list-section-toggle"], [data-slot="resource-list-section-actions"]';

export const isNestedInteractiveTarget = (
	target: EventTarget | null,
	boundary: Element | null
): boolean => {
	if (!(target instanceof Element) || !boundary) return false;
	const hit = target.closest(NESTED_INTERACTIVE_SELECTOR);
	return hit !== null && hit !== boundary && boundary.contains(hit);
};

export class ResourceListState<T extends ResourceListItem = ResourceListItem> {
	readonly #opts: ResourceListStateOptions<T>;
	readonly #valueState: { value: string[] };

	// Explicit user collapse overrides per section ID; unset sections fall back to `defaultOpen`.
	#collapsedOverrides = $state<Record<string, boolean>>(Object.create(null));
	// Identity-keyed roving highlight (`sec:<id>` or `row:<id>`, never an index — Law 7).
	#highlightedKey = $state<string | null>(null);
	// Distinct anchors so Shift+Click/Shift+Space use the last toggled row while Shift+Arrow uses the focused row.
	#toggleAnchorId: string | null = null;
	#toggleAnchorSelected = true;
	#toggleRangeBaseline: string[] | null = null;
	#arrowAnchorId: string | null = null;
	#arrowLastReachedId: string | null = null;
	#arrowRangeBaseline: string[] | null = null;
	#lastCommittedSelection: string[] | null = null;
	// Last interaction modality for keyboard-only focus styling.
	#modality = $state<'keyboard' | 'pointer'>('pointer');
	// Registered option DOM elements keyed by item ID.
	readonly #optionNodes = new Map<string, HTMLElement>();
	// Registered section header row elements keyed by section ID.
	readonly #sectionHeaderNodes = new Map<string, HTMLElement>();
	// Registered section primary focus targets keyed by section ID.
	readonly #sectionPrimaryNodes = new Map<string, HTMLElement>();
	// Registered row wrapper elements keyed by item ID (for ArrowRight -> row actions).
	readonly #rowNodes = new Map<string, HTMLElement>();

	readonly #typeahead;

	// Memoized derived structures (O(N) updates instead of O(N²) per-row recomputation).
	readonly #hasSections = $derived.by(() => this.#opts.getSections() !== undefined);

	readonly #sections = $derived.by((): readonly NormalizedSection<T>[] => {
		const givenSections = this.#opts.getSections();
		if (givenSections !== undefined) {
			return givenSections.map((section) => ({
				id: section.id,
				label: section.label,
				description: section.description,
				count: section.count,
				collapsible: Boolean(section.collapsible),
				defaultOpen: section.defaultOpen ?? true,
				items: section.items,
				actions: section.actions,
				raw: section
			}));
		}
		const items = this.#opts.getItems() ?? [];
		if (items.length === 0) return [];
		return [
			{
				id: IMPLICIT_SECTION_ID,
				label: '',
				collapsible: false,
				defaultOpen: true,
				items
			}
		];
	});

	readonly #allItems = $derived.by((): readonly T[] => {
		const out: T[] = [];
		for (const section of this.#sections) {
			for (const item of section.items) out.push(item);
		}
		return out;
	});

	readonly #totalItemCount = $derived.by((): number => {
		let count = 0;
		for (const section of this.#sections) count += section.items.length;
		return count;
	});

	readonly #visibleRows = $derived.by((): readonly VisibleRowEntry<T>[] => {
		if (this.#opts.getLoading()) return [];
		const listDisabled = this.#opts.getDisabled();
		const hasSections = this.#hasSections;
		const rows: VisibleRowEntry<T>[] = [];
		let flatIndex = 0;
		for (const section of this.#sections) {
			if (this.isSectionCollapsed(section)) continue;
			for (let i = 0; i < section.items.length; i++) {
				const item = section.items[i]!;
				rows.push({
					item,
					section,
					sectionId: hasSections ? section.id : undefined,
					indexInSection: i,
					flatIndex: flatIndex++,
					disabled: listDisabled || Boolean(item.disabled)
				});
			}
		}
		return rows;
	});

	readonly #allRowsBySection = $derived.by(
		(): ReadonlyMap<string, readonly VisibleRowEntry<T>[]> => {
			if (this.#opts.getLoading()) return new Map();
			const listDisabled = this.#opts.getDisabled();
			const hasSections = this.#hasSections;
			const map = new Map<string, VisibleRowEntry<T>[]>();
			let flatIndex = 0;
			for (const section of this.#sections) {
				const bucket: VisibleRowEntry<T>[] = [];
				for (let i = 0; i < section.items.length; i++) {
					const item = section.items[i]!;
					bucket.push({
						item,
						section,
						sectionId: hasSections ? section.id : undefined,
						indexInSection: i,
						flatIndex: flatIndex++,
						disabled: listDisabled || Boolean(item.disabled)
					});
				}
				map.set(section.id, bucket);
			}
			return map;
		}
	);

	readonly #visibleRowsBySection = $derived.by(
		(): ReadonlyMap<string, readonly VisibleRowEntry<T>[]> => {
			const map = new Map<string, VisibleRowEntry<T>[]>();
			for (const row of this.#visibleRows) {
				let bucket = map.get(row.section.id);
				if (!bucket) {
					bucket = [];
					map.set(row.section.id, bucket);
				}
				bucket.push(row);
			}
			return map;
		}
	);

	readonly #navigableStops = $derived.by((): readonly NavStop<T>[] => {
		if (this.#opts.getLoading()) return [];
		const listDisabled = this.#opts.getDisabled();
		const hasSections = this.#hasSections;
		const stops: NavStop<T>[] = [];
		for (const section of this.#sections) {
			if (hasSections) {
				stops.push({
					kind: 'section',
					key: sectionStopKey(section.id),
					sectionId: section.id,
					section,
					label: section.label,
					disabled: listDisabled
				});
			}
			const sectionRows = this.#visibleRowsBySection.get(section.id);
			if (sectionRows) {
				for (const entry of sectionRows) {
					stops.push({
						kind: 'row',
						key: rowStopKey(entry.item.id),
						rowId: entry.item.id,
						entry,
						label: entry.item.label,
						disabled: entry.disabled
					});
				}
			}
		}
		return stops;
	});

	readonly #selectedIds = $derived.by((): string[] => {
		const mode = this.#opts.getSelectionMode();
		if (mode === 'none') return [];
		return normalizeSelection(this.#valueState.value, mode);
	});

	readonly #selectedSet = $derived.by((): ReadonlySet<string> => new Set(this.#selectedIds));

	readonly #selectedItems = $derived.by((): T[] => {
		if (this.#selectedSet.size === 0) return [];
		return this.#allItems.filter((item) => this.#selectedSet.has(item.id));
	});

	readonly #existingSelectedIds = $derived.by((): string[] =>
		this.#selectedItems.map((item) => item.id)
	);

	readonly #tabStopKey = $derived.by((): string | null => {
		if (this.#opts.getDisabled() || this.#opts.getLoading()) return null;
		const stops = this.#navigableStops;
		if (stops.length === 0) return null;

		const isEnabledStop = (key: string | null | undefined) =>
			key != null && stops.some((s) => s.key === key && !s.disabled);

		if (isEnabledStop(this.#highlightedKey)) return this.#highlightedKey;
		const active = this.#opts.getActiveId();
		if (active != null && isEnabledStop(rowStopKey(active))) return rowStopKey(active);
		for (const id of this.#existingSelectedIds) {
			const rk = rowStopKey(id);
			if (isEnabledStop(rk)) return rk;
		}
		const firstRow = stops.find((s) => s.kind === 'row' && !s.disabled);
		if (firstRow) return firstRow.key;
		return stops.find((s) => !s.disabled)?.key ?? null;
	});

	constructor(opts: ResourceListStateOptions<T>) {
		this.#opts = opts;
		this.#valueState = createBindableValue<string[]>(
			() => opts.getValue(),
			(next) => opts.setValue(next),
			() => normalizeSelection(opts.getDefaultValue() ?? [], opts.getSelectionMode())
		);
		this.#typeahead = createTypeahead<NavStop<T>>({
			getItems: () => [...this.#navigableStops],
			getText: (stop) => stop.label,
			getCurrentIndex: () => {
				const key = this.#tabStopKey;
				if (!key) return -1;
				return this.#navigableStops.findIndex((s) => s.key === key);
			},
			isItemDisabled: (stop) => stop.disabled,
			onMatch: (_index, stop) => {
				this.resetArrowRangeAnchor();
				this.focusStop(stop.key, 'keyboard');
			}
		});
	}

	get hasSections(): boolean {
		return this.#hasSections;
	}

	get sections(): readonly NormalizedSection<T>[] {
		return this.#sections;
	}

	get allItems(): readonly T[] {
		return this.#allItems;
	}

	get totalItemCount(): number {
		return this.#totalItemCount;
	}

	get visibleRows(): readonly VisibleRowEntry<T>[] {
		return this.#visibleRows;
	}

	visibleRowsForSection(sectionId: string): readonly VisibleRowEntry<T>[] {
		return this.#visibleRowsBySection.get(sectionId) ?? [];
	}

	/** All row entries belonging to a section (used while a collapsible panel animates shut). */
	sectionRowEntries(sectionId: string): readonly VisibleRowEntry<T>[] {
		return this.#allRowsBySection.get(sectionId) ?? [];
	}

	get navigableStops(): readonly NavStop<T>[] {
		return this.#navigableStops;
	}

	isSectionCollapsed(section: NormalizedSection<T>): boolean {
		if (!section.collapsible) return false;
		if (Object.hasOwn(this.#collapsedOverrides, section.id)) {
			return Boolean(this.#collapsedOverrides[section.id]);
		}
		return !section.defaultOpen;
	}

	toggleSection(sectionId: string): boolean {
		const section = this.#sections.find((s) => s.id === sectionId);
		if (!section || !section.collapsible || this.#opts.getDisabled() || this.#opts.getLoading()) {
			return false;
		}
		const nextCollapsed = !this.isSectionCollapsed(section);
		const next = Object.assign(Object.create(null), this.#collapsedOverrides, {
			[sectionId]: nextCollapsed
		});
		this.#collapsedOverrides = next;
		this.#opts.onAnnounce(this.#opts.formatSectionToggleAnnouncement(section.label, nextCollapsed));
		return true;
	}

	get selectedIds(): string[] {
		return this.#selectedIds;
	}

	get selectedSet(): ReadonlySet<string> {
		return this.#selectedSet;
	}

	/** Selected IDs that exist in the current items/sections (1-to-1 with `selectedItems`). */
	get existingSelectedIds(): string[] {
		return this.#existingSelectedIds;
	}

	get selectedItems(): T[] {
		return this.#selectedItems;
	}

	isSelected(id: string): boolean {
		return this.#selectedSet.has(id);
	}

	get modality(): 'keyboard' | 'pointer' {
		return this.#modality;
	}

	setModality(next: 'keyboard' | 'pointer'): void {
		if (this.#modality !== next) this.#modality = next;
	}

	get highlightedKey(): string | null {
		return this.#highlightedKey;
	}

	/** Single roving tab stop key (`sec:<id>` or `row:<id>`) across the grid (Law 7). */
	get tabStopKey(): string | null {
		return this.#tabStopKey;
	}

	setHighlightedKey(key: string | null, modality?: 'keyboard' | 'pointer'): void {
		this.#highlightedKey = key;
		if (modality) this.#modality = modality;
	}

	registerOption(id: string, node: HTMLElement | null): void {
		if (node) this.#optionNodes.set(id, node);
		else this.#optionNodes.delete(id);
	}

	registerRow(id: string, node: HTMLElement | null): void {
		if (node) this.#rowNodes.set(id, node);
		else this.#rowNodes.delete(id);
	}

	registerSectionHeader(sectionId: string, node: HTMLElement | null): void {
		if (node) this.#sectionHeaderNodes.set(sectionId, node);
		else this.#sectionHeaderNodes.delete(sectionId);
	}

	registerSectionPrimary(sectionId: string, node: HTMLElement | null): void {
		if (node) this.#sectionPrimaryNodes.set(sectionId, node);
		else this.#sectionPrimaryNodes.delete(sectionId);
	}

	getOptionNode(id: string): HTMLElement | undefined {
		return this.#optionNodes.get(id);
	}

	getRowNode(id: string): HTMLElement | undefined {
		return this.#rowNodes.get(id);
	}

	getSectionHeaderNode(sectionId: string): HTMLElement | undefined {
		return this.#sectionHeaderNodes.get(sectionId);
	}

	getStopNode(key: string): HTMLElement | undefined {
		if (key.startsWith('row:')) return this.#optionNodes.get(key.slice(4));
		if (key.startsWith('sec:')) {
			const sectionId = key.slice(4);
			return this.#sectionPrimaryNodes.get(sectionId) ?? this.#sectionHeaderNodes.get(sectionId);
		}
		return undefined;
	}

	getStopContainerNode(key: string): HTMLElement | undefined {
		if (key.startsWith('row:')) return this.#rowNodes.get(key.slice(4));
		if (key.startsWith('sec:')) return this.#sectionHeaderNodes.get(key.slice(4));
		return undefined;
	}

	focusStop(key: string, modality: 'keyboard' | 'pointer' = 'keyboard'): boolean {
		const stop = this.#navigableStops.find((s) => s.key === key);
		if (!stop || stop.disabled) return false;
		this.#highlightedKey = key;
		this.#modality = modality;
		const node = this.getStopNode(key);
		if (node) {
			node.focus();
			node.scrollIntoView?.({ block: 'nearest' });
		}
		return true;
	}

	focusRow(id: string, modality: 'keyboard' | 'pointer' = 'keyboard'): boolean {
		return this.focusStop(rowStopKey(id), modality);
	}

	resetArrowRangeAnchor(): void {
		this.#arrowAnchorId = null;
		this.#arrowLastReachedId = null;
		this.#arrowRangeBaseline = null;
	}

	#commitSelection(nextRaw: readonly string[], announce = true): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode === 'none' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		const next = normalizeSelection(nextRaw, mode);
		const prev = this.#selectedIds;
		if (arraysEqual(prev, next)) return false;
		this.#lastCommittedSelection = next;
		this.#valueState.value = next;
		this.#opts.onValueChange()?.(next);
		if (announce) {
			this.#opts.onAnnounce(
				this.#opts.formatSelectionAnnouncement(this.#existingSelectedIds.length)
			);
		}
		return true;
	}

	/** Replaces selection with the given enabled IDs. */
	replaceSelection(ids: readonly string[], announce = true): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode === 'none' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		this.#toggleRangeBaseline = null;
		this.#arrowRangeBaseline = null;
		const enabledById = new Map<string, boolean>();
		for (const item of this.#allItems) {
			enabledById.set(item.id, !item.disabled);
		}
		const allowed = ids.filter((id) => enabledById.get(id) === true);
		return this.#commitSelection(allowed, announce);
	}

	/** Adds IDs to the current selection without dropping existing (e.g. disabled/offpage) IDs. */
	addSelection(ids: readonly string[], announce = true): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode === 'none' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		this.#toggleRangeBaseline = null;
		this.#arrowRangeBaseline = null;
		if (mode === 'single') {
			const last = ids[ids.length - 1];
			return last ? this.#commitSelection([last], announce) : false;
		}
		return this.#commitSelection([...this.#selectedIds, ...ids], announce);
	}

	/** Removes IDs from the current selection while preserving all other selected IDs. */
	removeSelection(ids: readonly string[], announce = true): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode === 'none' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		this.#toggleRangeBaseline = null;
		this.#arrowRangeBaseline = null;
		const drop = new Set(ids);
		return this.#commitSelection(
			this.#selectedIds.filter((id) => !drop.has(id)),
			announce
		);
	}

	toggleItem(id: string, options: { range?: boolean } = {}): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode === 'none' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		const entry = this.#visibleRows.find((r) => r.item.id === id);
		if (!entry || entry.disabled) return false;

		if (mode === 'multiple' && options.range && this.#toggleAnchorId) {
			return this.selectRange(id, 'toggle');
		}

		const current = this.#selectedIds;
		const exists = current.includes(id);
		this.#toggleRangeBaseline = null;
		this.resetArrowRangeAnchor();

		if (mode === 'single') {
			const next = exists ? [] : [id];
			this.#toggleAnchorId = id;
			this.#toggleAnchorSelected = !exists;
			return this.#commitSelection(next);
		}

		const next = exists ? current.filter((x) => x !== id) : [...current, id];
		this.#toggleAnchorId = id;
		this.#toggleAnchorSelected = !exists;
		return this.#commitSelection(next);
	}

	selectRange(toId: string, kind: 'toggle' | 'arrow' = 'toggle'): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode !== 'multiple' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		const rows = this.#visibleRows;
		const toIdx = rows.findIndex((r) => r.item.id === toId && !r.disabled);
		if (toIdx < 0) return false;

		// If parent changed controlled `value` externally, discard stale range baselines (H5 / M6).
		if (
			this.#lastCommittedSelection !== null &&
			!arraysEqual(this.#selectedIds, this.#lastCommittedSelection)
		) {
			this.#toggleRangeBaseline = null;
			this.#arrowRangeBaseline = null;
			this.#lastCommittedSelection = null;
		}

		if (kind === 'toggle') {
			// M1: a toggle range invalidates any in-flight Shift+Arrow anchor.
			this.resetArrowRangeAnchor();
		} else {
			// M2: an arrow range invalidates any cached toggle-range baseline so later Shift+Click keeps arrow-picked rows.
			this.#toggleRangeBaseline = null;
		}

		const anchorId = kind === 'arrow' ? this.#arrowAnchorId : this.#toggleAnchorId;
		const anchorSelected = kind === 'arrow' ? true : this.#toggleAnchorSelected;
		const anchorIdx = anchorId ? rows.findIndex((r) => r.item.id === anchorId && !r.disabled) : -1;
		if (anchorIdx < 0) {
			if (kind === 'arrow') {
				this.#arrowAnchorId = toId;
				this.#arrowLastReachedId = toId;
				this.#arrowRangeBaseline = null;
			} else {
				this.#toggleAnchorId = toId;
				this.#toggleAnchorSelected = true;
				this.#toggleRangeBaseline = null;
			}
			const current = this.#selectedIds;
			return this.#commitSelection(current.includes(toId) ? current : [...current, toId]);
		}

		let base = kind === 'arrow' ? this.#arrowRangeBaseline : this.#toggleRangeBaseline;
		if (base === null) {
			base = [...this.#selectedIds];
			if (kind === 'arrow') this.#arrowRangeBaseline = base;
			else this.#toggleRangeBaseline = base;
			// Record baseline snapshot even if the range commit is a no-op so an external clear invalidates it (M6).
			this.#lastCommittedSelection = [...this.#selectedIds];
		}

		if (kind === 'arrow') {
			this.#arrowLastReachedId = toId;
		}

		const lo = Math.min(anchorIdx, toIdx);
		const hi = Math.max(anchorIdx, toIdx);
		const rangeIds: string[] = [];
		for (let i = lo; i <= hi; i++) {
			const row = rows[i]!;
			if (!row.disabled) rangeIds.push(row.item.id);
		}

		if (anchorSelected) {
			return this.#commitSelection([...base, ...rangeIds]);
		}
		const remove = new Set(rangeIds);
		return this.#commitSelection(base.filter((id) => !remove.has(id)));
	}

	selectAllVisible(): boolean {
		const mode = this.#opts.getSelectionMode();
		if (mode !== 'multiple' || this.#opts.getDisabled() || this.#opts.getLoading()) return false;
		this.#toggleRangeBaseline = null;
		this.#arrowRangeBaseline = null;
		const visibleEnabledIds = this.#visibleRows.filter((r) => !r.disabled).map((r) => r.item.id);
		if (visibleEnabledIds.length === 0) return false;
		return this.#commitSelection([...this.#selectedIds, ...visibleEnabledIds]);
	}

	clearSelection(): boolean {
		if (
			this.#opts.getSelectionMode() === 'none' ||
			this.#opts.getDisabled() ||
			this.#opts.getLoading()
		) {
			return false;
		}
		this.#toggleAnchorId = null;
		this.#toggleAnchorSelected = true;
		this.#toggleRangeBaseline = null;
		this.resetArrowRangeAnchor();
		return this.#commitSelection([]);
	}

	sectionSelectionState(section: NormalizedSection<T>): {
		checked: boolean;
		indeterminate: boolean;
		/** Number of items not individually disabled (independent of root `disabled` so layout doesn't shift). */
		itemEnabledCount: number;
		enabledCount: number;
		selectedCount: number;
	} {
		const listDisabled = this.#opts.getDisabled();
		const selected = this.#selectedSet;
		let itemEnabledCount = 0;
		let itemEnabledSelectedCount = 0;
		let selectedCount = 0;
		for (const item of section.items) {
			const isSel = selected.has(item.id);
			if (isSel) selectedCount++;
			if (!item.disabled) {
				itemEnabledCount++;
				if (isSel) itemEnabledSelectedCount++;
			}
		}
		const enabledCount = listDisabled ? 0 : itemEnabledCount;
		const checked = itemEnabledCount > 0 && itemEnabledSelectedCount === itemEnabledCount;
		const indeterminate =
			itemEnabledSelectedCount > 0 && itemEnabledSelectedCount < itemEnabledCount;
		return { checked, indeterminate, itemEnabledCount, enabledCount, selectedCount };
	}

	toggleSectionSelection(sectionId: string): boolean {
		if (
			this.#opts.getSelectionMode() !== 'multiple' ||
			this.#opts.getDisabled() ||
			this.#opts.getLoading()
		) {
			return false;
		}
		const section = this.#sections.find((s) => s.id === sectionId);
		if (!section) return false;
		const enabledIds = section.items.filter((item) => !item.disabled).map((item) => item.id);
		if (enabledIds.length === 0) return false;
		const state = this.sectionSelectionState(section);
		const current = this.#selectedIds;
		this.#toggleRangeBaseline = null;
		this.#arrowRangeBaseline = null;
		if (state.checked) {
			const toRemove = new Set(enabledIds);
			return this.#commitSelection(current.filter((id) => !toRemove.has(id)));
		}
		return this.#commitSelection([...current, ...enabledIds]);
	}

	findNextEnabledStop(fromKey: string | null, delta: 1 | -1): NavStop<T> | null {
		const stops = this.#navigableStops;
		if (stops.length === 0) return null;
		const startIdx = fromKey ? stops.findIndex((s) => s.key === fromKey) : -1;
		let idx = startIdx < 0 ? (delta === 1 ? 0 : stops.length - 1) : startIdx + delta;
		while (idx >= 0 && idx < stops.length) {
			if (!stops[idx]!.disabled) return stops[idx]!;
			idx += delta;
		}
		return null;
	}

	findNextEnabledRow(fromId: string | null, delta: 1 | -1): VisibleRowEntry<T> | null {
		const rows = this.#visibleRows;
		if (rows.length === 0) return null;
		const startIdx = fromId ? rows.findIndex((r) => r.item.id === fromId) : -1;
		let idx = startIdx < 0 ? (delta === 1 ? 0 : rows.length - 1) : startIdx + delta;
		while (idx >= 0 && idx < rows.length) {
			if (!rows[idx]!.disabled) return rows[idx]!;
			idx += delta;
		}
		return null;
	}

	findEdgeEnabledStop(edge: 'first' | 'last'): NavStop<T> | null {
		const stops = this.#navigableStops;
		if (edge === 'first') return stops.find((s) => !s.disabled) ?? null;
		for (let i = stops.length - 1; i >= 0; i--) {
			if (!stops[i]!.disabled) return stops[i]!;
		}
		return null;
	}

	findEdgeEnabledRow(edge: 'first' | 'last'): VisibleRowEntry<T> | null {
		const rows = this.#visibleRows;
		if (edge === 'first') return rows.find((r) => !r.disabled) ?? null;
		for (let i = rows.length - 1; i >= 0; i--) {
			if (!rows[i]!.disabled) return rows[i]!;
		}
		return null;
	}

	findNearestEnabledSurvivor(prevKeys: readonly string[], lostKey: string): string | null {
		const stops = this.#navigableStops;
		const enabledKeys = new Set<string>();
		for (const s of stops) {
			if (!s.disabled) enabledKeys.add(s.key);
		}
		if (enabledKeys.size === 0) return null;
		const oldIdx = prevKeys.indexOf(lostKey);
		if (oldIdx >= 0) {
			for (let i = oldIdx + 1; i < prevKeys.length; i++) {
				if (enabledKeys.has(prevKeys[i]!)) return prevKeys[i]!;
			}
			for (let i = oldIdx - 1; i >= 0; i--) {
				if (enabledKeys.has(prevKeys[i]!)) return prevKeys[i]!;
			}
		}
		return this.#tabStopKey;
	}

	#getRowActions(id: string): HTMLElement[] {
		const row = this.#rowNodes.get(id);
		if (!row) return [];
		return [
			...row.querySelectorAll<HTMLElement>(
				'[data-slot="resource-list-actions"] button:not(:disabled), [data-slot="resource-list-actions"] a[href], [data-slot="resource-list-actions"] [role="button"]:not([aria-disabled="true"])'
			)
		];
	}

	#getSectionControls(sectionId: string): HTMLElement[] {
		const header = this.#sectionHeaderNodes.get(sectionId);
		if (!header) return [];
		return [
			...header.querySelectorAll<HTMLElement>(
				'[data-slot="resource-list-section-checkbox"]:not(:disabled), [data-slot="resource-list-section-toggle"]:not(:disabled), [data-slot="resource-list-section-actions"] button:not(:disabled)'
			)
		];
	}

	#ensureValidArrowAnchor(currentRowId: string): void {
		// M1: re-anchor whenever Shift+Arrow begins from a row other than the last row reached by Shift+Arrow.
		const anchorValid =
			this.#arrowAnchorId !== null &&
			this.#arrowLastReachedId === currentRowId &&
			this.#visibleRows.some((r) => r.item.id === this.#arrowAnchorId && !r.disabled);
		if (!anchorValid) {
			this.#arrowAnchorId = currentRowId;
			this.#arrowLastReachedId = currentRowId;
			this.#arrowRangeBaseline = null;
		}
	}

	handleListKeydown(
		event: KeyboardEvent,
		options: {
			gridEl: HTMLElement | null;
			isRtl: () => boolean;
			onActivateRow: (entry: VisibleRowEntry<T>) => void;
		}
	): void {
		if (event.defaultPrevented || this.#opts.getDisabled() || this.#opts.getLoading()) return;
		// Never hijack typing inside an input/textarea/contenteditable or an open popup menu/dialog.
		if (isTextEntry(event.target)) return;
		const target = event.target instanceof HTMLElement ? event.target : null;
		if (!target) return;
		// Only handle keys originating inside the active grid (ignores empty snippet & bulk bar — M8).
		if (!options.gridEl || !options.gridEl.contains(target)) return;
		if (target.closest('[role="menu"], [role="dialog"], [data-slot="resource-list-bulk-bar"]')) {
			return;
		}

		const key = event.key;
		const rtl = options.isRtl();
		const toTrailing = rtl ? 'ArrowLeft' : 'ArrowRight';
		const toLeading = rtl ? 'ArrowRight' : 'ArrowLeft';

		const optionEl = target.closest<HTMLElement>('[data-slot="resource-list-option"]');
		// H1 / M9: never hijack Enter, Space, arrows, or typeahead from nested interactive controls inside a custom option snippet.
		if (optionEl && isNestedInteractiveTarget(target, optionEl)) return;

		const actionsEl = target.closest<HTMLElement>('[data-slot="resource-list-actions"]');
		const sectionHeaderEl = target.closest<HTMLElement>(
			'[data-slot="resource-list-section-header"]'
		);
		// M8: never hijack keys from consumer interactive controls inside a custom `sectionHeader` snippet.
		if (
			sectionHeaderEl &&
			isNestedInteractiveTarget(target, sectionHeaderEl) &&
			!target.closest(BUILTIN_SECTION_CONTROL_SELECTOR)
		) {
			return;
		}

		const currentRowId =
			optionEl?.dataset.rowId ??
			actionsEl?.closest<HTMLElement>('[data-slot="resource-list-row"]')?.dataset.rowId ??
			null;
		const currentSectionId =
			sectionHeaderEl?.closest<HTMLElement>('[data-section]')?.dataset.section ?? null;
		const currentStopKey = currentRowId
			? rowStopKey(currentRowId)
			: currentSectionId
				? sectionStopKey(currentSectionId)
				: this.#tabStopKey;

		// Cmd/Ctrl + A: select all visible enabled items in multiple mode.
		if (
			(event.metaKey || event.ctrlKey) &&
			!event.altKey &&
			!event.shiftKey &&
			key.toLowerCase() === 'a' &&
			this.#opts.getSelectionMode() === 'multiple'
		) {
			event.preventDefault();
			this.selectAllVisible();
			return;
		}

		// L3: never intercept browser navigation shortcuts (Alt/Cmd/Ctrl + Arrow/Home/End).
		const hasNonShiftMod = event.altKey || event.metaKey || event.ctrlKey;

		// Navigation within row action buttons (ArrowRight / ArrowLeft / Escape / ArrowUp / ArrowDown).
		if (actionsEl && currentRowId) {
			const controls = this.#getRowActions(currentRowId);
			const idx = controls.indexOf(target);
			if (!hasNonShiftMod && key === toTrailing) {
				if (idx >= 0 && idx < controls.length - 1) {
					event.preventDefault();
					this.#modality = 'keyboard';
					controls[idx + 1]!.focus();
				}
				return;
			}
			if ((!hasNonShiftMod && key === toLeading) || key === 'Escape') {
				event.preventDefault();
				if (key === toLeading && idx > 0) {
					this.#modality = 'keyboard';
					controls[idx - 1]!.focus();
				} else {
					this.focusRow(currentRowId, 'keyboard');
				}
				return;
			}
			if (!hasNonShiftMod && (key === 'ArrowDown' || key === 'ArrowUp')) {
				event.preventDefault();
				this.resetArrowRangeAnchor();
				const next = this.findNextEnabledStop(
					rowStopKey(currentRowId),
					key === 'ArrowDown' ? 1 : -1
				);
				if (next) this.focusStop(next.key, 'keyboard');
				return;
			}
			return;
		}

		// Navigation within section header controls (checkbox / collapse toggle / section menu).
		if (sectionHeaderEl && currentSectionId) {
			const controls = this.#getSectionControls(currentSectionId);
			const idx = controls.indexOf(target);
			if (!hasNonShiftMod && key === toTrailing) {
				if (idx >= 0 && idx < controls.length - 1) {
					event.preventDefault();
					this.#modality = 'keyboard';
					controls[idx + 1]!.focus();
				} else if (idx < 0 && controls.length > 0) {
					event.preventDefault();
					this.#modality = 'keyboard';
					controls[0]!.focus();
				}
				return;
			}
			if (!hasNonShiftMod && key === toLeading) {
				if (idx > 0) {
					event.preventDefault();
					this.#modality = 'keyboard';
					controls[idx - 1]!.focus();
				}
				return;
			}
			if (!hasNonShiftMod && (key === 'ArrowDown' || key === 'ArrowUp')) {
				event.preventDefault();
				this.resetArrowRangeAnchor();
				const next = this.findNextEnabledStop(
					sectionStopKey(currentSectionId),
					key === 'ArrowDown' ? 1 : -1
				);
				if (next) this.focusStop(next.key, 'keyboard');
				return;
			}
			if (!hasNonShiftMod && (key === 'Home' || key === 'End')) {
				event.preventDefault();
				this.resetArrowRangeAnchor();
				const edge = this.findEdgeEnabledStop(key === 'Home' ? 'first' : 'last');
				if (edge) this.focusStop(edge.key, 'keyboard');
				return;
			}
			if (key === 'Escape') {
				this.resetArrowRangeAnchor();
				const firstInSection = this.visibleRowsForSection(currentSectionId).find(
					(r) => !r.disabled
				);
				const nextKey = firstInSection ? rowStopKey(firstInSection.item.id) : this.#tabStopKey;
				const nextNode = nextKey ? this.getStopNode(nextKey) : undefined;
				// L16: only preventDefault when Escape actually moves focus to another element so enclosing dialogs still close.
				if (nextKey && nextNode && nextNode !== target) {
					event.preventDefault();
					this.focusStop(nextKey, 'keyboard');
				}
				return;
			}
			// L12: while a typeahead query is active, Space continues the query instead of toggling/clicking the header button.
			if (key === ' ' && this.#typeahead.isTyping) {
				if (this.#typeahead.handleKey(event)) event.preventDefault();
				return;
			}
			// Allow native Space/Enter on header buttons/checkboxes; allow printable typeahead.
			if (key !== ' ' && key !== 'Enter' && this.#typeahead.handleKey(event)) {
				event.preventDefault();
			}
			return;
		}

		// From here, focus is on an item option (or the grid container).
		if (!hasNonShiftMod && (key === 'ArrowDown' || key === 'ArrowUp')) {
			event.preventDefault();
			const delta = key === 'ArrowDown' ? 1 : -1;
			if (event.shiftKey && this.#opts.getSelectionMode() === 'multiple' && currentRowId) {
				const nextRow = this.findNextEnabledRow(currentRowId, delta);
				if (!nextRow) return;
				this.#ensureValidArrowAnchor(currentRowId);
				this.focusRow(nextRow.item.id, 'keyboard');
				this.selectRange(nextRow.item.id, 'arrow');
				return;
			}
			this.resetArrowRangeAnchor();
			const next = this.findNextEnabledStop(currentStopKey, delta);
			if (next) this.focusStop(next.key, 'keyboard');
			return;
		}

		if (!hasNonShiftMod && (key === 'Home' || key === 'End')) {
			event.preventDefault();
			if (event.shiftKey && this.#opts.getSelectionMode() === 'multiple' && currentRowId) {
				const targetRow = this.findEdgeEnabledRow(key === 'Home' ? 'first' : 'last');
				if (!targetRow) return;
				this.#ensureValidArrowAnchor(currentRowId);
				this.focusRow(targetRow.item.id, 'keyboard');
				this.selectRange(targetRow.item.id, 'arrow');
				return;
			}
			this.resetArrowRangeAnchor();
			const edge = this.findEdgeEnabledStop(key === 'Home' ? 'first' : 'last');
			if (edge) this.focusStop(edge.key, 'keyboard');
			return;
		}

		if (!hasNonShiftMod && key === toTrailing && currentRowId) {
			const controls = this.#getRowActions(currentRowId);
			if (controls.length > 0) {
				event.preventDefault();
				this.#modality = 'keyboard';
				controls[0]!.focus();
			}
			return;
		}

		if (!hasNonShiftMod && key === toLeading && currentRowId) {
			const entry = this.#visibleRows.find((r) => r.item.id === currentRowId);
			if (entry && this.#hasSections) {
				const controls = this.#getSectionControls(entry.section.id);
				if (controls.length > 0) {
					event.preventDefault();
					this.#modality = 'keyboard';
					controls[0]!.focus();
				}
			}
			return;
		}

		if (!hasNonShiftMod && key === ' ' && currentRowId && !this.#typeahead.isTyping) {
			if (this.#opts.getSelectionMode() !== 'none') {
				event.preventDefault();
				this.#modality = 'keyboard';
				this.toggleItem(currentRowId, { range: event.shiftKey });
			}
			return;
		}

		if (key === 'Enter' && currentRowId) {
			const entry = this.#visibleRows.find((r) => r.item.id === currentRowId);
			if (entry && !entry.disabled) {
				const node = this.#optionNodes.get(currentRowId);
				// L3: preserve Cmd/Ctrl/Shift/Alt + Enter native link behavior (open in new tab/window).
				if (
					node instanceof HTMLAnchorElement &&
					(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
				) {
					return;
				}
				event.preventDefault();
				this.#modality = 'keyboard';
				options.onActivateRow(entry);
			}
			return;
		}

		// Printable characters: typeahead search across visible enabled stops.
		if (this.#typeahead.handleKey(event)) {
			event.preventDefault();
		}
	}

	destroy(): void {
		this.#typeahead.reset();
		this.#optionNodes.clear();
		this.#rowNodes.clear();
		this.#sectionHeaderNodes.clear();
		this.#sectionPrimaryNodes.clear();
	}
}
