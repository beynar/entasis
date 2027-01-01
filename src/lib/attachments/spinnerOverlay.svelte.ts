import SpinnerIndicator from '$lib/components/Spinner/SpinnerIndicator.svelte';
import { resolveSpinnerVariant } from '$lib/components/Spinner/resolveSpinnerVariant.js';
import type { SpinnerVariant } from '$lib/components/Spinner/spinner.props.js';
import { useSpinnerTheme } from '$lib/components/Spinner/spinner.theme.js';
import { useTheme } from '$lib/components/Theme/theme.state.svelte.js';
import type { Colors, Sizes } from '$lib/types/theme.js';
import { cx } from '$lib/utils/cva/index.js';
import { useSpinnerOverlayTheme } from './spinnerOverlay.theme.js';
export { setSpinnerOverlayTheme, useSpinnerOverlayTheme } from './spinnerOverlay.theme.js';
import { mount, unmount, untrack } from 'svelte';

export type SpinnerOverlayOptions = {
	text?: string;
	loading?: boolean;
	class?: string;
	color?: Colors;
	size?: Sizes;
	variant?: SpinnerVariant;
};

type MountedIndicator = {
	component: Record<string, unknown>;
	className: string;
	variant: SpinnerVariant;
};

const indicators = new WeakMap<HTMLElement, MountedIndicator>();
const anchoredHosts = new WeakSet<HTMLElement>();
const surfaceRequests = new WeakSet<HTMLElement>();
const hiddenBgs = new WeakMap<HTMLElement, [string, string]>();
/** Hosts an overlay follows now: one that left while loading is on no list after its teardown. */
const liveHosts = new WeakSet<HTMLElement>();
const followers = new WeakMap<HTMLElement, { observer: MutationObserver; sync: () => void }>();

const CORNERS = [
	['TopLeft', 'Top', 'Left'],
	['TopRight', 'Top', 'Right'],
	['BottomRight', 'Bottom', 'Right'],
	['BottomLeft', 'Bottom', 'Left']
] as const;

const matchInnerRadius = (node: HTMLElement, overlay: HTMLElement) => {
	const s = getComputedStyle(node);
	for (const [c, v, h] of CORNERS) {
		const bw = Math.max(
			parseFloat(s[`border${v}Width`]) || 0,
			parseFloat(s[`border${h}Width`]) || 0
		);
		overlay.style[`border${c}Radius`] = `max(0px, calc(${s[`border${c}Radius`]} - ${bw}px))`;
	}
};

const alphaOf = (color: string) => {
	if (color === 'transparent') return 0;
	const m = /(?:\/|,(?=[^,]*\)$))\s*([\d.]+)(%?)\s*\)$/.exec(color);
	return !m || !/^rgba|\//.test(color) ? 1 : parseFloat(m[1]) / (m[2] ? 100 : 1);
};

const over = (top: string, bottom: string) => {
	const a = alphaOf(top);
	return a >= 1 ? top : `color-mix(in srgb, rgb(from ${top} r g b / 1) ${a * 100}%, ${bottom})`;
};

const restoreInline = (el: HTMLElement, prop: string, val: string) =>
	val ? el.style.setProperty(prop, val) : el.style.removeProperty(prop);

const releaseHostBg = (node: HTMLElement) => {
	const prev = hiddenBgs.get(node);
	if (!prev) return;
	hiddenBgs.delete(node);
	restoreInline(node, 'background-color', prev[1]);
	void getComputedStyle(node).backgroundColor;
	restoreInline(node, 'transition-property', prev[0]);
};

const paintHostSurface = (node: HTMLElement, overlay: HTMLElement) => {
	const prev = hiddenBgs.get(node);
	if (prev) restoreInline(node, 'background-color', prev[1]);
	const host = getComputedStyle(node);
	const color = host.backgroundColor;
	overlay.style.removeProperty('background-color');
	if (alphaOf(color) === 0 || host.backgroundImage !== 'none') return releaseHostBg(node);
	overlay.style.backgroundColor = over(
		getComputedStyle(overlay).backgroundColor,
		over(color, 'var(--color-surface)')
	);
	if (!prev) {
		hiddenBgs.set(node, [
			node.style.getPropertyValue('transition-property'),
			node.style.getPropertyValue('background-color')
		]);
		node.style.setProperty('transition-property', 'none');
	}
	node.style.setProperty('background-color', 'transparent');
};

const getOverlay = (node: HTMLElement) =>
	node.querySelector<HTMLElement>(':scope > [data-spinner-overlay]');

const followHost = (node: HTMLElement) => {
	if (followers.has(node)) return;
	const sync = () => {
		const overlay = getOverlay(node);
		if (!overlay) return;
		matchInnerRadius(node, overlay);
		if (surfaceRequests.has(node)) paintHostSurface(node, overlay);
		observer.takeRecords();
	};
	const observer = new MutationObserver(sync);
	observer.observe(node, { attributes: true, attributeFilter: ['class', 'style'] });
	node.addEventListener('transitionend', sync);
	followers.set(node, { observer, sync });
};

const stopFollowingHost = (node: HTMLElement) => {
	const f = followers.get(node);
	if (!f) return;
	f.observer.disconnect();
	node.removeEventListener('transitionend', f.sync);
	followers.delete(node);
};

export const spinnerOverlay = (opts: SpinnerOverlayOptions) => {
	const themeState = useTheme();
	const classes = $derived(useSpinnerOverlayTheme());
	const spinnerClasses = $derived(useSpinnerTheme());
	let parentAnim: Animation | undefined;
	let textAnim: Animation | undefined;

	const removeSpinner = (overlay: HTMLElement) => {
		const m = indicators.get(overlay);
		if (m) {
			void unmount(m.component);
			indicators.delete(overlay);
		}
		overlay.querySelector(':scope > [data-slot="spinner-indicator"]')?.remove();
	};

	const destroy = (node: HTMLElement, gone = false) => {
		if (opts.loading && !gone) return;
		const overlay = getOverlay(node);
		if (overlay) {
			removeSpinner(overlay);
			overlay.remove();
		}
		surfaceRequests.delete(node);
		releaseHostBg(node);
		if (anchoredHosts.delete(node)) node.style.removeProperty('position');
		stopFollowingHost(node);
		textAnim?.cancel();
		parentAnim?.cancel();
	};

	const setSpinner = (overlay: HTMLElement) => {
		const variant = resolveSpinnerVariant(opts.variant, themeState?.spinnerVariant);
		const className = cx(
			spinnerClasses.indicator({ size: opts.size, variant }),
			classes.spinner({ size: opts.size, color: opts.color })
		);
		const m = indicators.get(overlay);
		if (m?.variant === variant && m.className === className) return;
		removeSpinner(overlay);
		indicators.set(overlay, {
			component: mount(SpinnerIndicator, { target: overlay, props: { variant, class: className } }),
			className,
			variant
		});
	};

	const setText = (overlay: HTMLElement) => {
		let el = overlay.querySelector<HTMLElement>(':scope > [data-spinner-text]');
		if (!opts.text) return el?.remove();
		const cls = classes.text({ size: opts.size, color: opts.color });
		if (el) {
			el.className = cls;
			if (el.textContent === opts.text) return;
			textAnim?.cancel();
			el.animate(
				[
					{ opacity: 1, transform: 'translateY(0px)' },
					{ opacity: 0, transform: 'translateY(-10px)' }
				],
				{ duration: 200, direction: 'alternate' }
			).onfinish = () => {
				el!.textContent = opts.text || '';
				textAnim = el!.animate(
					[
						{ opacity: 0, transform: 'translateY(10px)' },
						{ opacity: 1, transform: 'translateY(0)' }
					],
					{ duration: 200, direction: 'alternate' }
				);
				textAnim.onfinish = () => (textAnim = undefined);
			};
		} else {
			el = document.createElement('p');
			el.setAttribute('data-spinner-text', 'true');
			el.textContent = opts.text || '';
			el.className = cls;
			overlay.appendChild(el);
		}
	};

	const setup = (node: HTMLElement) => {
		if (opts.loading) {
			if (!anchoredHosts.has(node) && getComputedStyle(node).position === 'static') {
				node.style.setProperty('position', 'relative');
				anchoredHosts.add(node);
			}
			let overlay = getOverlay(node);
			const mounted = !!overlay;
			if (!overlay) {
				overlay = document.createElement('div');
				overlay.setAttribute('data-spinner-overlay', '');
				node.appendChild(overlay);
			}
			overlay.dataset.color = opts.color ?? 'neutral';
			overlay.className = classes.overlay({ class: opts.class });
			matchInnerRadius(node, overlay);
			followHost(node);
			setText(overlay);
			setSpinner(overlay);

			const cover = () => {
				surfaceRequests.add(node);
				paintHostSurface(node, overlay);
			};
			if (!parentAnim && !mounted) {
				parentAnim = overlay.animate([{ opacity: 0 }, { opacity: 1 }], {
					duration: 200,
					direction: 'alternate'
				});
				parentAnim.onfinish = cover;
			} else if (parentAnim) {
				parentAnim.reverse();
				parentAnim.onfinish = cover;
			} else {
				cover();
			}
		} else {
			const overlay = getOverlay(node);
			surfaceRequests.delete(node);
			overlay?.style.removeProperty('background-color');
			releaseHostBg(node);
			if (parentAnim) {
				parentAnim.reverse();
				parentAnim.onfinish = () => destroy(node);
			} else if (overlay) {
				parentAnim = overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
				parentAnim.onfinish = () => destroy(node);
			}
		}
	};

	return (node: HTMLElement) => {
		void opts.loading;
		void opts.text;
		void opts.variant;
		void opts.size;
		void opts.color;
		void themeState?.spinnerVariant;
		return untrack(() => {
			liveHosts.add(node);
			setup(node);
			return () => {
				if (!opts.loading) return destroy(node);
				// Another run sets it up again at once and keeps the spinner where it is in its turn.
				liveHosts.delete(node);
				queueMicrotask(() => {
					if (!liveHosts.has(node)) destroy(node, true);
				});
			};
		});
	};
};
