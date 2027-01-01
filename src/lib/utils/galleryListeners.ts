type Query = {
	selector?: EventTarget | null;
	on: (events: string, listener: EventListener) => Query;
	off: (event: string) => Query;
};

type $LG = (target: EventTarget) => Query;

const patched = new WeakSet<Query>();

/**
 * LightGallery lists the listeners of every gallery of the page together, and a gallery that goes
 * empties the list: the others then never take back what they listen for on `window`, and stay in
 * memory with their page. As the first of its plugins, this gives each element a list of its own.
 */
export class GalleryListeners {
	constructor(
		private gallery: unknown,
		private $LG: unknown
	) {
		const query: Query = Object.getPrototypeOf(($LG as $LG)(window));
		if (patched.has(query)) return;
		patched.add(query);
		const { off } = query;
		const lists = new WeakMap<EventTarget, [names: string[], listener: EventListener][]>();

		query.on = function (events, listener) {
			const target = this.selector;
			if (!target) return this;
			const list = lists.get(target) ?? [];
			lists.set(target, list);
			for (const names of events.split(' ').map((event) => event.split('.'))) {
				list.push([names, listener]);
				target.addEventListener(names[0], listener);
			}
			return this;
		};
		query.off = function (event) {
			const target = this.selector;
			const list = target && lists.get(target);
			if (list) {
				const wanted = event.split('.').filter(Boolean);
				const isGone = ([names]: (typeof list)[number]) => wanted.every((n) => names.includes(n));
				for (const [names, listener] of list.filter(isGone))
					target.removeEventListener(names[0], listener);
				lists.set(
					target,
					list.filter((entry) => !isGone(entry))
				);
			}
			// A gallery the app made before the first of ours is still on LightGallery's own list.
			return off.call(this, event);
		};
	}

	init() {}

	destroy() {
		// LightGallery listens for drags 50 ms after it was made, even when it is gone by then.
		const { lgId } = this.gallery as { lgId: number };
		setTimeout(() => (this.$LG as $LG)(window).off(`.global${lgId}`), 100);
		// The blanks around its markup, which it leaves in the page.
		const container = document.getElementById(`lg-container-${lgId}`);
		for (const blank of [container?.previousSibling, container?.nextSibling])
			if (blank instanceof Text && /^\s+$/.test(blank.data)) blank.remove();
	}
}
