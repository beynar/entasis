export class Registry<T> {
	readonly #entries: T[] = [];
	#changed = $state.raw({});
	#items = $derived.by(() => (void this.#changed, [...this.#entries]));

	get items(): readonly T[] {
		return this.#items;
	}

	add(entry: T): () => void {
		this.#entries.push(entry);
		this.#changed = {};
		let present = true;
		return () => {
			if (!present) return;
			present = false;
			this.delete(entry);
		};
	}

	delete(entry: T) {
		const i = this.#entries.indexOf(entry);
		if (i < 0) return;
		this.#entries.splice(i, 1);
		this.#changed = {};
	}

	clear() {
		if (!this.#entries.length) return;
		this.#entries.length = 0;
		this.#changed = {};
	}
}
