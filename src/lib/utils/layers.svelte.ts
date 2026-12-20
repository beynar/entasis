import { isCompositionKey } from './keyboard.js';
import { on } from 'svelte/events';
import { getContext, hasContext, setContext, untrack } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { Registry } from './registry.svelte.js';
import type { OpenChangeInit, OpenChangeReason } from './openChange.js';
import { LAYER_Z_BASE, LAYER_Z_STEP } from '$lib/components/Theme/theme.layers.js';

export type LayerKind = keyof typeof LAYER_Z_BASE;
export type DismissReason = Extract<
	OpenChangeReason,
	'escape-key' | 'outside-press' | 'close-watcher'
>;

export interface LayerDismissRequest extends OpenChangeInit {
	reason: DismissReason;
	event: Event;
}

export interface LayerOptions {
	kind: LayerKind;
	isOpen: () => boolean;
	isModal: () => boolean;
	dismissOnEscape?: () => boolean;
	dismissOnOutside?: () => boolean;
	onDismiss?: (request: LayerDismissRequest) => boolean | void;
	state?: unknown;
	parent?: LayerHandle | null;
}

const LAYER_CONTEXT = Symbol('entasis:layer');
type LayerContext = LayerHandle | (() => LayerHandle | null);

export function useParentLayer(): () => LayerHandle | null {
	const ctx = hasContext(LAYER_CONTEXT) ? getContext<LayerContext>(LAYER_CONTEXT) : null;
	return typeof ctx === 'function' ? ctx : () => ctx;
}

export function provideLayer(resolve: () => LayerHandle | null) {
	setContext(LAYER_CONTEXT, resolve);
}

const TAP_SLOP = 10;
const eventClockNow = () => new Event('entasis:now').timeStamp;

type CloseWatcherLike = EventTarget & { destroy(): void };
type CloseWatcherConstructor = new () => CloseWatcherLike;

const closeWatcherConstructor = (): CloseWatcherConstructor | null => {
	if (typeof window === 'undefined') return null;
	const Ctor = (window as Window & { CloseWatcher?: CloseWatcherConstructor }).CloseWatcher;
	if (!Ctor) return null;
	const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
	return nav.userAgentData?.platform === 'Android' || /android/i.test(navigator.userAgent)
		? Ctor
		: null;
};

export class LayerHandle {
	readonly kind: LayerKind;
	readonly options: LayerOptions;
	readonly #resolveParent: () => LayerHandle | null;
	openOrder = $state(0);
	openedAt = 0;
	readonly nodes = new SvelteSet<Node>();
	readonly #stack: LayerStack;
	stackIndex: number;
	isTop: boolean;
	isTopOfKind: boolean;
	kindDepth: number;
	zIndex: number;

	constructor(stack: LayerStack, options: LayerOptions) {
		this.#stack = stack;
		this.kind = options.kind;
		this.options = options;
		const explicit = options.parent;
		this.#resolveParent = explicit !== undefined ? () => explicit : useParentLayer();
		this.stackIndex = $derived(stack.open.indexOf(this));
		this.isTop = $derived(this.stackIndex >= 0 && this.stackIndex === stack.open.length - 1);
		this.isTopOfKind = $derived(this.isOpen && stack.ofKind(this.kind).at(-1) === this);
		this.kindDepth = $derived.by(() => {
			const sibs = stack.ofKind(this.kind);
			const i = sibs.indexOf(this);
			return i < 0 ? 0 : sibs.length - 1 - i;
		});
		this.zIndex = $derived(LAYER_Z_BASE[this.kind] + this.openOrder * LAYER_Z_STEP);
	}

	get parent(): LayerHandle | null {
		const p = this.#resolveParent();
		return p === this ? null : p;
	}
	get isOpen() {
		return this.options.isOpen();
	}
	get isModal() {
		return this.options.isModal();
	}
	get state() {
		return this.options.state;
	}
	node = (node: Node) => {
		this.nodes.add(node);
		return () => {
			this.nodes.delete(node);
		};
	};
	dispose = () => this.#stack.remove(this);
}

export class LayerStack {
	readonly #layers = new Registry<LayerHandle>();
	#seq = 0;
	#pendingTap: (() => void) | null = null;
	#cancelledEscape: Event | null = null;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	readonly #listening = new Map<Document, () => void>();

	open = $derived(
		this.#layers.items.filter((l) => l.isOpen).sort((a, b) => a.openOrder - b.openOrder)
	);
	topModal = $derived([...this.open].reverse().find((l) => l.isModal));

	get takesEscape(): boolean {
		return !!this.open.at(-1)?.options.dismissOnEscape?.();
	}

	ofKind(kind: LayerKind) {
		return this.open.filter((l) => l.kind === kind);
	}

	constructor() {
		$effect(() => {
			const docs: Document[] = [];
			if (this.open.length > 0) {
				docs.push(document);
				for (const layer of this.open) {
					for (const node of layer.nodes) {
						const owner = node.ownerDocument;
						if (owner && !docs.includes(owner)) docs.push(owner);
					}
				}
			}
			untrack(() => this.#syncDocuments(docs));
		});
		$effect(() => () => untrack(() => this.#syncDocuments([])));
	}

	#syncDocuments(docs: readonly Document[]) {
		for (const [owner, off] of this.#listening) {
			if (docs.includes(owner)) continue;
			off();
			this.#listening.delete(owner);
		}
		for (const owner of docs) {
			if (this.#listening.has(owner)) continue;
			const view = owner.defaultView;
			if (!view) continue;
			const offKey = on(view, 'keydown', this.#onKeyDown);
			const offPtr = on(owner, 'pointerdown', this.#onPointerDown, { capture: true });
			this.#listening.set(owner, () => {
				offKey();
				offPtr();
			});
		}
		if (this.#listening.size === 0) this.#pendingTap?.();
	}

	register(options: LayerOptions): LayerHandle {
		const handle = new LayerHandle(this, options);
		setContext(LAYER_CONTEXT, handle);
		this.#layers.add(handle);
		$effect(() => {
			if (options.isOpen()) {
				untrack(() => {
					handle.openOrder = ++this.#seq;
					handle.openedAt = eventClockNow();
				});
			}
		});
		this.#watchCloseRequests(handle);
		$effect(() => () => this.remove(handle));
		return handle;
	}

	remove(handle: LayerHandle) {
		this.#layers.delete(handle);
	}

	#watchCloseRequests(handle: LayerHandle) {
		let generation = $state(0);
		$effect(() => {
			void generation;
			if (!handle.isOpen || !handle.isModal || !handle.options.dismissOnEscape?.()) return;
			const CloseWatcher = untrack(closeWatcherConstructor);
			if (!CloseWatcher) return;
			const watcher = new CloseWatcher();
			const offCancel = on(watcher, 'cancel', this.#onCloseRequest);
			const offClose = on(watcher, 'close', () => {
				if (handle.isOpen) generation++;
			});
			return () => {
				offCancel();
				offClose();
				watcher.destroy();
			};
		});
	}

	#onCloseRequest = (event: Event) => {
		const top = this.open.at(-1);
		const applied =
			this.#cancelledEscape === null &&
			!!top?.options.dismissOnEscape?.() &&
			top.options.onDismiss?.({
				reason: 'close-watcher',
				event,
				interaction: 'touch',
				cancelable: event.cancelable
			}) !== false;
		if (!applied && event.cancelable) event.preventDefault();
	};

	#onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape' || event.defaultPrevented) return;
		const top = this.open.at(-1);
		if (!top?.options.dismissOnEscape?.()) return;
		// A native CloseWatcher may see the same uncancelled keystroke after dispatch.
		if (
			isCompositionKey(event) ||
			top.options.onDismiss?.({ reason: 'escape-key', event }) === false
		) {
			this.#cancelledEscape = event;
			setTimeout(() => {
				if (this.#cancelledEscape === event) this.#cancelledEscape = null;
			});
			return;
		}
		event.preventDefault();
	};

	#onPointerDown = (event: PointerEvent) => {
		const path = event.composedPath();
		const open = this.open;
		const protectedLayers: LayerHandle[] = [];
		for (const layer of open) {
			if (!path.some((n) => layer.nodes.has(n as Node))) continue;
			for (let cur: LayerHandle | null = layer; cur; cur = cur.parent) {
				if (!protectedLayers.includes(cur)) protectedLayers.push(cur);
			}
		}
		const now: LayerHandle[] = [];
		const onTap: LayerHandle[] = [];
		for (let i = open.length - 1; i >= 0; i--) {
			const layer = open[i];
			if (
				!protectedLayers.includes(layer) &&
				layer.openedAt <= event.timeStamp &&
				layer.options.dismissOnOutside?.()
			) {
				(event.pointerType === 'touch' && !layer.isModal ? onTap : now).push(layer);
			}
			if (layer.isModal) break;
		}
		for (const layer of now) layer.options.onDismiss?.({ reason: 'outside-press', event });
		if (onTap.length) this.#awaitTap(event, onTap);
	};

	#awaitTap(down: PointerEvent, layers: LayerHandle[]) {
		this.#pendingTap?.();
		const cap = { capture: true };
		const owner = (down.currentTarget as Document | null) ?? document;
		const stop = () => {
			offs.splice(0).forEach((off) => off());
			if (this.#pendingTap === stop) this.#pendingTap = null;
		};
		const offs = [
			on(
				owner,
				'pointermove',
				(e) => {
					if (
						e.pointerId === down.pointerId &&
						Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > TAP_SLOP
					) {
						stop();
					}
				},
				cap
			),
			on(owner, 'pointercancel', (e) => e.pointerId === down.pointerId && stop(), cap),
			on(
				owner,
				'pointerup',
				(e) => {
					if (e.pointerId !== down.pointerId) return;
					stop();
					for (const layer of layers) {
						if (layer.isOpen) layer.options.onDismiss?.({ reason: 'outside-press', event: e });
					}
				},
				cap
			)
		];
		this.#pendingTap = stop;
	}
}
