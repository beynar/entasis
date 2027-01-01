/**
 * Calls back with the size of `node`, in whole pixels, when it is first known and each time it
 * changes. Without its padding, or as laid out with `border-box`. Returns what stops it.
 */
export const onResize = (
	node: Element,
	callback: (width: number, height: number) => void,
	box: 'content-box' | 'border-box' = 'content-box'
): (() => void) => {
	if (typeof ResizeObserver === 'undefined') return () => {};
	const observer = new ResizeObserver((entries) => {
		const entry = entries.at(-1);
		if (!entry) return;
		const size = (box === 'border-box' ? entry.borderBoxSize : entry.contentBoxSize)?.[0];
		callback(
			Math.round(size?.inlineSize ?? entry.contentRect.width),
			Math.round(size?.blockSize ?? entry.contentRect.height)
		);
	});
	observer.observe(node, { box });
	return () => observer.disconnect();
};
