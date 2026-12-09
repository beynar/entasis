// For a local document, the client that writes a restored version into the page itself (a room
// writes its own restore into every view). Part of DocumentEditor's version history: only the
// panel, which loads on demand, imports it.
import { versionDiff, type HistoryClient, type JSONDoc } from 'edytor';
import type { JsonDoc } from 'edytor/core';
import { toLegacyDoc, toV9Doc } from './documentEditor.json.js';

/** A copy of a document (JSON through and through, whatever proxy holds it). */
const clone = <T>(doc: T): T => JSON.parse(JSON.stringify(doc));

/** The page a local history restores into. */
export type DocumentEditorHistoryPage = {
	/** The document as it is now. */
	read: () => JsonDoc | undefined;
	/** Replaces the document (the restored version, or the page as it was before a restore). */
	write: (doc: JsonDoc) => void;
};

/**
 * The app's client for a local document: a room writes a restore into every view, but nothing
 * writes it into a local page, so this one does once the store answered `applied`, and keeps the
 * page as it was for `undo`. A version that already matches the page is a `noop` the store never
 * hears of.
 */
export const localHistoryClient = (
	client: HistoryClient,
	page: DocumentEditorHistoryPage
): HistoryClient => {
	/** The versions read, by key: the one restored is the one previewed. */
	const read = new Map<string, JSONDoc>();
	/** The page before the last restore, for `undo`. */
	let before: JsonDoc | null = null;
	return {
		list: () => client.list(),
		read: async (key) => {
			const version = await client.read(key);
			if (version) read.set(key, version);
			else read.delete(key);
			return version;
		},
		restore: async (key) => {
			const version = read.get(key) ?? (await client.read(key));
			if (!version) return { status: 'refused', key };
			const normalizedVersion = toV9Doc(version);
			const current = page.read();
			if (current) {
				const diff = versionDiff(toLegacyDoc(normalizedVersion), toLegacyDoc(current));
				if (diff.added + diff.removed + diff.changed === 0) return { status: 'noop', key };
			}
			const result = await client.restore(key);
			if (result.status !== 'applied') return result;
			before = current ? clone(current) : null;
			page.write(clone(normalizedVersion));
			return result;
		},
		undo: async () => {
			if (!before) return { status: 'noop' };
			const result = await client.undo();
			if (result.status === 'applied') {
				page.write(before);
				before = null;
			}
			return result;
		}
	};
};
