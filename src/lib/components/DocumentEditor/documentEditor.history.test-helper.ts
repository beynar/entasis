// An in-memory version store for the history tests: edytor's `HistoryClient` over a list of
// saved documents, newest first, recording what the panel asked of it.
import type { HistoryClient, HistoryVersion, JSONBlock, JSONDoc } from 'edytor';

export type SavedVersion = { doc: JSONDoc; at: number; editors?: string[] };

const count = (blocks: readonly JSONBlock[]): number =>
	blocks.reduce((total, block) => total + 1 + count(block.children ?? []), 0);

const pad = (value: number) => String(value).padStart(2, '0');

export type MemoryHistory = HistoryClient & {
	/** The keys restored, in order. */
	readonly restored: string[];
	/** How many restores were undone. */
	readonly undone: number;
	/** Fails every request from now on (a store that went away). */
	fail: boolean;
};

export const memoryHistory = (saved: readonly SavedVersion[]): MemoryHistory => {
	const versions = saved
		.map(({ doc, at, editors = [] }, index) => {
			const date = new Date(at);
			const version: HistoryVersion = {
				key: `v${index + 1}`,
				date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
				slot: date.getHours() < 12 ? 'am' : 'pm',
				bytes: JSON.stringify(doc).length,
				blocks: count(doc.children),
				editors,
				more: 0,
				at,
				expiresAt: null
			};
			return { version, doc };
		})
		.sort((a, b) => b.version.at - a.version.at);
	const restored: string[] = [];
	let undone = 0;
	const store: MemoryHistory = {
		fail: false,
		get restored() {
			return restored;
		},
		get undone() {
			return undone;
		},
		list: async () => {
			if (store.fail) throw new Error('offline');
			return versions.map(({ version }) => version);
		},
		read: async (key) => {
			if (store.fail) throw new Error('offline');
			const found = versions.find(({ version }) => version.key === key);
			return found ? JSON.parse(JSON.stringify(found.doc)) : null;
		},
		restore: async (key) => {
			if (store.fail) throw new Error('offline');
			if (!versions.some(({ version }) => version.key === key)) return { status: 'refused', key };
			restored.push(key);
			return { status: 'applied', key };
		},
		undo: async () => {
			if (store.fail) throw new Error('offline');
			if (undone >= restored.length) return { status: 'noop' };
			undone += 1;
			return { status: 'applied' };
		}
	};
	return store;
};
