// Native scrolling sends pointercancel. Never capture the pointer or block scrolling.
export function chartTap(select: (target: Element) => void) {
	return (node: HTMLElement | SVGElement) => {
		let start: PointerEvent | undefined;
		const down = (event: Event) => {
			if (!(event instanceof PointerEvent)) return;
			start = event.pointerType === 'touch' && !event.defaultPrevented ? event : undefined;
		};
		const cancel = () => {
			start = undefined;
		};
		const up = (event: Event) => {
			if (!(event instanceof PointerEvent)) return;
			const origin = start;
			cancel();
			if (
				!origin ||
				event.defaultPrevented ||
				origin.pointerId !== event.pointerId ||
				Math.hypot(event.clientX - origin.clientX, event.clientY - origin.clientY) > 8
			)
				return;
			if (origin.target instanceof Element) select(origin.target);
		};
		node.addEventListener('pointerdown', down);
		node.addEventListener('pointercancel', cancel);
		node.addEventListener('pointerup', up);
		return () => {
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('pointercancel', cancel);
			node.removeEventListener('pointerup', up);
		};
	};
}
