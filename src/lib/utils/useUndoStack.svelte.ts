export type UndoStackSignature = Readonly<{ before: string; after: string }>;

export type UndoStackOptions<TEntry> = {
	limit: () => number;
	signatureOf?: (entry: TEntry) => UndoStackSignature;
};

export type UndoStack<TEntry> = {
	readonly past: readonly TEntry[];
	readonly future: readonly TEntry[];
	readonly revision: number;
	peekPast(): TEntry | undefined;
	peekFuture(): TEntry | undefined;
	push(entry: TEntry): void;
	undo(): void;
	redo(): void;
	remove(entry: TEntry): void;
	clearPast(): void;
	clearFuture(): void;
	touch(): void;
};

export const useUndoStack = <TEntry>(options: UndoStackOptions<TEntry>): UndoStack<TEntry> => {
	let past = $state.raw<TEntry[]>([]);
	let future = $state.raw<TEntry[]>([]);
	let revision = $state(0);

	return {
		get past() {
			return past;
		},
		get future() {
			return future;
		},
		get revision() {
			return revision;
		},
		peekPast() {
			void revision;
			return past.at(-1);
		},
		peekFuture() {
			void revision;
			return future.at(-1);
		},
		push(entry) {
			const sig = options.signatureOf;
			if (sig) {
				const prev = past.at(-1);
				if (prev && sig(prev).after !== sig(entry).before) past = [];
			}
			const next = [...past, entry];
			const limit = options.limit();
			past = next.length > limit ? next.slice(next.length - limit) : next;
			future = [];
			revision++;
		},
		undo() {
			const entry = past.at(-1);
			if (!entry) return;
			past = past.slice(0, -1);
			future = [...future, entry];
			revision++;
		},
		redo() {
			const entry = future.at(-1);
			if (!entry) return;
			future = future.slice(0, -1);
			past = [...past, entry];
			revision++;
		},
		remove(entry) {
			const i = past.lastIndexOf(entry);
			if (i < 0) return;
			past = [...past.slice(0, i), ...past.slice(i + 1)];
			revision++;
		},
		clearPast() {
			past = [];
			revision++;
		},
		clearFuture() {
			future = [];
			revision++;
		},
		touch() {
			revision++;
		}
	};
};
