import { getContext } from 'svelte';
import type { TransitionConfig } from 'svelte/transition';
import type { ThemeState } from '$lib/components/Theme/theme.state.svelte.js';
import { defaultMotionTokens, type MotionTokens } from '$lib/tailwind/scales.js';
import { easingFunctions } from '$lib/transitions/easingFunctions.js';
import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';

/** Safely reads Theme motion tokens when mounted inside `<Theme>`, falling back to defaults standalone. */
export const useResourceListMotionTokens = (): (() => MotionTokens) => {
	const theme = getContext<ThemeState | undefined>('entasisTheme');
	return () => theme?.motion ?? defaultMotionTokens;
};

export type CollapseSlideOptions = {
	mode: 'in' | 'out';
	getTokens: () => MotionTokens;
	y?: number;
	duration?: number;
};

/**
 * Smooth height + padding + border + opacity + subtle vertical slide transition for
 * ResourceList bulk bar and individual row enter/exit. Honors `prefersReducedMotion()` and
 * never clips focus rings at rest (`overflow: hidden` is only set while animating).
 */
export const collapseSlide = (
	node: HTMLElement,
	{ mode, getTokens, y = -6, duration }: CollapseSlideOptions
): TransitionConfig => {
	if (mode === 'out') {
		const active = node.ownerDocument.activeElement;
		if (active instanceof HTMLElement && node.contains(active)) {
			active.blur();
		}
		node.setAttribute('inert', '');
		node.setAttribute('aria-hidden', 'true');
	} else {
		node.removeAttribute('inert');
		node.removeAttribute('aria-hidden');
	}

	const reduced = prefersReducedMotion();
	const tokens = getTokens();
	const baseDuration = duration ?? tokens.duration.normal;
	const resolvedDuration = reduced
		? 0
		: mode === 'out'
			? Math.round(baseDuration * tokens.exitRatio)
			: baseDuration;

	if (resolvedDuration <= 0) {
		return { duration: 0 };
	}

	const style = getComputedStyle(node);
	const height = parseFloat(style.height) || node.getBoundingClientRect().height;
	const paddingTop = parseFloat(style.paddingTop) || 0;
	const paddingBottom = parseFloat(style.paddingBottom) || 0;
	const marginTop = parseFloat(style.marginTop) || 0;
	const marginBottom = parseFloat(style.marginBottom) || 0;
	const borderTopWidth = parseFloat(style.borderTopWidth) || 0;
	const borderBottomWidth = parseFloat(style.borderBottomWidth) || 0;
	const opacity = parseFloat(style.opacity) || 1;
	const easing =
		easingFunctions[mode === 'out' ? tokens.easing.exit : tokens.easing.enter] ??
		easingFunctions.cubicOut;

	return {
		duration: resolvedDuration,
		easing,
		css: (t, u) =>
			`overflow: hidden;` +
			(mode === 'out' ? 'pointer-events: none;' : '') +
			`height: ${t * height}px;` +
			`min-height: 0;` +
			`padding-top: ${t * paddingTop}px;` +
			`padding-bottom: ${t * paddingBottom}px;` +
			`margin-top: ${t * marginTop}px;` +
			`margin-bottom: ${t * marginBottom}px;` +
			`border-top-width: ${t * borderTopWidth}px;` +
			`border-bottom-width: ${t * borderBottomWidth}px;` +
			`opacity: ${t * opacity};` +
			(y !== 0 ? `transform: translate3d(0, ${u * y}px, 0);` : '')
	};
};

export type SoftFadeOptions = {
	getTokens: () => MotionTokens;
	y?: number;
};

/** Subtle fade-in for `loading` ↔ `body` ↔ `empty` state transitions. */
export const softFade = (
	_node: HTMLElement,
	{ getTokens, y = 4 }: SoftFadeOptions
): TransitionConfig => {
	if (prefersReducedMotion()) return { duration: 0 };
	const tokens = getTokens();
	return {
		duration: tokens.duration.fast,
		easing: easingFunctions[tokens.easing.enter] ?? easingFunctions.cubicOut,
		css: (t, u) => `opacity: ${t};` + (y !== 0 ? `transform: translate3d(0, ${u * y}px, 0);` : '')
	};
};
