// What stands for a menu nobody has opened yet. Its rows, its keyboard and its popover come in one
// chunk, fetched when the page is idle or when someone reaches for the trigger; until then a
// trigger made with a snippet still needs a popover to render with, and a press must not be lost.
import { tick } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { hasShortcutModifier } from '$lib/utils/useKeyDown.svelte.js';
import {
	POPUP_CONTROL,
	popupTriggerAttributes,
	triggerActivation,
	writePopupAria,
	type PopupTriggerProps
} from '$lib/utils/trigger.js';
import type { PopoverApi } from '../Popover/popover.api.js';
import type { PopoverOpenChangeInput } from '../Popover/popover.state.svelte.js';

/** The menu once it is here: its popover, and how an arrow key opens it. */
export type PopupMenuHandle = {
	popover: PopoverApi;
	openFromArrow: (node: HTMLElement, event: KeyboardEvent) => void;
};

type GateOptions = {
	id: () => string;
	openOnClick: () => boolean;
	/** The deprecated fields a snippet may still read. */
	props: () => Pick<PopoverApi, 'size' | 'position' | 'offset'>;
	/** Someone asked for the menu. */
	load: () => Promise<void>;
};

const CLOSED: PopupTriggerProps = { haspopup: 'menu', expanded: false, controls: undefined };

/** The only control a plain trigger snippet renders, or its only element. */
export const onlyControl = (host: HTMLElement): HTMLElement | null => {
	const controls = host.querySelectorAll<HTMLElement>(POPUP_CONTROL);
	const only =
		controls.length === 1
			? controls[0]
			: controls.length === 0 && host.childElementCount === 1
				? host.firstElementChild
				: null;
	return only instanceof HTMLElement ? only : null;
};

export class PopupMenuGate {
	#options: GateOptions;
	#handle = $state.raw<PopupMenuHandle | null>(null);
	/** The last request made while the menu was on its way. */
	#queued: ((menu: PopupMenuHandle) => void) | null = null;
	/** How many times the snippet opened, closed or toggled it itself: its press is then answered. */
	#requests = 0;
	/** The element the snippet attached, if it attached one. */
	#anchor: HTMLElement | null = null;
	/** The press the snippet's own handler is answering, which may not pass it on. */
	#pressing: Event | null = null;
	/**
	 * What a trigger snippet receives: a closed popover, then the real one, behind one object. The
	 * trigger stays the same element: its attachments run again with the ones that open the menu.
	 */
	readonly api: PopoverApi;

	constructor(options: GateOptions) {
		this.#options = options;
		const closed = this.#closed();
		// A class instance as the target, so that a `$state` holding it does not proxy it again.
		this.api = new Proxy(closed, {
			get: (_, key) => {
				const target = (this.#handle?.popover ?? closed) as unknown as Record<PropertyKey, unknown>;
				const value = Reflect.get(target, key);
				return typeof value === 'function' && !Object.hasOwn(target, key)
					? value.bind(target)
					: value;
			}
		});
	}

	/** Whether the snippet attached its trigger itself. */
	get attached() {
		return this.#anchor !== null;
	}

	get popover(): PopoverApi | undefined {
		return this.#handle?.popover;
	}

	/** Called by the menu as it mounts. */
	ready = (handle: PopupMenuHandle) => {
		this.#handle = handle;
		const run = this.#queued;
		this.#queued = null;
		// Once the trigger is attached to it.
		if (run)
			void tick()
				.then(tick)
				.then(() => {
					if (this.#handle === handle) run(handle);
				});
	};

	/** The trigger is gone: nothing opens any more. */
	destroy = () => {
		this.#queued = this.#handle = null;
	};

	#request(run: (menu: PopupMenuHandle) => void) {
		if (this.#handle) return run(this.#handle);
		this.#queued = run;
		void this.#options.load().catch((error) => {
			this.#queued = null;
			throw error;
		});
	}

	/** A press on `node`: the same press again, before the menu is here, takes it back. */
	press = (event: Event, node: HTMLElement) =>
		this.#toggle({ reason: 'trigger-press', event, trigger: node });

	#toggle(input?: PopoverOpenChangeInput) {
		if (this.#queued) this.#queued = null;
		else this.#request(({ popover }) => popover.toggle(input));
	}

	/** The arrow keys that open a menu from its trigger, until the menu listens to them itself. */
	keys = (anchor: () => HTMLElement | null) => (host: HTMLElement) => {
		const listen = (event: KeyboardEvent) => {
			if (this.#handle || event.defaultPrevented || hasShortcutModifier(event)) return;
			if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
			const node = anchor();
			if (!node || event.target !== node) return;
			if (node.matches(':disabled') || node.getAttribute('aria-disabled') === 'true') return;
			event.preventDefault();
			this.#request(({ openFromArrow }) => openFromArrow(node, event));
		};
		host.addEventListener('keydown', listen);
		return () => host.removeEventListener('keydown', listen);
	};

	/** Around a trigger snippet: a plain control in it opens the menu, attached or not. */
	host: Attachment<HTMLElement> = (host) => {
		const offKeys = this.keys(() => this.#anchor ?? onlyControl(host))(host);
		const click = (event: MouseEvent) => {
			if (this.#handle || this.#anchor || event.defaultPrevented) return;
			if (!this.#options.openOnClick()) return;
			const node = onlyControl(host);
			if (node?.contains(event.target as Node)) this.press(event, node);
		};
		host.addEventListener('click', click);
		// The attachments of the snippet have run: without any, its only control is the trigger.
		const only = this.#anchor ? null : onlyControl(host);
		if (only) writePopupAria(only, CLOSED);
		return () => {
			offKeys();
			host.removeEventListener('click', click);
		};
	};

	#closed(): PopoverApi {
		const options = this.#options;
		const reference: Attachment<HTMLElement> = (node) => {
			this.#anchor = node;
			writePopupAria(node, CLOSED);
			const note = (event: Event) => {
				this.#pressing = event;
				queueMicrotask(() => (this.#pressing = null));
			};
			node.addEventListener('click', note, true);
			return () => {
				node.removeEventListener('click', note, true);
				if (this.#anchor === node) this.#anchor = null;
			};
		};
		const trigger: Attachment<HTMLElement> = (node) => {
			const offActivation = triggerActivation(node, {
				enabled: options.openOnClick,
				requests: () => this.#requests,
				// The menu may arrive right after the press, and its own trigger takes this one's place on
				// the same element: the press still opens it.
				outlives: () => this.#handle !== null,
				activate: (event) => {
					if (node.isConnected) this.press(event, node);
				}
			});
			const offReference = reference(node);
			return () => {
				offActivation();
				offReference?.();
			};
		};
		/** An event from the attached element is a press on it. */
		const pressed = (input?: PopoverOpenChangeInput) => {
			const event = input ?? this.#pressing;
			return event instanceof Event && this.#anchor?.contains(event.target as Node)
				? ({ reason: 'trigger-press', event, trigger: this.#anchor } as const)
				: input;
		};
		const open = (input?: PopoverOpenChangeInput) => {
			const init = pressed(input);
			this.#requests++;
			this.#request(({ popover }) => popover.open(init));
		};
		const close = () => {
			this.#requests++;
			this.#queued = null;
			return true;
		};
		class ClosedPopover {
			isOpen = false;
			status = 'closed' as const;
			openReason = null;
			activeTrigger = null;
			placement = null;
			payload = undefined;
			hasTransitioned = false;
			triggerProps = CLOSED;
			triggerAttributes = popupTriggerAttributes(CLOSED);
			reference = reference;
			trigger = trigger;
			triggerFor = () => trigger;
			open = open;
			close = close;
			toggle = (input?: PopoverOpenChangeInput) => {
				gate.#requests++;
				gate.#toggle(pressed(input));
			};
			setOpen = (next: boolean, input?: PopoverOpenChangeInput) => {
				if (next) open(input);
				else close();
				return true;
			};
			get id() {
				return options.id();
			}
			get size() {
				return options.props().size;
			}
			get position() {
				return options.props().position;
			}
			get offset() {
				return options.props().offset;
			}
		}
		// eslint-disable-next-line @typescript-eslint/no-this-alias -- `ClosedPopover` has its own
		const gate = this;
		return new ClosedPopover();
	}
}
