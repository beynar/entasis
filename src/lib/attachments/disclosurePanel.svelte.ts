import { getContext, tick, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { ThemeState } from '$lib/components/Theme/theme.state.svelte.js';
import { defaultMotionTokens } from '$lib/tailwind/scales.js';
import { easingBezierStrings } from '$lib/transitions/easingFunctions.js';
import type { BaseTransitionParams } from '$lib/transitions/transition.js';
import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
import {
	openStateAttributes,
	transitionStatusAttributes,
	type OpenStateAttributes,
	type OpenTransitionStatus,
	type TransitionStatusAttributes
} from '$lib/utils/stateAttributes.js';

export const DISCLOSURE_PANEL_HEIGHT_VARIABLE = '--disclosure-panel-height';

export type DisclosurePanelMotion = { in?: BaseTransitionParams; out?: BaseTransitionParams };

export type DisclosurePanelOptions = {
	open: () => boolean;
	hiddenUntilFound?: () => boolean | undefined;
	keepMounted?: () => boolean | undefined;
	motion?: () => DisclosurePanelMotion | undefined;
	onBeforeMatch?: (event: Event) => void;
	onAfterOpen?: () => void;
	onAfterClose?: () => void;
};

export type DisclosurePanelAttributes = OpenStateAttributes &
	TransitionStatusAttributes & { hidden: true | 'until-found' | undefined };

const BOX_PROPS = [
	'height',
	'paddingTop',
	'paddingBottom',
	'borderTopWidth',
	'borderBottomWidth',
	'marginTop',
	'marginBottom'
] as const;
type Box = Record<(typeof BOX_PROPS)[number], string>;

const COLLAPSED = Object.fromEntries(BOX_PROPS.map((k) => [k, '0px'])) as Box;

const readBox = (el: HTMLElement): Box => {
	const s = getComputedStyle(el);
	return Object.fromEntries(BOX_PROPS.map((k) => [k, s[k]?.endsWith('px') ? s[k] : '0px'])) as Box;
};

const overrideStyle = (el: HTMLElement, prop: string, val: string) => {
	const prev = el.style.getPropertyValue(prop);
	const prio = el.style.getPropertyPriority(prop);
	el.style.setProperty(prop, val);
	return () =>
		prev === '' ? el.style.removeProperty(prop) : el.style.setProperty(prop, prev, prio);
};

/**
 * Panels that change together start together: each step runs for all of them before the next one,
 * so their sizes are read in one layout. Started one after the other, every read would come right
 * after the previous panel's write, and lay the whole page out again for each panel.
 */
let starting: Generator<void, void, void>[] | null = null;

const startTogether = (steps: Generator<void, void, void>) => {
	if (starting) {
		starting.push(steps);
		return;
	}
	starting = [steps];
	queueMicrotask(() => {
		let running = starting ?? [];
		starting = null;
		while (running.length) running = running.filter((panel) => !panel.next().done);
	});
};

export class DisclosurePanel {
	readonly #opts: DisclosurePanelOptions;
	readonly #theme: ThemeState | undefined;
	#status = $state<OpenTransitionStatus>('closed');
	#el: HTMLElement | null = null;
	#target: boolean;
	#pending: 'open' | 'close' | null = null;
	#anim: Animation | null = null;
	#animId = 0;
	/** Numbers the start under way; whatever replaces or settles it changes the number. */
	#startId = 0;
	#lingering: Animation | null = null;
	#restoreOverflow: (() => void) | null = null;
	#skipOpen = false;
	#revealTimeout: ReturnType<typeof setTimeout> | undefined;
	#revealFrame: number | undefined;

	constructor(options: DisclosurePanelOptions) {
		this.#opts = options;
		this.#theme = getContext<ThemeState | undefined>('entasisTheme');
		const open = untrack(() => !!options.open());
		this.#target = open;
		this.#status = open ? 'open' : 'closed';
		$effect(() => {
			const next = !!options.open();
			untrack(() => {
				if (next === this.#target) return;
				this.#target = next;
				this.#pending = next ? 'open' : 'close';
				this.#status = next ? 'entering' : 'exiting';
				this.#run();
			});
		});
	}

	get open(): boolean {
		return !!this.#opts.open();
	}
	get status(): OpenTransitionStatus {
		return this.#status;
	}
	get rendered(): boolean {
		return (
			this.open || this.#status !== 'closed' || this.#untilFound() || !!this.#opts.keepMounted?.()
		);
	}
	get attributes(): DisclosurePanelAttributes {
		const open = this.open;
		const hidden = !open && this.#status === 'closed';
		return {
			hidden: hidden ? (this.#untilFound() ? 'until-found' : true) : undefined,
			...openStateAttributes(open),
			...transitionStatusAttributes(this.#status)
		};
	}

	attach: Attachment<HTMLElement> = (el) =>
		untrack(() => {
			this.#el = el;
			el.style.setProperty(
				DISCLOSURE_PANEL_HEIGHT_VARIABLE,
				this.#status === 'open' ? 'auto' : '0px'
			);
			const onBeforeMatch = (e: Event) => this.#handleBeforeMatch(el, e);
			el.addEventListener('beforematch', onBeforeMatch);
			if (this.#pending && !this.#anim) this.#run();
			return () => {
				el.removeEventListener('beforematch', onBeforeMatch);
				this.#cancelReveal();
				if (this.#el !== el) return;
				this.#el = null;
				this.#startId++;
				this.#stopAnimation();
				if (this.#pending === 'close') this.#finish();
			};
		});

	#untilFound = () => !!this.#opts.hiddenUntilFound?.();
	#isOpenNow = () => untrack(() => !!this.#opts.open());

	#run() {
		const el = this.#el;
		const open = this.#target;
		if (!el) {
			if (!open) this.#finish();
			return;
		}
		const skip = open && this.#skipOpen;
		this.#skipOpen = false;
		const reduced = this.#theme ? this.#theme.preferReducesMotion : prefersReducedMotion();
		const motion = this.#opts.motion?.();
		const params = (open ? motion?.in : motion?.out) ?? {};
		const tokens = this.#theme?.motion ?? defaultMotionTokens;
		const duration = reduced ? 0 : (params.duration ?? tokens.duration.normal);
		if (skip || duration <= 0) {
			this.#stopAnimation();
			this.#finish();
			return;
		}
		startTogether(
			this.#start(el, open, ++this.#startId, {
				duration,
				delay: params.delay ?? 0,
				easing: easingBezierStrings[params.easing ?? tokens.easing.standard],
				fill: 'both'
			})
		);
	}

	/** Reads and writes in turn; `startTogether` runs each turn for every panel at once. */
	*#start(
		el: HTMLElement,
		open: boolean,
		startId: number,
		options: KeyframeAnimationOptions
	): Generator<void, void, void> {
		if (startId !== this.#startId) return;
		const current = this.#anim || this.#lingering ? readBox(el) : null;
		yield;
		if (startId !== this.#startId) return;
		this.#stopAnimation();
		el.style.setProperty(DISCLOSURE_PANEL_HEIGHT_VARIABLE, 'auto');
		yield;
		if (startId !== this.#startId) return;
		const natural = readBox(el);
		yield;
		if (startId !== this.#startId) return;
		el.style.setProperty(DISCLOSURE_PANEL_HEIGHT_VARIABLE, `${parseFloat(natural.height) || 0}px`);
		this.#restoreOverflow = overrideStyle(el, 'overflow', 'hidden');
		const id = ++this.#animId;
		const anim = el.animate(
			[current ?? (open ? COLLAPSED : natural), open ? natural : COLLAPSED],
			options
		);
		this.#anim = anim;
		anim.onfinish = () => {
			if (id === this.#animId) this.#finish();
		};
	}

	#finish() {
		this.#startId++;
		const open = this.#target;
		const el = this.#el;
		const collapse = !open && el ? this.#anim : null;
		if (collapse) {
			this.#anim = null;
			this.#animId++;
			this.#lingering = collapse;
			void tick().then(() => {
				if (this.#lingering === collapse) this.#releaseLingering();
			});
		} else {
			this.#stopAnimation();
		}
		el?.style.setProperty(DISCLOSURE_PANEL_HEIGHT_VARIABLE, open ? 'auto' : '0px');
		this.#status = open ? 'open' : 'closed';
		const pending = this.#pending;
		this.#pending = null;
		if (pending === 'open') this.#opts.onAfterOpen?.();
		else if (pending === 'close') this.#opts.onAfterClose?.();
	}

	#releaseLingering() {
		this.#lingering?.cancel();
		this.#lingering = null;
		this.#restoreOverflow?.();
		this.#restoreOverflow = null;
	}

	#stopAnimation() {
		this.#animId++;
		this.#anim?.cancel();
		this.#anim = null;
		this.#releaseLingering();
	}

	#handleBeforeMatch(el: HTMLElement, event: Event) {
		if (this.#target) return;
		this.#skipOpen = true;
		el.style.setProperty(DISCLOSURE_PANEL_HEIGHT_VARIABLE, 'auto');
		this.#opts.onBeforeMatch?.(event);
		this.#cancelReveal();
		this.#revealTimeout = setTimeout(() => {
			this.#revealTimeout = undefined;
			if (this.#isOpenNow()) return;
			this.#revealFrame = requestAnimationFrame(() => {
				this.#revealFrame = undefined;
				if (this.#isOpenNow()) return;
				this.#skipOpen = false;
				if (this.#el !== el) return;
				el.style.setProperty(DISCLOSURE_PANEL_HEIGHT_VARIABLE, '0px');
				if (this.#untilFound()) el.setAttribute('hidden', 'until-found');
			});
		}, 0);
	}

	#cancelReveal() {
		clearTimeout(this.#revealTimeout);
		this.#revealTimeout = undefined;
		if (this.#revealFrame !== undefined) cancelAnimationFrame(this.#revealFrame);
		this.#revealFrame = undefined;
	}
}

export const disclosurePanel = (options: DisclosurePanelOptions): DisclosurePanel =>
	new DisclosurePanel(options);
