/**
 * A part of a component most pages never show, or not at once: the panel of a popover, the editor
 * of a cell. It is fetched once per page, early when the browser is idle, and what renders it
 * reads `current`, so that from the second use on it renders with the rest.
 */
export class LazyModule<T> {
	current = $state.raw<T | null>(null);
	#importer: () => Promise<T>;
	#loading: Promise<void> | null = null;
	#warm = false;

	constructor(importer: () => Promise<T>) {
		this.#importer = importer;
	}

	/** Fetches it now. A failure is thrown, and the next call tries again. */
	load = (): Promise<void> =>
		(this.#loading ??= this.#importer().then(
			(module) => {
				this.current = module;
			},
			(error) => {
				this.#loading = null;
				throw error;
			}
		));

	/** Fetches it once the browser has nothing better to do. */
	warm = () => {
		if (this.#warm || this.#loading) return;
		this.#warm = true;
		const early = () => void this.load().catch(() => (this.#warm = false));
		if (typeof requestIdleCallback === 'function') requestIdleCallback(early);
		else setTimeout(early, 200);
	};
}
