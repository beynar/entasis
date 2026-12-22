import { isCompositionKey } from './keyboard.js';
import { untrack } from 'svelte';
import { createTypeahead } from './typeahead.js';
import { elementById } from './id.js';

export type HighlightReason = 'keyboard' | 'pointer' | 'list';
export type HighlightDetails = { reason: HighlightReason; event?: Event };
export type ListLoop = 'wrap' | 'input' | false;

type ListNavigationOptions<Value extends string = string> = {
	values: () => Value[];
	optionId?: (value: Value) => string;
	idPrefix?: string;
	onHighlightChange?: (value: Value | undefined, details: HighlightDetails) => void;
	typeahead?: (value: Value) => string;
	onSelect?: (value: Value) => void;
	loop?: boolean | ListLoop;
	autoHighlight?: boolean | 'always';
	query?: () => string;
	/** A change of page resets navigation even if the same values appear on both pages. */
	page?: () => { anchor?: Value };
	open?: () => boolean;
	anchor?: () => Value | undefined;
	scrollContainer?: () => HTMLElement | null | undefined;
};

export const createOptionIds = <Value extends string = string>(prefix: string) => {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const ids = new Map<Value, string>();
	let seq = 0;
	return {
		get(value: Value): string {
			let id = ids.get(value);
			if (id === undefined) {
				id = `${prefix}-option-${seq++}`;
				ids.set(value, id);
			}
			return id;
		},
		clear() {
			ids.clear();
		}
	};
};

const nearestScroller = (el: HTMLElement) => {
	for (let p = el.parentElement; p; p = p.parentElement) {
		if (/^(auto|scroll|overlay)$/.test(getComputedStyle(p).overflowY)) return p;
	}
	return null;
};

const scrollWithin = (container: HTMLElement, element: HTMLElement) => {
	const style = getComputedStyle(container);
	const bounds = container.getBoundingClientRect();
	const target = element.getBoundingClientRect();
	const scale =
		container.offsetHeight > 0 && bounds.height > 0 ? bounds.height / container.offsetHeight : 1;
	const top = parseFloat(style.scrollPaddingTop) || 0;
	const bottom = container.clientHeight - (parseFloat(style.scrollPaddingBottom) || 0);
	const tTop = (target.top - bounds.top) / scale - container.clientTop;
	const tBottom = (target.bottom - bounds.top) / scale - container.clientTop;
	if (tTop < top) container.scrollTop -= top - tTop;
	else if (tBottom > bottom) container.scrollTop += tBottom - bottom;
};

export const useListNavigation = <Value extends string = string>(
	opts: ListNavigationOptions<Value>
) => {
	let highlighted = $state<Value | undefined>();
	let lastDetails = $state<HighlightDetails>({ reason: 'list' });
	let lastPointer: { x: number; y: number } | null = null;
	let scrollTimer: ReturnType<typeof setTimeout> | undefined;

	const ids = opts.idPrefix !== undefined ? createOptionIds<Value>(opts.idPrefix) : null;
	const optionId = (value: Value): string | undefined => opts.optionId?.(value) ?? ids?.get(value);

	const setHighlighted = (value: Value | undefined, details?: HighlightDetails) => {
		if (highlighted === value) return;
		const next = details ?? { reason: 'pointer' };
		highlighted = value;
		lastDetails = next;
		opts.onHighlightChange?.(value, next);
	};

	const resolveScroller = (el: HTMLElement | null) =>
		opts.scrollContainer?.() ?? (el ? nearestScroller(el) : null);

	const scrollToHighlighted = () => {
		if (highlighted === undefined || typeof document === 'undefined') return;
		const id = optionId(highlighted);
		const el = id ? elementById(opts.scrollContainer?.(), id) : null;
		const container = el ? resolveScroller(el) : null;
		if (container && el) scrollWithin(container, el);
	};

	const scrollSoon = () => {
		scrollToHighlighted();
		if (scrollTimer) clearTimeout(scrollTimer);
		scrollTimer = setTimeout(scrollToHighlighted, 0);
	};

	const resting = (values: Value[], query: string, useAnchor: boolean): Value | undefined => {
		if (useAnchor && query === '') {
			const anchor = untrack(() => opts.anchor?.());
			if (anchor !== undefined && values.includes(anchor)) return anchor;
		}
		const mode = opts.autoHighlight ?? 'always';
		return mode === 'always' || (mode === true && query !== '') ? values[0] : undefined;
	};

	let prevQuery: string | undefined;
	let prevPage: { anchor?: Value } | undefined;
	let prevOpen: boolean | undefined;
	let prevCount = 0;
	$effect(() => {
		const values = opts.values();
		const query = opts.query?.() ?? '';
		const page = opts.page?.();
		const open = opts.open?.() ?? true;
		untrack(() => {
			const moved = prevPage !== undefined && prevPage !== page;
			prevPage = page;
			const opened = open && prevOpen !== true;
			const queryChanged = prevQuery !== undefined && query !== prevQuery;
			const cleared = queryChanged && query === '';
			const arrived = prevCount === 0 && values.length > 0;
			prevQuery = query;
			prevOpen = open;
			prevCount = values.length;
			if (!open) return;
			if (moved) {
				const value = page?.anchor;
				setHighlighted(
					value !== undefined && values.includes(value) ? value : resting(values, query, false),
					{ reason: 'list' }
				);
				scrollSoon();
				return;
			}

			const typed = queryChanged && !cleared;
			if (typed) {
				const probe = [highlighted, values[0]].find((v) => v !== undefined && optionId(v));
				const el =
					probe !== undefined && typeof document !== 'undefined'
						? elementById(opts.scrollContainer?.(), optionId(probe)!)
						: null;
				const container = resolveScroller(el);
				if (container) container.scrollTop = 0;
			}

			if (opened || cleared) {
				setHighlighted(resting(values, query, true), { reason: 'list' });
				scrollSoon();
				return;
			}
			const stale = highlighted === undefined || !values.includes(highlighted);
			const next = typed || stale ? resting(values, query, arrived) : highlighted;
			if (typed && next === undefined && !stale) {
				scrollToHighlighted();
			} else {
				setHighlighted(next, { reason: 'list' });
				if (arrived) scrollSoon();
				else if (typed) scrollToHighlighted();
			}
		});
	});

	const highlight = (value: Value | undefined, details?: HighlightDetails) => {
		setHighlighted(value, details ?? { reason: 'keyboard' });
		if (value !== undefined) scrollToHighlighted();
	};

	const move = (delta: number, details?: HighlightDetails) => {
		const values = opts.values();
		const len = values.length;
		if (!len) return;
		const cur = highlighted === undefined ? -1 : values.indexOf(highlighted);
		const mode: ListLoop = opts.loop === false ? false : opts.loop === 'input' ? 'input' : 'wrap';
		let next: number | undefined;
		if (cur === -1) next = delta > 0 ? 0 : len - 1;
		else if (mode === 'wrap') next = (((cur + delta) % len) + len) % len;
		else if (mode === 'input')
			next = cur + delta < 0 || cur + delta >= len ? undefined : cur + delta;
		else next = Math.max(0, Math.min(len - 1, cur + delta));
		highlight(next === undefined ? undefined : values[next], details);
	};

	const edge = (first: boolean, details?: HighlightDetails) => {
		const values = opts.values();
		if (values.length) highlight(values[first ? 0 : values.length - 1], details);
	};

	const pointerHighlight = (value: Value | undefined, event?: MouseEvent | PointerEvent) => {
		if (event) {
			const moved =
				!lastPointer || lastPointer.x !== event.clientX || lastPointer.y !== event.clientY;
			lastPointer = { x: event.clientX, y: event.clientY };
			if (!moved) return false;
		}
		setHighlighted(value, { reason: 'pointer', event });
		return true;
	};

	let keyEvent: KeyboardEvent | undefined;
	const typeahead = opts.typeahead
		? createTypeahead<Value>({
				getItems: () => opts.values(),
				getText: opts.typeahead,
				getCurrentIndex: () =>
					highlighted === undefined ? -1 : opts.values().indexOf(highlighted),
				onMatch: (_i, value) => highlight(value, { reason: 'keyboard', event: keyEvent })
			})
		: null;

	$effect(() => () => {
		typeahead?.reset();
		if (scrollTimer) clearTimeout(scrollTimer);
	});

	const onKeydown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || isCompositionKey(event)) return;
		const details: HighlightDetails = { reason: 'keyboard', event };
		if (typeahead) {
			keyEvent = event;
			const consumed = typeahead.handleKey(event);
			keyEvent = undefined;
			if (consumed) {
				event.preventDefault();
				return;
			}
		}
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			move(event.key === 'ArrowDown' ? 1 : -1, details);
		} else if ((event.key === 'Home' || event.key === 'End') && opts.values().length) {
			event.preventDefault();
			edge(event.key === 'Home', details);
		} else if (event.key === 'Enter' && highlighted !== undefined) {
			event.preventDefault();
			opts.onSelect?.(highlighted);
		}
	};

	return {
		get highlighted() {
			return highlighted;
		},
		get highlightDetails() {
			return lastDetails;
		},
		get activeDescendant() {
			return highlighted !== undefined ? optionId(highlighted) : undefined;
		},
		optionId,
		typeahead: typeahead
			? {
					get isTyping() {
						return typeahead.isTyping;
					},
					reset: typeahead.reset
				}
			: null,
		setHighlighted,
		pointerHighlight,
		highlight,
		move,
		first: (details?: HighlightDetails) => edge(true, details),
		last: (details?: HighlightDetails) => edge(false, details),
		reanchor: () => {
			setHighlighted(resting(opts.values(), opts.query?.() ?? '', true), { reason: 'list' });
			scrollSoon();
		},
		scrollToHighlighted,
		onKeydown
	};
};
