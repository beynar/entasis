import { BROWSER } from 'esm-env';
import { attachOptions, defineOptionAccessors } from '$lib/utils/state.svelte.js';
import { Registry } from '$lib/utils/registry.svelte.js';
import { getContext, hasContext, onDestroy, onMount, setContext, untrack } from 'svelte';
import { on } from 'svelte/events';
import { useTheme } from '../Theme/theme.state.svelte.js';
import type { PopoverOpenReason, PopoverProps } from './popover.props.js';
import type { Placement, VirtualElement } from '@floating-ui/dom';
import type { useFocusScope } from '$lib/utils/useFocusScope.svelte.js';
import type { LazyModule } from '$lib/utils/lazyModule.svelte.js';
import { popoverEngine } from './popover.engine.svelte.js';
import { composedContains, getDeepActiveElement, isTextField } from '$lib/utils/focus.js';
import { arrowGap } from './popover.geometry.js';
import { SAFE_AREA_CLOSE_DELAY } from '$lib/utils/safeArea.constants.js';
import { provideLayer, useParentLayer, type LayerHandle } from '$lib/utils/layers.svelte.js';
import type { Attachment } from 'svelte/attachments';
import type { useSafeArea } from '$lib/utils/safeArea.svelte.js';
import { trackPointer, useHoverAction } from '$lib/utils/useHoverAction.svelte.js';
import { useOpenLifecycle, type OpenLifecycle } from '$lib/utils/openLifecycle.svelte.js';
import {
	getInteractionType,
	isOpenChangeDetails,
	requestOpenChange,
	resolveOpenChangeDetails,
	type OpenChangeDetails,
	type OpenChangeInit,
	type OpenChangeReason
} from '$lib/utils/openChange.js';
import {
	focusedElement,
	popupTriggerAttributes,
	triggerActivation,
	triggerFocusTarget,
	writePopupAria,
	type PopupTriggerProps
} from '$lib/utils/trigger.js';
import { useDirection } from '$lib/utils/useDirection.svelte.js';
import { refuseDismissal } from '$lib/utils/dismissible.js';
import {
	applyStateAttributes,
	openStateAttributes,
	placementAttributes,
	popupSideAttributes,
	transitionStatusAttributes
} from '$lib/utils/stateAttributes.js';
import { usePopoverMotion, type PopoverThemeProps } from './popover.theme.js';
import type { PopoverApi } from './popover.api.js';
import type { PanelMorph } from './popover.morph.js';
import type { PanelDirection, PanelPlacement, PanelPositioner } from './popover.position.js';
import { claimPopupOpen, claimPopupSide } from './popover.claims.js';

/** Where a floating panel was last placed; see `PopoverState.placement`. */
export type PopoverPlacementState = Pick<PanelPlacement, 'side' | 'align' | 'anchorHidden'>;

type MakeRequired<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;
interface PopoverOptions<Payload = unknown> extends MakeRequired<
	Pick<
		PopoverProps<Payload>,
		| 'id'
		| 'size'
		| 'position'
		| 'transition'
		| 'onOpenChange'
		| 'onAfterOpen'
		| 'onAfterClose'
		| 'offset'
		| 'directedTransition'
		| 'closeOnEscape'
		| 'lockScroll'
		| 'closeOnMouseLeave'
		| 'debugSafeArea'
		| 'closeOnClickOutside'
		| 'openOnHover'
		| 'delay'
		| 'closeDelay'
		| 'openOnClick'
		| 'mobileSheet'
		| 'inline'
		| 'focusOnOpen'
		| 'focusOnClose'
		| 'haspopup'
		| 'positionPanel'
		| 'collisionBoundary'
		| 'shiftBoundary'
		| 'fallbackAxisSide'
		| 'anchorTo'
		| 'modal'
		| 'label'
		| 'labelledBy'
		| 'tabBridge'
		| 'closeOnFocusOut'
		| 'arrow'
		| 'dismissible'
		| 'onDismissAttempt'
		| 'morph'
	>,
	| 'id'
	| 'directedTransition'
	| 'closeOnEscape'
	| 'lockScroll'
	| 'closeOnMouseLeave'
	| 'debugSafeArea'
	| 'closeOnClickOutside'
	| 'openOnHover'
	| 'delay'
	| 'openOnClick'
	| 'inline'
	| 'modal'
	| 'tabBridge'
	| 'arrow'
> {
	isOpen: boolean;
	// An HTMLElement, or a floating-ui virtual element (e.g. a point at the cursor for context menus).
	externalRef?: HTMLElement | VirtualElement | null;
	fitTrigger: boolean | 'grow';
	/** The instance `theme.motion` slot; the `transition` prop still wins over it. */
	motion?: PopoverThemeProps['motion'];
}

type MorphModule = typeof import('./popover.morph.js');
let morphModule: MorphModule | null = null;
let loadingMorph: Promise<unknown> | null = null;
/** Fetches the morph of `morph` popovers ahead of their first open. */
const loadMorph = () =>
	(loadingMorph ??= import('./popover.morph.js').then(
		(module) => (morphModule = module),
		() => (loadingMorph = null)
	));

/** What `open`, `close`, `toggle` and `setOpen` accept: details, a partial, or the DOM event. */
export type PopoverOpenChangeInput = OpenChangeDetails | OpenChangeInit | Event;

// `bind(this, options)` installs the option properties on the instance; this type-only base
// class is what declares them to TypeScript. (Merging an empty `interface` into the class
// would be unsafe declaration merging: the interface promises members the class never defines.)
const EMPTY_CHILDREN: readonly PopoverState[] = Object.freeze([]);

const POPOVER_OPTION_KEYS = [
	'id',
	'size',
	'position',
	'transition',
	'onOpenChange',
	'onAfterOpen',
	'onAfterClose',
	'offset',
	'directedTransition',
	'closeOnEscape',
	'lockScroll',
	'closeOnMouseLeave',
	'debugSafeArea',
	'closeOnClickOutside',
	'openOnHover',
	'delay',
	'closeDelay',
	'openOnClick',
	'mobileSheet',
	'inline',
	'focusOnOpen',
	'focusOnClose',
	'haspopup',
	'positionPanel',
	'collisionBoundary',
	'shiftBoundary',
	'fallbackAxisSide',
	'anchorTo',
	'modal',
	'label',
	'labelledBy',
	'tabBridge',
	'closeOnFocusOut',
	'arrow',
	'dismissible',
	'onDismissAttempt',
	'isOpen',
	'externalRef',
	'fitTrigger',
	'morph',
	'motion'
] as const;

/** The defaults of the props the state reads; see `popover.props.ts`. */
const POPOVER_DEFAULTS: Partial<Record<(typeof POPOVER_OPTION_KEYS)[number], unknown>> = {
	directedTransition: true,
	closeOnEscape: true,
	lockScroll: true,
	closeOnMouseLeave: false,
	debugSafeArea: false,
	closeOnClickOutside: true,
	openOnHover: false,
	delay: 100,
	closeDelay: SAFE_AREA_CLOSE_DELAY,
	openOnClick: true,
	mobileSheet: false,
	inline: false,
	haspopup: 'dialog',
	collisionBoundary: 'visualViewport',
	fallbackAxisSide: 'none',
	anchorTo: 'box',
	modal: false,
	tabBridge: true,
	dismissible: true,
	morph: false
};
// Resolved from other options, or named differently in the props: the class defines them itself.
const RESOLVED_KEYS = new Set<string>([
	'id',
	'isOpen',
	'offset',
	'fitTrigger',
	'externalRef',
	'arrow',
	'motion'
]);

const PopoverOptionsBase = class {} as unknown as new <Payload>() => PopoverOptions<Payload>;
defineOptionAccessors<PopoverOptions>(
	PopoverOptionsBase.prototype,
	POPOVER_OPTION_KEYS.filter((key) => !RESOLVED_KEYS.has(key)),
	undefined,
	POPOVER_DEFAULTS
);
/** Props Popover and its panel consume: what is left belongs to the panel's wrapper. */
const PANEL_KEYS = new Set<PropertyKey>([
	...POPOVER_OPTION_KEYS,
	'ref',
	'children',
	'topLayer',
	'mobileSheetSizeTransition',
	'class',
	'theme',
	'trigger'
]);

/** The role a non-dialog popup's content element carries, by `haspopup`. */
const POPUP_ROLE = {
	menu: 'menu',
	listbox: 'listbox',
	tree: 'tree',
	grid: 'grid'
} as const;

/** How the open state was reached, from the change that opened it. */
const openReasonOf = (details: OpenChangeDetails): PopoverOpenReason => {
	if (details.reason === 'trigger-hover') return 'hover';
	const fromTrigger: OpenChangeReason[] = ['trigger-press', 'trigger-focus', 'list-navigation'];
	if (fromTrigger.includes(details.reason)) {
		return details.interaction === 'keyboard' ? 'keyboard' : 'press';
	}
	return 'programmatic';
};

/** How close to the viewport's width a touch-opened panel must be to lock page scroll, in px. */
const TOUCH_LOCK_MARGIN = 20;

/** The part of the safe area a popover's owners read: whether a point is in it, and a refresh. */
export type PopoverSafeArea = Pick<ReturnType<typeof useSafeArea>, 'containsPoint' | 'updateAreas'>;

/** A closed popover's safe area: it has none, so no point is inside it. */
const CLOSED_SAFE_AREA: PopoverSafeArea = {
	containsPoint: () => false,
	updateAreas: () => {}
};

/** What an open popover builds and a closed one does not; see `PopoverState.openSession`. */
interface PopoverSession {
	readonly layer: LayerHandle;
	readonly focusScope: ReturnType<typeof useFocusScope>;
	readonly safeArea: ReturnType<typeof useSafeArea>;
	readonly isTopLayer: boolean;
	/** Makes a trigger part of the layer and an anchor of the safe area. */
	addTrigger(node: HTMLElement): void;
	removeTrigger(node: HTMLElement): void;
}

/** The input that last drove a popup; see `data-modality`. */
type Modality = 'keyboard' | 'pointer';

/** A modifier held on its own is the start of a shortcut or a modified click, not keyboard use. */
const isModifierKey = (event: KeyboardEvent) =>
	['Shift', 'Control', 'Alt', 'Meta'].includes(event.key);

/**
 * What the page last saw, per document. `modality` is the input a panel's `data-modality` starts
 * with: the key or press that opened it (an ArrowDown in a combobox input, which opens it from its
 * own handler) happened before the panel existed. `moved` says whether the latest pointer move
 * went anywhere: an engine that reports a move when content scrolls under a resting pointer (a
 * list following the keyboard highlight) reports it at the same place. Capturing listeners, one
 * set per document, installed by the first trigger that attaches and kept for the page's life.
 */
interface PageInput {
	modality: Modality;
	x: number | null;
	y: number | null;
	moved: boolean;
}
const pageInput = new WeakMap<Document, PageInput>();
const watchPageInput = (doc: Document) => {
	if (pageInput.has(doc)) return;
	const input: PageInput = { modality: 'pointer', x: null, y: null, moved: true };
	pageInput.set(doc, input);
	const capture = { capture: true, passive: true };
	doc.addEventListener(
		'keydown',
		(event) => {
			if (!isModifierKey(event)) input.modality = 'keyboard';
		},
		capture
	);
	doc.addEventListener('pointerdown', () => (input.modality = 'pointer'), capture);
	doc.addEventListener(
		'pointermove',
		(event) => {
			// Viewport coordinates: WebKit on Linux reports `screenX`/`screenY` as 0 for every move,
			// which would read every real move as one in place.
			input.moved = input.x !== event.clientX || input.y !== event.clientY;
			input.x = event.clientX;
			input.y = event.clientY;
		},
		capture
	);
};

/** A press on a trigger, remembered while its event dispatches. */
type TriggerPress = { node: HTMLElement; event: Event; reason: OpenChangeReason };

export class PopoverState<Payload = unknown>
	extends PopoverOptionsBase<Payload>
	implements PopoverApi<Payload>
{
	/** The trigger that opened the popover, while it is open; `null` for a programmatic open. */
	activeTrigger = $state<HTMLElement | null>(null);
	/** The most recently attached `reference` / `trigger` element. */
	#latestTrigger = $state<HTMLElement | null>(null);
	/** The id of the role owner inside a non-dialog popup (the `role="menu"` element). */
	#popupOwnerId = $state<string | null>(null);
	/**
	 * The trigger the panel anchors to: the one that opened it, else the most recently attached
	 * `reference` / `trigger` element.
	 */
	get triggerReference(): HTMLElement | null {
		return this.activeTrigger ?? this.#latestTrigger;
	}
	get referenceElement(): HTMLElement | VirtualElement | null {
		return this.triggerReference || this.externalRef || null;
	}
	dialogElement: HTMLElement | null = $state(null);
	/** The arrow inside the panel (`arrow`); `null` while there is none. */
	arrowElement: HTMLElement | null = $state(null);
	/** The panel element focus moves into (inside `dialogElement`); `null` while it is not mounted. */
	panelElement: HTMLElement | null = $state(null);
	// Applied to the animated panel (not the portaled positioning wrapper) so the scale/fly
	// transition originates from the edge nearest the trigger.
	transformOrigin = $state('center center');
	// Trigger-matched width (fitTrigger), applied to the panel.
	triggerWidth = $state<number | null>(null);
	/**
	 * How the popover was opened: `hover`, `press` (pointer), `keyboard`, or `programmatic`
	 * (`open()` from code, the `open` prop, `defaultOpen`). `null` once closed.
	 */
	openReason = $state<PopoverOpenReason | null>(null);
	/** The details of the last change that was applied, kept until the next one. */
	lastOpenChange = $state.raw<OpenChangeDetails | null>(null);
	/** The open state `setOpen` last applied, to tell a change made from outside. */
	#appliedOpen: boolean | undefined;
	/** Whether a finger opened the popover (a programmatic open leaves the last change stale). */
	get #openedByTouch() {
		return this.openReason === 'press' && this.lastOpenChange?.interaction === 'touch';
	}
	/**
	 * Where the floating panel was last placed: the side it sits on (logical when a logical side
	 * was requested, `none` when `positionPanel` placed it), its alignment, and whether its anchor
	 * is scrolled out of view. `null` until the first placement lands and once the panel unmounts.
	 */
	placement = $state<PopoverPlacementState | null>(null);
	/**
	 * The panel's styling hooks: `data-open` / `data-closed`, `data-entering` / `data-exiting`,
	 * `data-side`, `data-align` and `data-anchor-hidden` (see `popoverDataAttributes`).
	 */
	panelAttributes = $derived({
		...openStateAttributes(this.isOpen),
		...transitionStatusAttributes(this.status),
		...placementAttributes(
			this.placement
				? { side: this.placement.side, align: this.placement.align ?? undefined }
				: undefined,
			{ anchorHidden: this.placement?.anchorHidden }
		)
	});
	parent = getContext<PopoverState | null>('popover');
	// Nested popovers join while they mount and leave when torn down; allocated lazily on first child.
	#children = $state.raw<Registry<PopoverState> | null>(null);
	get children(): readonly PopoverState[] {
		return this.#children ? this.#children.items : EMPTY_CHILDREN;
	}
	get hasChildOpen() {
		return this.#children ? this.#children.items.some((d) => d.isOpen) : false;
	}
	/** Whether the lazy mobile-sheet Dialog chunk is mounted and owns enter/exit lifecycle. */
	mobileSheetReady = $state(false);
	theme = useTheme();
	/**
	 * Open → entering → open → exiting → closed; completes even when no transition plays.
	 * Created in the constructor: it reads the options as it starts, after `bind` installs them.
	 */
	lifecycle: OpenLifecycle;
	/** Where the panel is in its open/close lifecycle; see `PopoverApi.status`. */
	get status() {
		return this.lifecycle.status;
	}
	/** @deprecated Read `status === 'open'`; kept for one minor. */
	get hasTransitioned() {
		return this.lifecycle.status === 'open';
	}
	/**
	 * What only an open popover needs, while it is open or closing; see `openSession`. A closed
	 * popover (every Select, date input and row menu on a page) builds none of it.
	 */
	#session = $state.raw<PopoverSession | null>(null);
	/** `#session` as last written, for teardowns, which must not read `$state`. */
	#currentSession: PopoverSession | null = null;
	/** The layer this popover renders inside (a Dialog, a parent menu), read when it opens. */
	#parentLayer = useParentLayer();
	/** The popover's layer while it is open or closing, else `null`. */
	get layer(): LayerHandle | null {
		return this.#session?.layer ?? null;
	}
	/**
	 * Whether no open layer sits above this popover, except a tooltip: a tooltip never takes focus
	 * or holds a control, so one showing over a button in the panel (or over the trigger) must not
	 * count as something that took over from it. `false` while closed.
	 */
	get isTopLayer(): boolean {
		return this.#session?.isTopLayer ?? false;
	}
	/**
	 * The safe area around the trigger and the panel (menus ask it whether the pointer is on its way
	 * to an open submenu). A closed popover has none: no point is inside it.
	 */
	get safeArea(): PopoverSafeArea {
		return this.#session?.safeArea ?? CLOSED_SAFE_AREA;
	}
	get computedSize() {
		return this.theme.resolveResponsiveProps(this.size, 'normal');
	}
	// `inline` wins over `mobileSheet`: an in-flow panel never becomes a sheet.
	get isMobileSheet() {
		return !this.inline && !!this.mobileSheet && this.theme.isMobile;
	}
	get computedMode(): 'floating' | 'inline' | 'mobileSheet' {
		return this.inline ? 'inline' : this.isMobileSheet ? 'mobileSheet' : 'floating';
	}
	/**
	 * Whether the panel turns out of its reference (`morph`): a floating panel anchored to an
	 * element. One anchored to a point, in the flow or in a sheet opens as usual.
	 */
	get morphs() {
		return (
			!!this.morph &&
			BROWSER &&
			this.computedMode === 'floating' &&
			this.referenceElement instanceof HTMLElement
		);
	}
	/** The morph under way or at rest, while the panel is in the page. */
	#morph: PanelMorph | null = null;
	/** The open state the morph last played to. */
	#morphedOpen = true;
	/** The panel whose first placement has come. */
	#morphPlaced: HTMLElement | null = null;
	/** Whether the panel opening or closing is moved by its morph, not by its transition. */
	get isMorphing(): boolean {
		return this.#morph !== null || (this.isOpen && this.morphs && morphModule !== null);
	}
	/** Starts the morph once the panel has its place, before it is first painted. */
	#startMorph = (wrapper: HTMLElement) => {
		const [panel, reference] = [this.panelElement, this.referenceElement];
		// Only the first placement: a panel placed again (a new `position`) is already out.
		if (!panel || this.#morphPlaced === panel) return;
		this.#morphPlaced = panel;
		if (!this.isOpen || !this.morphs || !morphModule) return;
		if (!(reference instanceof HTMLElement)) return;
		this.#morph = new morphModule.PanelMorph(wrapper, panel);
		this.#morph.open(reference, this.computedTransition.in);
	};
	/**
	 * Whether the panel is modal right now: a floating panel with `modal` contains Tab and makes the
	 * page behind it `inert`. An inline panel sits in the page and never is; the mobile sheet is a
	 * modal Dialog of its own.
	 */
	get isModal() {
		return !!this.modal && this.computedMode === 'floating';
	}
	/**
	 * Whether the panel holds dialog content. Menus, listboxes, trees and grids render a plain
	 * wrapper instead of an unnamed `<dialog>`, and their trigger controls the role owner inside.
	 */
	get isDialogPopup() {
		return (this.haspopup ?? 'dialog') === 'dialog';
	}
	/** The id of the element `aria-controls` points at while open. */
	get controlsId() {
		return this.isDialogPopup ? this.id : (this.#popupOwnerId ?? this.id);
	}
	/**
	 * Trigger state in the library's semantic vocabulary: spread on the built-in Button, and
	 * written as the matching ARIA attributes by `reference` for a snippet trigger.
	 */
	triggerProps: PopupTriggerProps = $derived({
		haspopup: this.haspopup ?? 'dialog',
		expanded: this.isOpen,
		controls: this.isOpen && !this.isMobileSheet ? this.controlsId : undefined
	});
	/**
	 * `aria-haspopup` and `aria-expanded` for a snippet trigger to spread, so they are in the server
	 * markup; `reference` keeps them right on the client (with several triggers, only the anchored
	 * one reads as expanded: its effect runs after the template's).
	 */
	get triggerAttributes() {
		return popupTriggerAttributes(this.triggerProps);
	}
	/**
	 * Whether Tab is bridged between the trigger and the portaled panel: a floating dialog popup
	 * opened from a trigger, unless `tabBridge` is off. Menus, listboxes and the like manage focus
	 * themselves, a modal panel contains Tab on its own, and a panel the pointer merely hovered
	 * open is not a Tab destination.
	 */
	get tabBridgeActive(): boolean {
		return (
			this.isOpen &&
			this.tabBridge &&
			!this.isModal &&
			this.computedMode === 'floating' &&
			this.isDialogPopup &&
			this.openReason !== 'hover' &&
			this.isTopLayer &&
			this.placement !== null &&
			this.panelElement !== null &&
			this.#bridgeAnchor() !== null
		);
	}
	/**
	 * Whether focus moving away closes the popover: a floating dialog popup that is not modal (a
	 * modal one keeps focus), not opened by the pointer hovering, and `closeOnFocusOut` (by
	 * default, `closeOnClickOutside`). Menus and lists steer focus themselves.
	 */
	get closesOnFocusOut(): boolean {
		return (
			(this.closeOnFocusOut ?? this.closeOnClickOutside) &&
			!this.isModal &&
			this.computedMode === 'floating' &&
			this.isDialogPopup &&
			this.openReason !== 'hover'
		);
	}
	// Mode preset from `popoverTheme.motion`, through the override ladder
	// (registry → `setPopoverTheme` → instance `theme.motion` → `transition` prop).
	private resolveMotion = usePopoverMotion();
	computedTransition = $derived(
		this.resolveMotion(
			{ mode: this.computedMode, morph: this.morphs ? 'true' : 'false' },
			{ motion: this.motion, transition: this.transition }
		)
	);
	get computedPosition() {
		return this.theme.resolveResponsiveProps(this.position, 'top');
	}

	#hoverAction: ReturnType<typeof useHoverAction> | null = null;
	#stopHoverRoot: (() => void) | null = null;
	#getHoverAction() {
		if (!this.#hoverAction) {
			let created!: ReturnType<typeof useHoverAction>;
			this.#stopHoverRoot = $effect.root(() => {
				created = useHoverAction({
					isActive: () => this.openOnHover && !this.modal && !this.isOpen,
					onMouseEnter: (event) => {
						this.setOpen(true, {
							reason: 'trigger-hover',
							event,
							trigger: this.#hoveredTrigger ?? undefined,
							interaction: 'mouse'
						});
					},
					joins: true,
					delay: () => this.delay,
					group: () => (this.openOnHover && !this.parent ? this.theme.hoverIntent : null),
					isOpen: () => this.isOpen,
					contains: (node) => !!this.dialogElement?.contains(node)
				});
			});
			this.#hoverAction = created;
		}
		return this.#hoverAction;
	}

	addChild = (child: PopoverState) => () => {
		this.#children ??= new Registry<PopoverState>();
		return this.#children.add(child);
	};

	/** The element the panel is anchored to, for its writing direction. */
	#anchorElement = (): HTMLElement | null => {
		const reference = this.referenceElement;
		if (reference instanceof HTMLElement) return reference;
		const context = reference?.contextElement;
		return context instanceof HTMLElement ? context : null;
	};
	/** The reading direction logical sides and start/end alignment resolve with. */
	#direction = useDirection(this.#anchorElement);

	#openState: { value: boolean };
	#fallbackId: string;
	#options: Record<PropertyKey, unknown>;

	get id(): string {
		return (this.#options.id as string | undefined) || this.#fallbackId;
	}
	get isOpen(): boolean {
		return this.#openState.value;
	}
	set isOpen(value: boolean) {
		this.#openState.value = value;
	}
	get externalRef() {
		return this.#options.ref as PopoverOptions['externalRef'];
	}
	/** Listboxes align with their field. Custom placement has no side to point from. */
	get #ownArrow() {
		const local = this.#options.arrow as PopoverOptions['arrow'];
		if (this.haspopup === 'listbox' || this.positionPanel) return local ?? false;
		return local ?? this.theme.popover?.arrow ?? false;
	}
	/** A panel that covers its reference has nothing to point at. */
	get arrow() {
		return this.morphs ? false : this.#ownArrow;
	}
	get offset(): number | undefined {
		return (
			(this.#options.offset as number | undefined) ?? (this.morphs ? 0 : arrowGap(this.#ownArrow))
		);
	}
	/** A panel narrower than the reference it grows from would shrink instead. */
	get fitTrigger(): boolean | 'grow' {
		return (
			(this.#options.fitTrigger as boolean | 'grow' | undefined) ?? (this.morphs ? 'grow' : false)
		);
	}
	get motion() {
		return (this.#options.theme as PopoverThemeProps | undefined)?.motion;
	}
	/** What the panel shows, when its owner fetches it apart. */
	#contents: (() => LazyModule<unknown> | undefined) | undefined;
	#load = () => Promise.all([popoverEngine.load(), this.#contents?.()?.load()]);
	/** Whether what the panel shows is here: it never opens empty, to grow a moment later. */
	get contentsLoaded(): boolean {
		return this.#contents?.()?.current !== null;
	}
	get loaded(): boolean {
		return !!popoverEngine.current && this.contentsLoaded;
	}
	/** Whether there is a panel to render: open, closing, or a sheet, whose Dialog stays mounted. */
	get live(): boolean {
		return this.isOpen || this.lifecycle.status !== 'closed' || this.isMobileSheet;
	}
	/** The attributes and attachments given to Popover, for the panel's wrapper. */
	get attachments(): Record<PropertyKey, unknown> {
		const rest: Record<PropertyKey, unknown> = {};
		for (const key of Reflect.ownKeys(this.#options)) {
			if (!PANEL_KEYS.has(key)) rest[key] = this.#options[key];
		}
		return rest;
	}

	constructor(
		options: object,
		openState: { value: boolean },
		fallbackId: string,
		contents?: () => LazyModule<unknown> | undefined
	) {
		super();
		this.#contents = contents;
		attachOptions(this, options);
		this.#options = options as Record<PropertyKey, unknown>;
		this.#openState = openState;
		this.#fallbackId = fallbackId;
		this.lifecycle = useOpenLifecycle({
			isOpen: () => this.isOpen,
			external: () => this.isMobileSheet && this.mobileSheetReady && this.contentsLoaded,
			pending: () => (this.isOpen && !this.loaded ? this.#load() : undefined),
			onAfterOpen: () => this.onAfterOpen?.(this),
			onAfterClose: () => {
				this.#currentSession?.focusScope.restore();
				this.onAfterClose?.(this);
				this.openReason = null;
				this.#setActiveTrigger(null);
				this.#opener = null;
			}
		});
		setContext('popover', this);
		// Layers registered inside the panel (a nested popover, a dialog it opens) sit above this
		// popover's layer, which exists only while it is open.
		provideLayer(() => this.#currentSession?.layer ?? null);
		if (BROWSER) {
			// The parent registers its children whatever their payload type.
			if (this.parent) onMount(this.parent.addChild(this as unknown as PopoverState));
			// Combined `.pre` effect: clears stale open details on external open-state changes, and
			// treats an external open (bound `open` prop / `defaultOpen`) as programmatic so focus
			// returns to whatever had it when it opened.
			$effect.pre(() => {
				const open = this.isOpen;
				if (open) void this.#load();
				untrack(() => {
					if (open) this.#currentSession?.focusScope.reopen();
					if (this.#appliedOpen !== open) this.lastOpenChange = null;
					this.#appliedOpen = open;
					const committed = this.#committed;
					this.#committed = null;
					if (committed !== open && open) {
						this.openReason = 'programmatic';
						this.#opener = focusedElement();
					}
				});
			});
			$effect(() => {
				if (this.morph) void loadMorph();
				untrack(() => {
					if (this.isOpen) return void this.#load();
					popoverEngine.warm();
					this.#contents?.()?.warm();
				});
			});
			onDestroy(() => {
				this.#destroyed = true;
				this.#stopHoverRoot?.();
				this.#stopHoverRoot = null;
				this.#hoverAction = null;
			});
		}
	}

	/**
	 * Whether the open-only machinery is needed: while the popover is open, and until its closing
	 * transition has finished. `PopoverSession` is rendered while this holds.
	 */
	get sessionActive(): boolean {
		return this.loaded && (this.isOpen || this.lifecycle.status !== 'closed');
	}

	/**
	 * Builds what only an open popover needs: its layer, focus scope, safe area, Tab bridge, scroll
	 * lock and focus-out watch, and registers the attached triggers with them. `PopoverSession`
	 * calls it during its initialisation while `sessionActive` holds; everything it creates goes
	 * with that component.
	 */
	openSession = () => {
		const { useFocusScope, useSafeArea, useTabBridge, useScrollLock } = popoverEngine.current!;
		// The mobile sheet delegates to a Dialog, which registers its own layer.
		// An inline panel sits in the flow and is not dismissed by an outside press; Escape still
		// reaches it while it is the top layer.
		const layer = this.theme.layers.register({
			kind: 'popover',
			isOpen: () => this.isOpen && !this.isMobileSheet,
			isModal: () => this.isModal,
			dismissOnEscape: () => this.closeOnEscape,
			dismissOnOutside: () => !this.inline && this.closeOnClickOutside,
			onDismiss: (request) => this.setOpen(false, request),
			state: this,
			// Read here, not from the session component's context, which is this popover's own.
			parent: untrack(this.#parentLayer)
		});
		const isTopLayer = $derived.by(() => {
			const open = this.theme.layers.open;
			const index = open.indexOf(layer);
			if (index < 0) return false;
			return open.slice(index + 1).every(({ state }) => {
				// The shared tooltip surface is known by id, so it counts before its panel has
				// mounted: the scope would otherwise release and re-apply `inert` around the tooltip.
				return (
					state instanceof PopoverState &&
					(`${state.id}-tooltip` === this.theme.tooltipId ||
						!!state.panelElement?.querySelector('[role="tooltip"]'))
				);
			});
		});
		// Non-modal: no Tab containment or `inert`; optional initial focus. Focus goes back when it
		// was inside the panel, or when a trigger opened the popover (Safari does not focus a button
		// on click, so a press and Escape leave focus on <body>). A popover with neither, such as a
		// combobox list, leaves focus alone, even when the control that kept it blurred on purpose.
		// A floating panel is hidden until its first placement lands, and nothing in it can take
		// focus before then, so initial focus waits for that placement.
		const focusScope = useFocusScope({
			isActive: () =>
				this.isOpen &&
				!this.isMobileSheet &&
				isTopLayer &&
				(this.computedMode !== 'floating' || this.placement !== null),
			trap: () => this.isModal,
			inertSiblings: () => this.isModal,
			// A morph covers its trigger: focus left there would be out of sight. A menu or a list
			// takes focus on its own.
			initialFocus: () =>
				this.focusOnOpen ??
				(this.isModal
					? 'first'
					: this.morphs && this.isDialogPopup && this.openReason !== 'hover'
						? 'container'
						: false),
			restoreFocus: () => this.#focusEntered || this.activeTrigger !== null,
			returnTo: () => this.#returnTarget(),
			// Focus that moved on by itself (Tab past the end of the panel) is not taken back, nor
			// focus that a press outside let go of: giving it back would blur and refocus the trigger
			// or input the person just left. A modal popover keeps the page inert, so focus still has
			// nowhere else to go, and a press from assistive technology is not a pointer's.
			focusOnClose: () => (this.#closedByFocusMoving() ? false : this.focusOnClose),
			closeDetails: () => this.lastOpenChange
		});
		// The safe area tracks every open popover (menus ask it whether the pointer is on its way to
		// an open submenu), but leaving it closes only a popover the pointer opened by hovering: one
		// opened by a press, the keyboard or code stays until it is dismissed.
		const safeArea = useSafeArea({
			isActive: () =>
				this.isOpen && this.closeOnMouseLeave && this.children.every((child) => !child.isOpen),
			callback: (event) => {
				if (this.openReason !== 'hover') return;
				this.setOpen(false, { reason: 'trigger-hover', event, interaction: 'mouse' });
			},
			offset: 15,
			debug: () => this.debugSafeArea,
			closeDelay: () => this.closeDelay
		});
		// Every attached trigger counts as inside the layer and anchors the safe area.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- teardown bookkeeping, never rendered
		const triggers = new Map<HTMLElement, Array<(() => void) | void>>();
		const session: PopoverSession = {
			layer,
			focusScope,
			safeArea,
			get isTopLayer() {
				return isTopLayer;
			},
			addTrigger: (node) => {
				if (triggers.has(node)) return;
				triggers.set(node, [layer.node(node), safeArea.anchorReference(node)]);
			},
			removeTrigger: (node) => {
				triggers.get(node)?.forEach((off) => off?.());
				triggers.delete(node);
			}
		};
		untrack(() => {
			for (const node of this.#triggers.keys()) session.addTrigger(node);
			this.#currentSession = session;
			this.#session = session;
		});
		onDestroy(() => {
			for (const node of [...triggers.keys()]) session.removeTrigger(node);
			if (this.#currentSession !== session) return;
			this.#currentSession = null;
			this.#session = null;
		});

		useTabBridge({
			isActive: () => this.tabBridgeActive,
			anchor: this.#bridgeAnchor,
			panel: () => this.panelElement,
			// A trigger inside another popover's panel tabs on within that panel.
			boundary: () => {
				const anchor = this.#bridgeAnchor();
				const parentPanel = this.parent?.panelElement;
				return anchor && parentPanel && parentPanel.contains(anchor) ? parentPanel : undefined;
			},
			// The bridge has already moved focus on; whether that closes the panel is the same
			// `closeOnFocusOut` decision the focus listener below makes.
			onLeave: (event) => {
				if (!this.closesOnFocusOut) return;
				void this.setOpen(false, { reason: 'focus-out', event, interaction: 'keyboard' });
			}
		});
		// Focus that was inside the popover (or on its trigger) moving on closes it. A popover whose
		// panel focus never entered is left to outside presses: Tab, a click or a screen reader's
		// virtual cursor elsewhere on the page only counts once focus has been in the tree. Judged
		// in a microtask, where focus has settled and reactive state is safe to read: `focus()`
		// calls made by a closing popup's teardown dispatch this event in the middle of a flush.
		$effect(() => {
			if (!this.isOpen || !this.closesOnFocusOut) return;
			const doc = this.dialogElement?.ownerDocument;
			if (!doc) return;
			let within = untrack(() => this.#focusInTree(getDeepActiveElement(doc)));
			let scheduled = false;
			return on(doc, 'focusin', (event) => {
				if (scheduled) return;
				scheduled = true;
				queueMicrotask(() => {
					scheduled = false;
					if (!this.isOpen || this.#appliedOpen === false || !this.closesOnFocusOut) return;
					const active = getDeepActiveElement(doc);
					if (!active || active === doc.body) return;
					if (this.#focusInTree(active)) {
						within = true;
						return;
					}
					if (!within) return;
					within = false;
					this.setOpen(false, { reason: 'focus-out', event, interaction: 'keyboard' });
				});
			});
		});

		// A touch-opened popover is non-modal and a finger scrolls the page under it, so it locks
		// scroll only when its panel spans the viewport, where there is nothing left to scroll to.
		let panelSpansViewport = $state(false);
		$effect(() => {
			const panel = this.dialogElement;
			if (!panel || !this.#openedByTouch) {
				panelSpansViewport = false;
				return;
			}
			const measure = () => {
				const view = panel.ownerDocument.defaultView;
				panelSpansViewport =
					!!view && panel.getBoundingClientRect().width >= view.innerWidth - TOUCH_LOCK_MARGIN;
			};
			measure();
			const observer = new ResizeObserver(measure);
			observer.observe(panel);
			return () => observer.disconnect();
		});

		// A hover-opened popover is a preview the pointer can leave: the page keeps scrolling.
		useScrollLock({
			isActive: () =>
				this.lockScroll &&
				!this.inline &&
				!this.isMobileSheet &&
				!this.parent &&
				this.isOpen &&
				this.openReason !== 'hover' &&
				(!this.#openedByTouch || panelSpansViewport)
		});

		// The point the pointer was at belongs to one opening: a later keyboard open must not reuse it.
		$effect(() => {
			if (!this.isOpen) return;
			return () => {
				this.#anchorOffset = null;
			};
		});

		// The trigger (or `ref` element) reports the side its placed panel sits on, so a theme can
		// flatten the corner the panel attaches to.
		$effect(() => {
			const anchor = this.referenceElement;
			if (!(anchor instanceof HTMLElement)) return;
			const { 'data-popup-side': side } = popupSideAttributes(this.placement?.side);
			claimPopupSide(anchor, this, side ?? null);
			return () => claimPopupSide(anchor, this, null);
		});

		// The element the panel is anchored to (the trigger that opened it, or the `ref` element)
		// carries `data-popup-open` while it is open. Claimed like the side: a menu and its tooltip
		// share a trigger, and the tooltip closing leaves the menu's hook in place.
		$effect(() => {
			const anchor = this.referenceElement;
			if (!(anchor instanceof HTMLElement)) return;
			claimPopupOpen(anchor, this, this.isOpen);
			return () => claimPopupOpen(anchor, this, false);
		});

		// The panel's open state and transition phase, written from here rather than only by the
		// template: Svelte pauses the effects of a block while its out-transition plays, so the
		// panel's own attributes would stay `data-open` until it is gone. The session lives until
		// the exit ends, so `data-closed` and `data-exiting` reach the closing panel.
		$effect(() => {
			const panel = this.panelElement;
			if (!panel) return;
			applyStateAttributes(panel, {
				...openStateAttributes(this.isOpen),
				...transitionStatusAttributes(this.lifecycle.status)
			});
		});

		// The morph follows the open state; its first run starts with the panel's placement. Last, so
		// the reference it goes back to has dropped the attributes it carried while open.
		$effect(() => {
			const open = this.isOpen;
			const reference = this.referenceElement;
			untrack(() => {
				const morph = this.#morph;
				if (!morph) return;
				const anchor = reference instanceof HTMLElement ? reference : null;
				const changed = open !== this.#morphedOpen;
				this.#morphedOpen = open;
				if (!open) {
					if (changed) morph.close(anchor, this.computedTransition.out);
				} else if (anchor && changed) morph.open(anchor, this.computedTransition.in);
				else if (anchor) morph.anchor(anchor);
			});
		});
	};

	/** Toggles the popover. A press on the trigger of a popover the pointer opened by hovering pins it open instead. */
	toggle = (input?: PopoverOpenChangeInput) => {
		const details = this.#details(input);
		if (this.isOpen && details.reason === 'trigger-press') {
			const anchor = this.triggerReference;
			if (this.openReason === 'hover') {
				// Hovered open, then pressed: the press keeps it open and makes it stay.
				this.#openRequests += 1;
				this.openReason = openReasonOf(details);
				return;
			}
			if (
				details.trigger &&
				anchor &&
				details.trigger !== anchor &&
				this.#triggers.has(details.trigger)
			) {
				// Another trigger of the same popover: the panel moves to it and stays open.
				this.#openRequests += 1;
				this.#setActiveTrigger(details.trigger);
				this.#opener = triggerFocusTarget(details.trigger, details.event);
				return;
			}
		}
		this.setOpen(!this.isOpen, details);
	};
	open = (input?: PopoverOpenChangeInput) => {
		this.setOpen(true, input);
	};

	/** Closes the popover. Returns `false` when `onOpenChange` cancelled the change. */
	close = (input?: PopoverOpenChangeInput): boolean => this.setOpen(false, input);

	/** Calls to `setOpen`, direct or through `open`, `close` and `toggle`, unchanged state included. */
	#openRequests = 0;
	#destroyed = false;
	/** The open state `setOpen` last wrote, until the effect that sees it has run. */
	#committed: boolean | null = null;
	#closedByFocusMoving() {
		const change = this.lastOpenChange;
		if (change?.reason === 'focus-out') return true;
		if (change?.reason !== 'outside-press' || this.isModal) return false;
		return (
			change.interaction === 'mouse' ||
			change.interaction === 'touch' ||
			change.interaction === 'pen'
		);
	}

	/** Where focus returns when the popover closes; see `#returnTarget`. */
	#opener: HTMLElement | null = null;
	/** Whether focus has been inside the mounted panel. */
	#focusEntered = false;

	// Triggers: every element attached through `reference` (or `trigger`), with the order they
	// attached in. Plain fields, not `$state`: detach teardowns compare against them, and a
	// `$state` read in teardown can return the value from before the change that triggered it.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- teardown bookkeeping, never rendered
	readonly #triggers = new Map<HTMLElement, number>();
	#triggerSequence = 0;
	/** Triggers attached during the current flush: a re-rendered trigger's replacement. */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- teardown bookkeeping, never rendered
	readonly #recentTriggers = new Set<HTMLElement>();
	#latestTriggerNode: HTMLElement | null = null;
	#activeTriggerNode: HTMLElement | null = null;
	#hoveredTrigger: HTMLElement | null = null;
	/** The press dispatching right now on a trigger, so `toggle()` from its handler knows it. */
	#press: TriggerPress | null = null;
	/** The pointer type of the last press on a trigger, for clicks that do not carry one. */
	#pointerType: string | null = null;

	#setActiveTrigger(node: HTMLElement | null) {
		this.#activeTriggerNode = node;
		this.activeTrigger = node;
	}

	#setLatestTrigger(node: HTMLElement | null) {
		this.#latestTriggerNode = node;
		this.#latestTrigger = node;
	}

	/** Whether the panel still has an anchor in the document: a trigger, else the `ref` prop. */
	#hasAnchor = () => {
		const anchor = this.#activeTriggerNode ?? this.#latestTriggerNode ?? this.externalRef;
		if (!anchor) return false;
		// A floating-ui virtual element (a cursor point) has no DOM presence to lose.
		return !(anchor instanceof Element) || anchor.isConnected;
	};

	/**
	 * Closes an open popover whose anchor left the document, so `onOpenChange` reports it with
	 * `reason: 'trigger-unmount'`. Skipped while the component itself is being destroyed.
	 */
	#closeIfAnchorLost = () => {
		if (this.#destroyed || !this.isOpen || this.#hasAnchor()) return;
		this.setOpen(false, { reason: 'trigger-unmount' });
	};

	/**
	 * Focus goes back to the trigger that opened the popover (or the control pressed inside it),
	 * and after a programmatic open to the element that had focus when it opened. `null` lets the
	 * focus scope use the element focused when the panel mounted.
	 */
	#returnTarget = (): HTMLElement | null => {
		if (this.#opener?.isConnected) return this.#opener;
		if (this.openReason === 'programmatic' || this.openReason === null) return null;
		const trigger = this.activeTrigger ?? this.triggerReference;
		return trigger ? triggerFocusTarget(trigger) : null;
	};

	/**
	 * The control Tab starts from and returns to: the one that opened the popover, else the focusable
	 * part of the trigger. `null` without a registered trigger (a popover anchored to a `ref`), and
	 * for a text field (a date or color input): Tab there moves on to the next field of a form.
	 */
	#bridgeAnchor = (): HTMLElement | null => {
		const trigger = this.triggerReference;
		if (!trigger || !this.#triggers.has(trigger)) return null;
		const anchor =
			this.openReason !== 'programmatic' && this.#opener?.isConnected
				? this.#opener
				: triggerFocusTarget(trigger);
		return anchor && !isTextField(anchor) ? anchor : null;
	};

	/**
	 * Whether `target` belongs to this popover: its panel, a trigger, the `ref` element, or a popup
	 * opened from any of them (a nested popover, a dialog the panel opened).
	 */
	#focusInTree = (target: Node | null): boolean => {
		if (!target) return false;
		const external = this.externalRef;
		if (external instanceof Node && composedContains(external, target)) return true;
		const own = this.layer;
		if (own && [...own.nodes].some((node) => composedContains(node, target))) return true;
		return this.#focusInPanel(target);
	};

	/**
	 * Whether `target` is in the panel or in a popup opened from this popover. Unlike
	 * `#focusInTree`, a trigger does not count: it may be a text field with a list under it.
	 */
	#focusInPanel = (target: Node): boolean => {
		// Without a layer (closed) nothing opened from the popover is showing.
		const own = this.layer;
		if (!own) return false;
		if (this.dialogElement && composedContains(this.dialogElement, target)) return true;
		const open = this.theme.layers.open;
		const above = open.indexOf(own);
		return open.some((layer, index) => {
			if (layer === own) return false;
			// A modal layer opened above this popover (a Dialog or confirmation the panel's content
			// opened, rendered elsewhere) holds focus while the popover waits underneath it.
			let within = layer.isModal && above >= 0 && index > above;
			for (let parent = layer.parent; parent && !within; parent = parent.parent)
				within = parent === own;
			return within && [...layer.nodes].some((node) => composedContains(node, target));
		});
	};

	/** The details for a request, filled in from the trigger press it happens during. */
	#details = (input?: PopoverOpenChangeInput): OpenChangeDetails => {
		if (isOpenChangeDetails(input)) return input;
		const event = input instanceof Event ? input : input?.event;
		const press = this.#press && (!event || event === this.#press.event) ? this.#press : null;
		const fallback: OpenChangeInit = press
			? {
					reason: press.reason,
					event: press.event,
					trigger: press.node,
					interaction: getInteractionType(press.event, this.#pointerType)
				}
			: { interaction: getInteractionType(event, this.#pointerType) };
		return resolveOpenChangeDetails(input, fallback);
	};

	/**
	 * Requests an open-state change. `onOpenChange(nextOpen, details)` runs first; when it calls
	 * `details.cancel()` nothing changes. Returns `false` when the change was cancelled.
	 */
	setOpen = (nextOpen: boolean, input?: PopoverOpenChangeInput): boolean => {
		this.#openRequests += 1;
		if (this.isOpen === nextOpen) {
			if (!nextOpen) {
				// Cancel any pending hover-open delay even while still closed so an explicit
				// close() (e.g. a sibling submenu opening) cannot be overturned milliseconds later.
				this.#hoverAction?.cancel();
			} else if (this.openReason === 'hover') {
				// A press on the trigger of a popover the pointer opened by hovering pins it open, the
				// same as `toggle()` does: a menu's submenu trigger opens its submenu with `open()`.
				const pressed = this.#details(input);
				if (pressed.reason === 'trigger-press') this.openReason = openReasonOf(pressed);
			}
			return true;
		}
		const details = this.#details(input);
		// A gesture a non-dismissible popover refuses is not a change request: `onOpenChange` does
		// not hear of it, only `onDismissAttempt`.
		if (refuseDismissal(nextOpen, details, this.dismissible, this.onDismissAttempt)) return false;
		if (!requestOpenChange(this.onOpenChange, nextOpen, details)) return false;
		// A hover open still waiting on its delay belongs to the state before this change: left
		// pending, it would reopen a popover the user just closed by click or Escape.
		this.#hoverAction?.cancel();
		if (nextOpen) {
			const trigger =
				details.trigger && this.#triggers.has(details.trigger) ? details.trigger : null;
			this.#setActiveTrigger(trigger);
			this.openReason = openReasonOf(details);
			this.#opener =
				this.openReason === 'programmatic'
					? focusedElement()
					: trigger
						? triggerFocusTarget(trigger, details.event)
						: null;
		}
		this.lastOpenChange = details;
		this.#appliedOpen = nextOpen;
		this.#committed = nextOpen;
		this.isOpen = nextOpen;
		return true;
	};

	/**
	 * Points the panel's motion at the side facing the reference, for the resolved placement: the
	 * scale origin and the exit follow every placement (a flip included), the entrance only the
	 * placement made before it plays.
	 */
	applyDirectedTransition = (
		placement: Placement,
		{ direction = 'ltr', intro = true }: { direction?: PanelDirection; intro?: boolean } = {}
	) => {
		const engine = popoverEngine.current!;
		const motion = engine.directedMotion(
			placement,
			direction,
			this.morphs ? engine.MORPH_DISTANCE : undefined
		);
		this.transformOrigin = motion.transformOrigin;
		if (intro) engine.applyDirectedOffset(this.computedTransition.in, motion);
		engine.applyDirectedOffset(this.computedTransition.out, motion);
	};

	/** Records a placement, reassigning only what changed so styling hooks don't churn on scroll. */
	#setPlacement = ({ side, align, anchorHidden }: PopoverPlacementState) => {
		const current = this.placement;
		if (current?.side === side && current.align === align && current.anchorHidden === anchorHidden)
			return;
		this.placement = { side, align, anchorHidden };
	};

	/**
	 * Where the pointer last was over the trigger while the popover was closed, in viewport
	 * coordinates. Frozen while open: `anchorTo: 'line'` anchors to the line under it.
	 */
	#anchorOffset: { reference: HTMLElement | VirtualElement; dx: number; dy: number } | null = null;

	/**
	 * The captured point resolved against where its reference is now: held as an offset from the
	 * reference's box, it stays on the same line when the page or a scroll ancestor scrolls.
	 */
	#anchorPoint = () => {
		const offset = this.#anchorOffset;
		if (!offset) return null;
		const rect = offset.reference.getBoundingClientRect();
		return { x: rect.left + offset.dx, y: rect.top + offset.dy };
	};

	// floating-ui placement lives in `popover.position.ts`. Its inputs are read when a placement
	// runs: the mount placement runs inside the `dialog` attachment, so a change to any of them
	// re-places an open panel.
	#ownPositioner: PanelPositioner | null = null;
	get #positioner() {
		return (this.#ownPositioner ??= this.#createPositioner());
	}
	#createPositioner = () =>
		popoverEngine.current!.createPanelPositioner({
			reference: () => this.referenceElement,
			// Inline panels and mobile sheets are laid out by the document, never by floating-ui.
			floating: () => !this.inline && !this.isMobileSheet,
			// Untracked: floating-ui runs its first observed update synchronously inside the panel
			// attachment, which would otherwise re-run (and re-mount the placement) when the opening
			// transition ends. The catch-up placement in `dialog` covers that moment instead.
			settled: () => untrack(() => this.lifecycle.status === 'open'),
			placement: () => this.computedPosition,
			offset: () => this.offset,
			fitTrigger: () => this.fitTrigger,
			positionPanel: () => this.positionPanel,
			direction: this.#direction,
			collisionBoundary: () => this.collisionBoundary,
			shiftBoundary: () => this.shiftBoundary,
			fallbackAxisSide: () => this.fallbackAxisSide,
			anchorTo: () => this.anchorTo,
			anchorPoint: this.#anchorPoint,
			arrow: () => (this.arrow && this.computedMode === 'floating' ? this.arrowElement : null),
			setMinWidth: (width) => {
				this.triggerWidth = width;
			},
			// `positionPanel` places synchronously, inside the panel attachment: nothing read here may
			// become one of its dependencies.
			onPlace: ({ panel, placement, side, align, anchorHidden, direction, mount }) =>
				untrack(() => {
					this.#setPlacement({ side, align, anchorHidden });
					this.safeArea.updateAreas();
					if (placement && this.directedTransition) {
						this.applyDirectedTransition(placement, {
							direction,
							intro: mount && this.lifecycle.status !== 'open'
						});
					}
					if (mount) this.#startMorph(panel);
				}),
			cover: () => this.morphs,
			// The on-screen keyboard hides a reference as scrolling does: it covers it, or shrinks the
			// scroll container around it. Hiding the panel then would take the field being typed in
			// away, and the keyboard with it.
			staysShown: () => {
				const active = getDeepActiveElement(this.dialogElement?.ownerDocument ?? document);
				return isTextField(active) && this.#focusInPanel(active);
			}
		});

	/** Places the floating panel against its reference once; see `PanelPositioner.place`. */
	place = (node: HTMLElement, mount = false) => this.#positioner.place(node, mount);

	/** Attachment for the positioning wrapper (`<dialog>`, or a `<div>` for a non-dialog popup). */
	dialog = (node: HTMLElement) => {
		this.dialogElement = node;
		if (this.inline) {
			// No portal, no fixed placement: the wrapper stays where the component is rendered.
			this.triggerWidth = null;
			popoverEngine.current?.releasePanelPosition(node, true);
			return () => {
				this.dialogElement = null;
			};
		}
		if (this.isMobileSheet) {
			this.triggerWidth = null;
			popoverEngine.current?.releasePanelPosition(node, false);
			return () => {
				this.dialogElement = null;
			};
		}

		const reference = this.referenceElement;
		// The anchor can go while the panel's outro still runs (its trigger unmounted): the panel
		// keeps its last place, since floating-ui cannot observe a missing reference.
		if (!reference) {
			return () => {
				this.dialogElement = null;
				queueMicrotask(this.#closeIfAnchorLost);
			};
		}
		// A reference that leaves the document closes the popover instead of being placed.
		const cleanup = this.#positioner.track(node, reference, this.#closeIfAnchorLost);
		// Changes observed during the opening transition are not placed; catch up once it ends,
		// so content that resized while opening doesn't leave the panel misplaced.
		$effect(() => {
			if (this.lifecycle.status === 'open') untrack(() => void this.place(node));
		});
		return () => {
			cleanup();
			this.dialogElement = null;
			// Forget the placement once the panel is gone, not when it is only placed again (a new
			// `position`), so the styling hooks and the focus gate don't flicker in between.
			queueMicrotask(() => {
				if (!this.dialogElement) this.placement = null;
			});
			// The panel also leaves when its `ref` anchor does (`bind:this` resets it to null),
			// and without an outro that happens before the positioner's observers can report the
			// detached node: judge the anchor once the flush settles, so the popover closes
			// instead of staying open and reappearing when the anchor returns. A no-op when the
			// popover closed or was destroyed, or when another anchor took over.
			queueMicrotask(this.#closeIfAnchorLost);
		};
	};
	panel = (node: HTMLElement) => {
		return untrack(() => {
			const cleanups: Array<(() => void) | null | void> = [];
			this.panelElement = node;
			cleanups.push(() => {
				if (this.panelElement === node) this.panelElement = null;
				this.#morph?.release();
				this.#morph = null;
				this.#morphedOpen = true;
			});
			this.#focusEntered = node.contains(node.ownerDocument.activeElement);
			cleanups.push(
				on(node, 'focusin', () => {
					this.#focusEntered = true;
				})
			);
			// The session exists whenever the panel does: it is rendered first, while open or closing.
			const session = this.#currentSession;
			if (session) {
				cleanups.push(session.layer.node(node));
				cleanups.push(session.focusScope.attachment(node));
				// Svelte makes an element `inert` as soon as its outro starts, so the engine blurs
				// whatever had focus inside the closing panel at its next rendering update, and focus
				// sat on <body> until the transition ended and the after-close restore ran (a MenuBar
				// menu closed with Escape lost it for some ten frames). That blur, which goes nowhere,
				// restores focus at once, before the frame is painted. Restoring earlier, as the close
				// begins, would take focus from a popover opening in the same step (the next menu of
				// a MenuBar) and hand it to this one's trigger. The scope restores once per open, so
				// the after-close call is then a no-op.
				cleanups.push(
					on(node, 'focusout', (event) => {
						if (!this.isOpen && event.relatedTarget === null) session.focusScope.restore();
					})
				);
				cleanups.push(session.safeArea.floatingReference(node));
			}
			if (!this.isDialogPopup) cleanups.push(this.#labelPopupOwner(node));
			cleanups.push(this.#trackModality(node));
			return () => {
				cleanups.forEach((cleanup) => cleanup?.());
			};
		});
	};

	/**
	 * Writes `data-modality` on the panel: `keyboard` after a key pressed while focus is in the
	 * popover's tree (the panel, a trigger, a combobox input), `pointer` after a press or a real
	 * move of the pointer over the panel. `:focus-visible` never matches an option under virtual
	 * focus (`aria-activedescendant`), so this is what lets a theme show a keyboard ring on the
	 * `data-highlighted` row only while the keyboard drives the list. Written on the element, not
	 * through state: the input modality changes on every key and move, and nothing re-renders.
	 */
	#trackModality = (panel: HTMLElement) => {
		const write = (modality: Modality) => {
			if (panel.getAttribute('data-modality') !== modality)
				panel.setAttribute('data-modality', modality);
		};
		const doc = panel.ownerDocument;
		// The change that opened it says how, when it carries an input; else the page's last input.
		const interaction = this.lastOpenChange?.interaction;
		write(
			interaction === 'keyboard'
				? 'keyboard'
				: interaction && interaction !== 'programmatic'
					? 'pointer'
					: (pageInput.get(doc)?.modality ?? 'pointer')
		);
		const onKeyDown = (event: KeyboardEvent) => {
			if (isModifierKey(event)) return;
			const origin = event.composedPath()[0] ?? event.target;
			if (origin instanceof Node && (composedContains(panel, origin) || this.#focusInTree(origin)))
				write('keyboard');
		};
		// Only a move that goes somewhere (the page's listener, which runs first, measured it):
		// content scrolled under a resting pointer is not the pointer taking over.
		const onPointerMove = () => {
			if (pageInput.get(doc)?.moved ?? true) write('pointer');
		};
		const offs = [
			on(doc, 'keydown', onKeyDown, { capture: true }),
			on(panel, 'pointerdown', () => write('pointer')),
			on(panel, 'pointermove', onPointerMove)
		];
		return () => {
			offs.forEach((off) => off());
			panel.removeAttribute('data-modality');
		};
	};

	/**
	 * A menu, listbox, tree or grid popup: its trigger's `aria-controls` points at the element
	 * carrying that role (not the wrapper), and that element is labelled by the trigger unless it
	 * has a name of its own. Ids it has to create are removed again when the panel goes.
	 */
	#labelPopupOwner = (panel: HTMLElement) => {
		const haspopup = this.haspopup ?? 'dialog';
		const role = haspopup === true ? 'menu' : POPUP_ROLE[haspopup as keyof typeof POPUP_ROLE];
		const added: Array<[Element, string]> = [];
		const created = (element: Element, name: string) =>
			added.some(([e, n]) => e === element && n === name);
		// Never replaces an attribute the consumer wrote; one this code wrote may be rewritten.
		const set = (element: Element, name: string, value: string) => {
			if (element.hasAttribute(name) && !created(element, name)) return;
			if (!created(element, name)) added.push([element, name]);
			element.setAttribute(name, value);
		};
		const unset = (element: Element, name: string) => {
			if (!created(element, name)) return;
			element.removeAttribute(name);
			added.splice(
				added.findIndex(([e, n]) => e === element && n === name),
				1
			);
		};
		let owner: Element | null = null;
		// Named by the consumer: `label` / `labelledBy` win over the trigger. Read reactively, so a
		// name that changes while the popover is open reaches the role owner.
		const name = () => {
			// Read before the owner check, so the effect tracks them while no owner exists yet.
			const { label, labelledBy } = this;
			if (!owner) return;
			unset(owner, 'aria-label');
			unset(owner, 'aria-labelledby');
			if (labelledBy) set(owner, 'aria-labelledby', labelledBy);
			if (label) set(owner, 'aria-label', label);
			const trigger = this.triggerReference;
			if (trigger && !owner.hasAttribute('aria-label') && !owner.hasAttribute('aria-labelledby')) {
				set(trigger, 'id', `${this.id}-trigger`);
				set(owner, 'aria-labelledby', trigger.id);
			}
		};
		const resolve = () => {
			const next = panel.querySelector(`[role="${role}"]`);
			if (next === owner) return;
			if (owner) for (const attribute of ['aria-label', 'aria-labelledby']) unset(owner, attribute);
			owner = next;
			if (!owner) {
				this.#popupOwnerId = null;
				return;
			}
			set(owner, 'id', `${this.id}-${role}`);
			this.#popupOwnerId = owner.id;
			name();
		};
		$effect(name);
		queueMicrotask(resolve);
		const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(resolve);
		observer?.observe(panel, { childList: true, subtree: true });
		return () => {
			observer?.disconnect();
			for (const [element, name] of added.splice(0)) element.removeAttribute(name);
			this.#popupOwnerId = null;
		};
	};

	/** Remembers a press on a trigger until its event has dispatched. */
	#notePress = (node: HTMLElement, event: Event, reason: OpenChangeReason) => {
		const press = { node, event, reason };
		this.#press = press;
		setTimeout(() => {
			if (this.#press === press) this.#press = null;
		});
	};

	reference = (node: HTMLElement) => {
		// Keep the trigger's ARIA in sync whichever way it was rendered (snippet or Button). With
		// several triggers, only the one the panel is anchored to reads as expanded. Closed, they all
		// read the same: the anchor is not read then, so attaching a trigger (a row of a long list
		// sharing one popover) does not rewrite every other trigger's attributes.
		$effect(() => {
			const props = this.triggerProps;
			const anchored =
				!props.expanded || this.triggerReference === node || this.triggerReference === null;
			writePopupAria(node, {
				...props,
				expanded: props.expanded && anchored,
				controls: anchored ? props.controls : undefined
			});
		});
		// Read `openOnHover` outside `untrack` so a trigger that starts disabled (and therefore
		// has `openOnHover = false`) attaches hover listeners once it becomes enabled.
		const hover = this.openOnHover;
		return untrack(() => {
			watchPageInput(node.ownerDocument);
			this.#triggers.set(node, ++this.#triggerSequence);
			this.#recentTriggers.add(node);
			queueMicrotask(() => this.#recentTriggers.delete(node));
			this.#setLatestTrigger(node);

			// Gather all cleanup callbacks
			const cleanups: Array<(() => void) | null | void> = [];
			// Inside the layer and anchoring the safe area while open; see `openSession`.
			this.#currentSession?.addTrigger(node);
			cleanups.push(() => this.#currentSession?.removeTrigger(node));
			if (hover) {
				// Before the hover action's own listener, which may open at once (no delay).
				cleanups.push(
					on(node, 'mouseenter', () => {
						this.#hoveredTrigger = node;
					})
				);
				cleanups.push(this.#getHoverAction().reference?.(node));
			} else {
				// Keep shared pointer coordinates current so a hover submenu that opens from this
				// trigger knows whether the pointer is resting under it.
				cleanups.push(trackPointer());
			}
			// Capture phase: these run before the element's own (delegated) handlers, so a
			// `popover.toggle()` called from `onclick` knows the press it belongs to.
			cleanups.push(
				on(
					node,
					'pointerdown',
					(event) => {
						this.#pointerType = event.pointerType;
					},
					{ capture: true }
				)
			);
			const notePress = (event: Event) => this.#notePress(node, event, 'trigger-press');
			const noteKey = (event: KeyboardEvent) => {
				if (event.key === 'Enter' || event.key === ' ')
					this.#notePress(node, event, 'trigger-press');
				else if (event.key === 'ArrowDown' || event.key === 'ArrowUp')
					this.#notePress(node, event, 'list-navigation');
			};
			node.addEventListener('click', notePress, true);
			node.addEventListener('keydown', noteKey, true);
			cleanups.push(() => {
				node.removeEventListener('click', notePress, true);
				node.removeEventListener('keydown', noteKey, true);
			});
			cleanups.push(this.#trackAnchorPoint(node));

			// Return combined cleanup function
			return () => {
				cleanups.forEach((cleanup) => cleanup?.());
				this.#triggers.delete(node);
				this.#recentTriggers.delete(node);
				if (this.#hoveredTrigger === node) this.#hoveredTrigger = null;
				const wasActive = this.#activeTriggerNode === node;
				const wasAnchor =
					wasActive || (!this.#activeTriggerNode && this.#latestTriggerNode === node);
				if (wasActive) this.#setActiveTrigger(null);
				if (this.#latestTriggerNode === node) this.#setLatestTrigger(this.#newestTrigger());
				if (!wasAnchor) return;
				// A trigger re-rendered as a new element (a re-rendered snippet, a responsive
				// branch) attaches in the same flush: the panel moves to it. Only a trigger that
				// is gone for good closes the popover instead of leaving it on a detached node.
				const sequence = this.#triggerSequence;
				const replacements = [...this.#recentTriggers];
				queueMicrotask(() => {
					if (this.#destroyed || !this.isOpen) return;
					const successor = [...replacements, ...this.#triggersAfter(sequence)].find(
						(candidate) => this.#triggers.has(candidate) && candidate.isConnected
					);
					if (successor) {
						if (wasActive) this.#setActiveTrigger(successor);
						return;
					}
					// The trigger that opened it is gone: another trigger does not inherit it.
					if (wasActive && !this.externalRef) {
						this.setOpen(false, { reason: 'trigger-unmount' });
						return;
					}
					this.#closeIfAnchorLost();
				});
			};
		});
	};

	#newestTrigger(): HTMLElement | null {
		let newest: HTMLElement | null = null;
		let newestSequence = -1;
		for (const [node, sequence] of this.#triggers) {
			if (sequence > newestSequence) [newest, newestSequence] = [node, sequence];
		}
		return newest;
	}

	#triggersAfter(sequence: number): HTMLElement[] {
		return [...this.#triggers].filter(([, at]) => at > sequence).map(([node]) => node);
	}

	/**
	 * Follows the pointer over the trigger while the popover is closed, so an open anchored to a
	 * line (`anchorTo: 'line'`) uses the line the pointer was on; the point stays put while open.
	 */
	#trackAnchorPoint = (node: HTMLElement) => {
		const follow = (event: PointerEvent) => {
			const reference = this.referenceElement;
			if (this.isOpen || !reference) return;
			const rect = reference.getBoundingClientRect();
			this.#anchorOffset = {
				reference,
				dx: event.clientX - rect.left,
				dy: event.clientY - rect.top
			};
		};
		// A finger lifts (pointerleave) before the click that opens the popover: keep its point.
		const forget = (event: PointerEvent) => {
			if (!this.isOpen && event.pointerType !== 'touch') this.#anchorOffset = null;
		};
		// A keyboard open has no pointer: it takes the first or last line, not a stale hover point.
		const forgetOnKey = () => {
			if (!this.isOpen) this.#anchorOffset = null;
		};
		node.addEventListener('pointerenter', follow);
		node.addEventListener('pointermove', follow);
		node.addEventListener('pointerdown', follow);
		node.addEventListener('pointerleave', forget);
		node.addEventListener('keydown', forgetOnKey);
		return () => {
			node.removeEventListener('pointerenter', follow);
			node.removeEventListener('pointermove', follow);
			node.removeEventListener('pointerdown', follow);
			node.removeEventListener('pointerleave', forget);
			node.removeEventListener('keydown', forgetOnKey);
		};
	};
	/** Attachment for the arrow element inside the panel; see the `arrow` prop. */
	arrowRef = (node: HTMLElement) => {
		this.arrowElement = node;
		return () => {
			if (this.arrowElement === node) this.arrowElement = null;
		};
	};

	/** Payload getters of the triggers made with `triggerFor`. */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- teardown bookkeeping; `#payloadVersion` carries the reactivity
	readonly #payloads = new Map<HTMLElement, () => Payload>();
	#payloadVersion = $state(0);
	/**
	 * The payload of the trigger the panel is anchored to: the one that opened it, else the most
	 * recently attached. `undefined` for a trigger made without one. Several triggers share this one
	 * popup, so a list of rows needs a single popover, not one per row.
	 */
	payload: Payload | undefined = $derived.by(() => {
		void this.#payloadVersion;
		const trigger = this.triggerReference;
		return trigger ? this.#payloads.get(trigger)?.() : undefined;
	});

	/**
	 * A complete trigger (see `trigger`) that carries data for the panel: read it back as
	 * `popover.payload` while this trigger is the one the panel is anchored to. Pass a getter, so
	 * the payload follows its source without re-attaching the trigger:
	 * `{@attach popover.triggerFor(() => row)}`.
	 */
	triggerFor(payload: () => Payload): Attachment<HTMLElement> {
		return (node) => {
			const attached = this.trigger(node);
			untrack(() => {
				this.#payloads.set(node, payload);
				this.#payloadVersion += 1;
			});
			return () => {
				attached?.();
				untrack(() => {
					if (this.#payloads.get(node) !== payload) return;
					this.#payloads.delete(node);
					this.#payloadVersion += 1;
				});
			};
		};
	}

	/**
	 * Makes any element a complete trigger: it anchors the panel (as `reference` does), toggles
	 * it on click when `openOnClick` allows, and keeps `aria-expanded` and friends in sync.
	 * An element that is not already a control also gets `role="button"`, `tabindex="0"` and
	 * Enter/Space activation, so a card or an avatar opens the panel from the keyboard too.
	 * The element's own handler runs first: calling `event.preventDefault()` there, or opening,
	 * closing or toggling the popover itself, stops the default toggle.
	 */
	trigger = (node: HTMLElement) => {
		const offActivation = triggerActivation(node, {
			enabled: () => this.openOnClick,
			requests: () => this.#openRequests,
			activate: (event) => this.toggle({ reason: 'trigger-press', event, trigger: node })
		});
		const offReference = this.reference(node);
		return () => {
			offActivation();
			offReference?.();
		};
	};
}

/**
 * The state behind the `PopoverApi` a Popover hands its snippets and callbacks. For library
 * components that drive a popover's internals (menus, hover cards); consumers get the narrow API.
 */
export const popoverInternals = <Payload = unknown>(
	popover: PopoverApi<Payload>
): PopoverState<Payload> => popover as PopoverState<Payload>;

export const usePopoverContext = () => {
	const hasPopover = hasContext('popover');
	if (!hasPopover) {
		return null;
	}
	return getContext<PopoverState>('popover');
};
