import { isCompositionKey } from '$lib/utils/keyboard.js';
import { POPUP_CONTROL, writePopupAria } from '$lib/utils/trigger.js';
import type { TextRange } from '$lib/utils/listFilter.js';
import { createItemMatcher } from '$lib/utils/match.js';
import { createItemRanker } from '$lib/utils/matchRank.js';
import { createBindableStateClass } from '$lib/utils/state.svelte.js';
import { useListNavigation } from '$lib/utils/useListNavigation.svelte.js';
import { tick, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { CommandGroup, CommandItem, CommandProps } from './command.props.js';
import { elementById } from '$lib/utils/id.js';
import {
	requestOpenChange,
	resolveOpenChangeDetails,
	type OpenChangeDetails,
	type OpenChangeInit
} from '$lib/utils/openChange.js';

type CommandOptions<Value extends string = string> = Pick<
	CommandProps<Value>,
	| 'items'
	| 'dialog'
	| 'shortcut'
	| 'closeOnSelect'
	| 'shouldFilter'
	| 'filter'
	| 'rank'
	| 'limit'
	| 'autoHighlight'
	| 'loop'
	| 'onSelect'
	| 'onHighlightChange'
	| 'onOpenChange'
	| 'onValueChange'
	| 'onSearchChange'
> & {
	id: string;
	isOpen: boolean;
	/** Live search query. */
	search: string;
	/** Value of the selected command, or null when nothing has been selected. */
	value: Value | null;
	/** Locale the default filter compares text in: the active I18n locale. */
	locale?: string;
	visualDepth?: number;
};

type CommandVisit<Value extends string> = {
	value: Value;
	search: string;
	scroll: number;
	loader?: Exclude<CommandItem<Value>['children'], CommandGroup<Value>[]>;
	groups?: CommandGroup<Value>[] | null;
};

// `bind()` copies the option accessors onto the instance; this typed base is what declares
// them on `this`. A generic class cannot call a mixin factory in its `extends` clause, and
// merging an interface into the class declaration would be unsafe declaration merging.
const BoundCommandOptions = createBindableStateClass<object>() as unknown as new <
	Options extends object
>(
	options: Options
) => Options;

export class CommandState<Value extends string = string> extends BoundCommandOptions<
	CommandOptions<Value>
> {
	private triggerElement = $state<HTMLElement | null>(null);
	#opener?: HTMLElement;

	dialogId = $derived(`${this.id}-dialog`);
	listId = $derived(`${this.id}-list`);
	input = $state<HTMLInputElement>();

	private page = $state.raw<{
		path: CommandVisit<Value>[];
		anchor?: Value;
	}>({ path: [] });
	readonly nested = $derived(this.items.some((group) => group.items.some((item) => item.children)));
	// Resolve the path from live props. A removed or disabled parent cannot leave stale actions mounted.
	private level = $derived.by(() => {
		let groups = this.items;
		const parents: CommandItem<Value>[] = [];
		for (const visit of this.page.path) {
			let branch: CommandItem<Value> | undefined;
			for (const group of groups) {
				branch = group.items.find((item) => item.value === visit.value);
				if (branch) break;
			}
			if (!branch?.children || branch.disabled) break;
			parents.push(branch);
			if (Array.isArray(branch.children)) groups = branch.children;
			else if (visit.loader !== branch.children || visit.groups === undefined)
				return { groups: [], parents, load: branch.children };
			else if (visit.groups === null) return { groups: [], parents, failed: true };
			else groups = visit.groups;
		}
		return { groups, parents };
	});
	loading = $derived(!!this.level.load);
	failed = $derived(!!this.level.failed);
	parents = $derived(this.level.parents);
	depth = $derived(this.parents.length);
	private leaving = $state.raw<typeof this.current>();
	// One spare panel gives Stepper the next offset without walking the entire command tree.
	panels = $derived(
		Array.from({ length: Math.max(this.depth + 2, (this.leaving?.depth ?? 0) + 1) }, (_, i) => i)
	);

	panel(depth: number) {
		if (depth === this.depth) return this.current;
		return this.leaving?.depth === depth ? this.leaving : undefined;
	}

	private navigate(path: typeof this.page.path, search: string, anchor?: Value, scroll = 0) {
		// Rapid navigation can interrupt a slide. Keep the panel Stepper still displays.
		if (!this.leaving || this.visualDepth !== this.leaving.depth) this.leaving = this.current;
		const target = { path, anchor };
		this.page = target;
		this.setSearch(search);
		this.input?.focus({ preventScroll: true });
		void tick().then(() => {
			if (this.page !== target || !this.input?.isConnected) return;
			const list = elementById(this.input, this.listId);
			if (list) list.scrollTop = scroll;
		});
	}

	retry = () => {
		const path = this.page.path.slice();
		const last = path.at(-1);
		if (last?.groups !== null) return;
		path[path.length - 1] = { ...last, groups: undefined };
		this.page = { path };
		this.input?.focus({ preventScroll: true });
	};

	/** Returns to an ancestor and restores its query and keyboard cursor. */
	back = (depth = this.depth - 1) => {
		const entry = this.page.path[depth];
		if (!entry) return false;
		this.navigate(this.page.path.slice(0, depth), entry.search, entry.value, entry.scroll);
		return true;
	};

	// A partial group is a new array on every search, but its DOM belongs to the source group.
	#sourceGroups = new WeakMap<CommandGroup<Value>, CommandGroup<Value>>();
	groupKey(group: CommandGroup<Value>) {
		return this.#sourceGroups.get(group) ?? group;
	}

	#narrowGroup(group: CommandGroup<Value>, items: CommandItem<Value>[]): CommandGroup<Value> {
		if (
			items.length === group.items.length &&
			items.every((item, index) => item === group.items[index])
		)
			return group;
		const narrowed = { ...group, items };
		this.#sourceGroups.set(narrowed, group);
		return narrowed;
	}

	/**
	 * What the search finds, best first: items inside their group, groups by their best item.
	 * `undefined` when the order given is kept.
	 */
	private ranked = $derived.by(() => {
		const query = this.search.trim();
		if (!this.shouldFilter || query === '' || this.filter || this.rank === false) return undefined;
		/* eslint-disable svelte/prefer-svelte-reactivity -- built and read inside this derived */
		type Found = { item: CommandItem<Value>; group: CommandGroup<Value>; rank: number };
		const labels = new Map<Value, readonly TextRange[]>();
		const collect = (match: ReturnType<typeof this.ranker.near>) => {
			const found: Found[] = [];
			for (const group of this.level.groups)
				for (const item of group.items) {
					const result = match(item);
					if (!result) continue;
					found.push({ item, group, rank: result.rank });
					if (result.ranges.length) labels.set(item.value, result.ranges);
				}
			return found;
		};
		// Near matches answer only a search that would otherwise come back empty.
		let found = collect((item) => this.ranker.literal(item, query));
		if (!found.length) found = collect(this.ranker.near(query));
		// `sort` is stable: items that answer equally well stay in the order given.
		found.sort((a, b) => a.rank - b.rank);
		if (this.limit !== undefined && this.limit >= 0) found = found.slice(0, this.limit);
		const byGroup = new Map<CommandGroup<Value>, CommandItem<Value>[]>();
		for (const { item, group } of found) {
			const items = byGroup.get(group);
			if (items) items.push(item);
			else byGroup.set(group, [item]);
		}
		/* eslint-enable svelte/prefer-svelte-reactivity */
		return {
			groups: Array.from(byGroup, ([group, items]) => this.#narrowGroup(group, items)),
			labels
		};
	});

	/**
	 * Groups whose items match the current search query (or all groups when filtering is off),
	 * cut off after `limit` items.
	 */
	filteredGroups: CommandGroup<Value>[] = $derived.by(() => {
		if (this.ranked) return this.ranked.groups;
		const query = this.search.trim();
		const limit = this.shouldFilter ? this.limit : undefined;
		const source = this.level.groups;
		if (!this.shouldFilter || (query === '' && limit === undefined)) return source;
		const match = this.filter ?? this.defaultMatch;
		// Matching stops once the limit is reached: the rest of a long list is never compared.
		let remaining = limit !== undefined && limit >= 0 ? limit : Infinity;
		const groups: CommandGroup<Value>[] = [];
		for (const group of source) {
			if (remaining <= 0) break;
			const kept: CommandItem<Value>[] = [];
			for (const item of group.items) {
				if (remaining <= 0) break;
				if (query !== '' && !match(item, query)) continue;
				kept.push(item);
				remaining -= 1;
			}
			if (kept.length) groups.push(this.#narrowGroup(group, kept));
		}
		return groups;
	});

	/** Groups that actually render — those with at least one (possibly disabled) item. Filtering
	 *  here keeps separators contiguous (no orphan separator before the first visible group when an
	 *  earlier group is empty, e.g. under `shouldFilter={false}`). */
	visibleGroups = $derived(this.filteredGroups.filter((group) => group.items.length > 0));

	/** Flat list of selectable (non-disabled) items — drives keyboard navigation. */
	navItems = $derived(
		this.visibleGroups.flatMap((group) => group.items).filter((item) => !item.disabled)
	);

	isEmpty = $derived(this.visibleGroups.length === 0);
	readonly current = $derived({
		depth: this.depth,
		groups: this.visibleGroups,
		/** Where the search was found in the labels, by item value. */
		labels: this.ranked?.labels,
		parents: this.parents,
		highlighted: this.highlighted,
		loading: this.loading,
		failed: this.failed
	});

	/** Keyboard navigation: value-driven virtual focus (see useListNavigation). */
	nav = ((state: CommandState<Value>) =>
		useListNavigation<Value>({
			values: () => state.navItems.map((item) => item.value),
			get autoHighlight() {
				return state.autoHighlight ?? 'always';
			},
			get loop() {
				return state.loop ?? 'wrap';
			},
			query: () => state.search,
			page: () => state.page,
			// Each value gets its own numbered id, so values such as a.b and a_b never collide.
			idPrefix: `${state.id}-opt`,
			onHighlightChange: (value) => state.onHighlightChange?.(value),
			onSelect: (value) => state.selectValue(value)
		}))(this);

	/** Value of the currently highlighted (keyboard-active) option. */
	get highlighted() {
		return this.nav.highlighted;
	}

	constructor(options: CommandOptions<Value>) {
		super(options);

		$effect(() => {
			const depth = this.depth;
			const path = this.page.path;
			if (depth < path.length && (!this.dialog || this.isOpen)) {
				// A data update is not a request to move focus.
				this.page = { path: path.slice(0, depth), anchor: path[depth].value };
				this.search = path[depth].search;
				this.leaving = undefined;
			}
		});

		// A resolved page lives only on its active path. Leaving or replacing it aborts the
		// request. Even loaders that ignore the signal cannot publish stale actions.
		$effect(() => {
			const load = this.level.load;
			if (!load || (this.dialog && !this.isOpen)) return;
			const page = this.page;
			const controller = new AbortController();
			const finish = (groups: CommandGroup<Value>[] | null) => {
				if (controller.signal.aborted || page !== this.page) return;
				const path = page.path.slice();
				const index = path.length - 1;
				path[index] = { ...path[index], loader: load, groups };
				this.page = { path };
			};
			void Promise.resolve()
				.then(() => load({ signal: controller.signal }))
				.then(finish, () => finish(null));
			return () => controller.abort();
		});

		// ⌘/Ctrl + shortcut toggles the palette. Dialog mode only. A chord something on the page
		// already handled (an editor's own Mod+K, a consumer's preventDefault) is left alone.
		$effect(() => {
			if (!this.dialog || !this.shortcut) return;
			const key = this.shortcut.toLowerCase();
			const onKeydown = (event: KeyboardEvent) => {
				if (event.defaultPrevented || isCompositionKey(event)) return;
				if (event.key.toLowerCase() === key && (event.metaKey || event.ctrlKey)) {
					const accepted = untrack(() =>
						this.setOpen(!this.isOpen, { reason: 'trigger-press', event })
					);
					if (accepted) event.preventDefault();
				}
			};
			window.addEventListener('keydown', onKeydown);
			return () => window.removeEventListener('keydown', onKeydown);
		});

		// Track only an accepted trigger press. A shortcut also works without a trigger.
		$effect(() => {
			if (!this.isOpen) this.#opener = undefined;
			else if (this.#opener && this.triggerElement !== this.#opener) {
				untrack(() => this.close({ reason: 'trigger-unmount', trigger: this.#opener }));
			}
		});
	}

	/** Dialog owns the trigger attributes and focus return. Standalone CommandState users
	 * can attach this directly to a control or its wrapper. */
	trigger = (node: HTMLElement, reference?: Attachment<HTMLElement>) => {
		const target = node.matches(POPUP_CONTROL)
			? node
			: (node.querySelector<HTMLElement>(POPUP_CONTROL) ?? node);
		this.triggerElement = target;
		const detach = reference?.(target);
		if (!reference) {
			$effect(() =>
				writePopupAria(target, {
					haspopup: 'dialog',
					expanded: this.isOpen,
					controls: this.isOpen ? this.dialogId : undefined
				})
			);
		}
		return () => {
			detach?.();
			target.removeAttribute('aria-haspopup');
			target.removeAttribute('aria-expanded');
			target.removeAttribute('aria-controls');
			if (this.triggerElement === target) this.triggerElement = null;
		};
	};

	/** DOM id of a command's option row, unique per value. */
	optionId = (value: string): string => this.nav.optionId(value as Value) as string;

	/**
	 * Case- and accent-insensitive substring match on `label`, `keywords` and `value`, compared in
	 * the active locale.
	 */
	defaultMatch: (item: CommandItem<Value>, query: string) => boolean = $derived(
		createItemMatcher({ locale: this.locale })
	);
	private ranker = $derived(createItemRanker({ locale: this.locale }));

	/** Set the highlight without scrolling — used by pointermove on rows. */
	setHighlighted = (value: Value | undefined) => {
		this.nav.setHighlighted(value);
	};

	/**
	 * Pointer hover highlight: ignores moves that did not change the pointer position (Safari
	 * fires one when keyboard scrolling slides a row under a resting pointer).
	 */
	pointerHighlight = (value: Value | undefined, event?: MouseEvent | PointerEvent) => {
		this.nav.pointerHighlight(value, event);
	};

	/** Move the highlight by `delta` selectable items, wrapping around both ends. */
	move = (delta: number) => {
		this.nav.move(delta);
	};

	/** Enter a known page of a closed dialog without activating any of its ancestor commands. */
	openPath = (path: readonly Value[]) => {
		if (!path.length || !this.dialog || this.isOpen || !this.setOpen(true)) return;
		this.page = {
			path: path.map((value, i) => ({ value, search: i === 0 ? this.search : '', scroll: 0 }))
		};
		this.leaving = undefined;
		this.setSearch('');
	};

	select = (item: CommandItem<Value>) => {
		if (item.disabled) return;
		if (item.children) {
			const scroll = elementById(this.input, this.listId)?.scrollTop ?? 0;
			this.navigate([...this.page.path, { value: item.value, search: this.search, scroll }], '');
			return;
		}
		// Selection state and activation are distinct: `value` only moves when the
		// selected command actually changes, while `onSelect` reports every activation.
		this.setValue(item.value);
		item.onSelect?.(item.value);
		this.onSelect?.(item.value);
		if (this.dialog && this.closeOnSelect) this.close({ reason: 'item-press' });
	};

	/** Select an item by value. Link items are clicked so navigation happens natively
	 *  (SvelteKit intercepts the click); their own `onclick` runs `select()`. */
	selectValue = (value: Value) => {
		const item = this.navItems.find((it) => it.value === value);
		if (!item) return;
		if (item.href && !item.children)
			elementById(this.triggerElement, this.optionId(item.value))?.click();
		else this.select(item);
	};

	/** Select the highlighted item. Returns `false` when nothing is highlighted. */
	selectHighlighted = () => {
		if (this.nav.highlighted === undefined) return false;
		this.selectValue(this.nav.highlighted);
		return true;
	};

	setValue = (value: Value | null) => {
		if (value === this.value) return;
		this.value = value;
		this.onValueChange?.(value);
	};

	setSearch = (search: string) => {
		if (search === this.search) return;
		this.search = search;
		this.onSearchChange?.(search);
	};

	open = (input?: OpenChangeDetails | OpenChangeInit | Event) => {
		this.setOpen(true, input);
	};

	close = (input?: OpenChangeDetails | OpenChangeInit | Event) => {
		this.setOpen(false, input);
	};

	toggle = (input?: OpenChangeDetails | OpenChangeInit | Event) => {
		this.setOpen(!this.isOpen, input);
	};

	/**
	 * Asks to open or close the palette. `onOpenChange(open, details)` runs first and may cancel;
	 * returns `false` when it did.
	 */
	setOpen = (open: boolean, input?: OpenChangeDetails | OpenChangeInit | Event): boolean => {
		if (open === this.isOpen) return true;
		const details = resolveOpenChangeDetails(input, { reason: 'imperative-action' });
		if (!requestOpenChange(this.onOpenChange, open, details)) return false;
		this.#opener = open && details.trigger === this.triggerElement ? details.trigger : undefined;
		this.isOpen = open;
		return true;
	};

	afterClose = () => {
		if (this.isOpen) return;
		this.leaving = undefined;
		const root = this.page.path[0];
		if (!root) return;
		this.page = { path: [] };
		this.setSearch(root.search);
	};
	onEscape = (event: KeyboardEvent) => {
		if (
			event.key === 'Escape' &&
			!event.defaultPrevented &&
			!isCompositionKey(event) &&
			this.back()
		)
			event.preventDefault();
	};

	onKeydown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || isCompositionKey(event)) return;
		if (this.nested && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
			const arrow = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
			const forward =
				arrow &&
				event.key ===
					(this.input && getComputedStyle(this.input).direction === 'rtl'
						? 'ArrowLeft'
						: 'ArrowRight');
			if (
				(event.key === 'Escape' ||
					(!this.search && (event.key === 'Backspace' || (arrow && !forward)))) &&
				this.back()
			) {
				event.preventDefault();
				return;
			}
			if (!this.search && forward) {
				const item = this.navItems.find((item) => item.value === this.highlighted);
				if (item?.children) {
					event.preventDefault();
					this.select(item);
					return;
				}
			}
		}
		// Leave application shortcuts to their owner. A bare Enter in the search box must
		// never submit an outer form, including when there is no command to activate.
		if (event.key === 'Enter' && (event.ctrlKey || event.metaKey || event.altKey)) return;
		this.nav.onKeydown(event);
		if (event.key === 'Enter' && !event.defaultPrevented) event.preventDefault();
	};
}
