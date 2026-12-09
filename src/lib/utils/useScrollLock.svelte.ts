type ScrollLockOptions = { isActive: () => boolean; scroller?: HTMLElement };

export const SCROLL_LOCK_ATTRIBUTE = 'data-entasis-scroll-lock';
export const SCROLL_LOCK_UNCOMPENSATED = 'uncompensated';
export const SCROLL_LOCK_PADDED = 'padding';
export const SCROLLBAR_WIDTH_VARIABLE = '--entasis-scrollbar-width';

const locks = new WeakMap<HTMLElement, { count: number }>();

const reservesGutter = (scroller: HTMLElement) => {
	const doc = scroller.ownerDocument;
	return (scroller === doc.documentElement ? [scroller, doc.body] : [scroller]).some((t) =>
		doc.defaultView?.getComputedStyle(t).scrollbarGutter?.startsWith('stable')
	);
};

export const lockScroll = (scroller: HTMLElement = document.documentElement) => {
	const entry = locks.get(scroller);
	if (entry) {
		entry.count++;
	} else {
		locks.set(scroller, { count: 1 });
		const doc = scroller.ownerDocument;
		const width = Math.max(
			0,
			(scroller === doc.documentElement
				? (doc.defaultView?.innerWidth ?? 0)
				: scroller.offsetWidth) - scroller.clientWidth
		);
		const before = scroller.clientWidth;
		scroller.style.setProperty(SCROLLBAR_WIDTH_VARIABLE, `${width}px`);
		if (width === 0 || reservesGutter(scroller)) {
			scroller.setAttribute(SCROLL_LOCK_ATTRIBUTE, SCROLL_LOCK_UNCOMPENSATED);
		} else {
			scroller.setAttribute(SCROLL_LOCK_ATTRIBUTE, '');
			if (scroller.clientWidth - before >= width / 2) {
				scroller.setAttribute(SCROLL_LOCK_ATTRIBUTE, SCROLL_LOCK_PADDED);
			}
		}
	}
	let released = false;
	return () => {
		if (released) return;
		released = true;
		const cur = locks.get(scroller);
		if (!cur || --cur.count > 0) return;
		scroller.removeAttribute(SCROLL_LOCK_ATTRIBUTE);
		scroller.style.removeProperty(SCROLLBAR_WIDTH_VARIABLE);
		locks.delete(scroller);
	};
};

export const useScrollLock = (opts: ScrollLockOptions) => {
	$effect(() => (opts.isActive() ? lockScroll(opts.scroller) : undefined));
};
