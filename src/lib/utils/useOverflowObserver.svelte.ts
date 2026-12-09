export type OverflowAxis = 'x' | 'y';

export type OverflowObserverOptions = {
	axis?: OverflowAxis | (() => OverflowAxis);
	selector?: string;
	enabled?: () => boolean;
};

export const isOverflowing = (node: Element, axis: OverflowAxis = 'x'): boolean =>
	axis === 'x'
		? node.scrollWidth > node.clientWidth + 1
		: node.scrollHeight > node.clientHeight + 1;

export const useOverflowObserver = (options: OverflowObserverOptions = {}) => {
	let overflowing = $state(false);

	const attachment = (node: HTMLElement) => {
		if (options.enabled?.() === false) {
			overflowing = false;
			return;
		}
		const axis = (typeof options.axis === 'function' ? options.axis() : options.axis) ?? 'x';
		let frame: number | undefined;
		const schedule = () => {
			if (frame !== undefined) cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				frame = undefined;
				overflowing = isOverflowing(node, axis);
			});
		};
		const ro = new ResizeObserver(schedule);
		const observeLayout = () => {
			ro.disconnect();
			ro.observe(node);
			if (options.selector) node.querySelectorAll(options.selector).forEach((el) => ro.observe(el));
			schedule();
		};
		const mo = new MutationObserver(observeLayout);
		mo.observe(node, { childList: true, characterData: true, subtree: true });
		observeLayout();

		return () => {
			if (frame !== undefined) cancelAnimationFrame(frame);
			mo.disconnect();
			ro.disconnect();
		};
	};

	return {
		attachment,
		get overflowing() {
			return overflowing;
		}
	};
};
