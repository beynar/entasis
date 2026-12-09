import type { Attachment } from 'svelte/attachments';
import { useTheme } from '$lib/components/Theme/theme.state.svelte.js';
import { easingBezierStrings, type Easing } from '$lib/transitions/easingFunctions.js';
import type { MotionDurationToken, MotionEasingToken } from '$lib/utils/motion/index.js';

type Size = { width: number; height: number };
type Axis = 'height' | 'width' | 'both';

export type TransitionSizeOptions = {
	isActive?: () => boolean;
	axis?: Axis;
	duration?: MotionDurationToken | number;
	easing?: MotionEasingToken | Easing;
	events?: string | string[];
	fixContentWidth?: boolean;
};

const readSize = (node: HTMLElement): Size => {
	const { width, height } = node.getBoundingClientRect();
	return { width, height };
};

const hasChanged = (a: Size, b: Size, axis: Axis) =>
	(axis !== 'width' && Math.abs(a.height - b.height) > 0.5) ||
	(axis !== 'height' && Math.abs(a.width - b.width) > 0.5);

const keyframes = (a: Size, b: Size, axis: Axis): [Keyframe, Keyframe] => {
	const from: Keyframe = {};
	const to: Keyframe = {};
	if (axis !== 'width') {
		from.height = `${a.height}px`;
		to.height = `${b.height}px`;
	}
	if (axis !== 'height') {
		from.width = `${a.width}px`;
		to.width = `${b.width}px`;
	}
	return [from, to];
};

export const transitionSize = (options: TransitionSizeOptions = {}): Attachment<HTMLElement> => {
	const theme = useTheme();
	const axis: Axis = options.axis ?? 'height';
	const eventNames = !options.events
		? []
		: Array.isArray(options.events)
			? options.events
			: [options.events];
	const fixContentWidth = options.fixContentWidth ?? axis !== 'height';

	const duration = () =>
		theme.preferReducesMotion
			? 0
			: typeof options.duration === 'number'
				? options.duration
				: theme.motion.duration[options.duration ?? 'normal'];

	const easing = () => {
		const roles = theme.motion.easing;
		const v = options.easing;
		return easingBezierStrings[
			v === undefined ? roles.standard : v in roles ? roles[v as MotionEasingToken] : (v as Easing)
		];
	};

	return (node) => {
		if (typeof ResizeObserver === 'undefined') return;

		let prevSize = readSize(node);
		let frame: number | null = null;
		let anim: Animation | null = null;
		let animId = 0;
		let retarget = false;
		const initialOverflow = node.style.overflow;
		let pinned: { child: HTMLElement; width: string; flexShrink: string }[] = [];

		const unpin = () => {
			for (const { child, width, flexShrink } of pinned) {
				child.style.width = width;
				child.style.flexShrink = flexShrink;
			}
			pinned = [];
		};

		const cancelAnim = () => {
			if (!anim) return;
			animId++;
			const cur = anim;
			anim = null;
			cur.cancel();
			unpin();
		};

		const restore = (id: number) => {
			if (id !== animId) return;
			unpin();
			node.style.overflow = initialOverflow;
			anim = null;
			prevSize = readSize(node);
		};

		const run = () => {
			frame = null;
			const interrupt = retarget;
			retarget = false;
			if (anim && !interrupt) return;

			const dur = duration();
			const prog = anim?.effect?.getComputedTiming().progress;
			const remaining = typeof prog === 'number' ? dur * (1 - prog) : dur;
			const visual = anim ? readSize(node) : prevSize;
			const prevTarget = prevSize;
			cancelAnim();

			const next = readSize(node);
			if (!(options.isActive?.() ?? true) || dur <= 0 || !hasChanged(visual, next, axis)) {
				node.style.overflow = initialOverflow;
				prevSize = next;
				return;
			}

			const id = ++animId;
			node.style.overflow = 'hidden';
			if (fixContentWidth) {
				for (const child of Array.from(node.children)) {
					if (!(child instanceof HTMLElement) || child.hidden) continue;
					const w = child.getBoundingClientRect().width;
					if (!w) continue;
					pinned.push({ child, width: child.style.width, flexShrink: child.style.flexShrink });
					child.style.width = `${w}px`;
					child.style.flexShrink = '0';
				}
			}
			anim = node.animate(keyframes(visual, next, axis), {
				duration: hasChanged(prevTarget, next, axis) ? dur : remaining,
				easing: easing()
			});
			prevSize = next;
			anim.onfinish = anim.oncancel = () => restore(id);
		};

		const schedule = (shouldRetarget = false) => {
			retarget ||= shouldRetarget;
			if (anim && !retarget) return;
			if (frame !== null) cancelAnimationFrame(frame);
			frame = requestAnimationFrame(run);
		};

		const ro = new ResizeObserver(() => schedule());
		const mo = new MutationObserver(() => schedule(true));
		const onEvent = () => schedule(true);
		ro.observe(node);
		mo.observe(node, { childList: true, characterData: true, subtree: true });
		for (const ev of eventNames) node.addEventListener(ev, onEvent);

		return () => {
			if (frame !== null) cancelAnimationFrame(frame);
			cancelAnim();
			unpin();
			ro.disconnect();
			mo.disconnect();
			for (const ev of eventNames) node.removeEventListener(ev, onEvent);
			node.style.overflow = initialOverflow;
		};
	};
};
