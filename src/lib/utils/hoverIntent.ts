export const HOVER_WARM_WINDOW_MS = 400;

export type HoverIntentMember = { contains?: (node: Node) => boolean };

export class HoverIntentGroup {
	readonly windowMs: number;
	readonly #open = new Set<HoverIntentMember>();
	#lastClosedAt: number | null = null;

	constructor(windowMs = HOVER_WARM_WINDOW_MS) {
		this.windowMs = windowMs;
	}

	join(member: HoverIntentMember = {}): () => void {
		const entry: HoverIntentMember = { contains: member.contains };
		this.#open.add(entry);
		return () => {
			if (this.#open.delete(entry) && !this.#open.size) this.#lastClosedAt = Date.now();
		};
	}

	markClosed(time = Date.now()) {
		this.#lastClosedAt = time;
	}

	get lastClosedAt(): number | null {
		return this.#lastClosedAt;
	}

	isWarm(trigger?: Node | null): boolean {
		for (const m of this.#open) if (!trigger || !m.contains?.(trigger)) return true;
		return this.#lastClosedAt !== null && Date.now() - this.#lastClosedAt < this.windowMs;
	}

	resolveDelay(delay: number, trigger?: Node | null): number {
		return this.isWarm(trigger) ? 0 : delay;
	}
}
