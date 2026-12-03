import { createContext } from 'svelte';
import type { Sizes } from '$lib/types/theme.js';
import { resolveKit, type SectionKit } from '../engine/kit.js';

/**
 * Sections read the page's component kit from context instead of hard-coding component props,
 * so one kit restyles every Button, Chip, field and badge on a page. Without a provider they get
 * the default kit, which matches the library defaults.
 */
const [getKit, setKit, hasKit] = createContext<() => SectionKit>();

const fallback = resolveKit();

/** The inline padding each Button size sets, as a negative start margin (see button.theme.ts). */
const flushStart: Record<Sizes, string> = {
	small: '-ms-md',
	normal: '-ms-[var(--button-padding-x,var(--space-lg))]',
	large: '-ms-[var(--button-padding-x-lg,var(--space-xl))]'
};

export interface SectionKitView extends SectionKit {
	/**
	 * Class for a quiet action standing alone at a start edge: a ghost or link label keeps its
	 * button padding, so it pulls back by that padding and its text lines up with the heading and
	 * the copy above it. Boxed variants (outline, soft) keep their edge.
	 */
	flush: (size: Sizes) => string;
}

export function provideSectionKit(kit: () => SectionKit) {
	setKit(kit);
}

/** A live view of the nearest kit: every read goes through the provider, so it stays reactive. */
export function useSectionKit(): SectionKitView {
	const read = hasKit() ? getKit() : () => fallback;
	return {
		get size() {
			return read().size;
		},
		get accent() {
			return read().accent;
		},
		get primary() {
			return read().primary;
		},
		get secondary() {
			return read().secondary;
		},
		get chip() {
			return read().chip;
		},
		get display() {
			return read().display;
		},
		step: (offset) => read().step(offset),
		stack: (offset) => read().stack(offset),
		action: (onBrand) => read().action(onBrand),
		quiet: () => read().quiet(),
		flush: (size) =>
			read().secondary === 'ghost' || read().secondary === 'link' ? flushStart[size] : ''
	};
}

const [getTone, setTone, hasTone] = createContext<() => string>();

/** The shell publishes its tone, so shared pieces can step off the surface they sit on. */
export function provideSectionTone(tone: () => string) {
	setTone(tone);
}

export function useSectionTone(): () => string {
	return hasTone() ? getTone() : () => 'plain';
}

const [getParams, setParams, hasParams] = createContext<() => Record<string, unknown>>();

/**
 * The section view publishes the resolved lever positions, so the shell can paint the levers every
 * type shares (`backdrop`, `fade`) without each component threading them through.
 */
export function provideSectionParams(params: () => Record<string, unknown>) {
	setParams(params);
}

export function useSectionParams(): () => Record<string, unknown> {
	return hasParams() ? getParams() : () => ({});
}
