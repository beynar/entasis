// The collaborative half of DocumentEditor: edytor v9's `<CollaborativeEdytor>` (its CRDT backend,
// sync providers and presence) and the props it takes from the editor's. DocumentEditor imports
// this module dynamically, only once `collaboration` is set, so a local editor never loads it;
// check:bundle-absent refuses a static import of it from any public entry.
import type { PresenceUser } from 'edytor/collab';
import type { DocumentEditorCollaboration, DocumentEditorPerson } from './documentEditor.props.js';

export { CollaborativeEdytor } from 'edytor/svelte';
export { getReviewController, reviewPlugin } from 'edytor/review';

/** Caret colours for people without their own `color`, picked by id. */
const CARET_COLORS = [
	'#2f80ed',
	'#eb5757',
	'#27ae60',
	'#f2994a',
	'#9b51e0',
	'#e2557b',
	'#219a9a',
	'#b0791f'
] as const;

/** A stable colour for `id`. */
export const caretColorOf = (id: string) => {
	let hash = 0;
	for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
	return CARET_COLORS[Math.abs(hash) % CARET_COLORS.length]!;
};

/**
 * The local user presence shows: `collaboration.user` when the app gave one, else the current
 * user among `people` (`user`, default the first), named and coloured as they are there.
 */
export const userOf = (
	collaboration: DocumentEditorCollaboration,
	people: readonly DocumentEditorPerson[],
	user: string | undefined
): PresenceUser | undefined => {
	if (collaboration.user) return collaboration.user;
	const id = user ?? people[0]?.id;
	if (!id) return undefined;
	const person = people.find((one) => one.id === id);
	return { name: person?.label ?? id, color: person?.color ?? caretColorOf(id) };
};

export type CollaborativeEdytorSettings = {
	room: string;
	url?: string;
	offline?: boolean;
	token?: string | (() => string | Promise<string>);
	user?: PresenceUser;
};

/**
 * `<CollaborativeEdytor>`'s props from the editor's `collaboration` config (when `room` is set).
 * Returns `undefined` when the app supplied a direct in-process `backend` instead of `room`.
 */
export const collaborativeProps = (
	collaboration: DocumentEditorCollaboration,
	people: readonly DocumentEditorPerson[],
	user: string | undefined
): CollaborativeEdytorSettings | undefined => {
	if (collaboration.backend || !collaboration.room) return undefined;
	const props: CollaborativeEdytorSettings = { room: collaboration.room };
	if (collaboration.url !== undefined) props.url = collaboration.url;
	if (collaboration.offline !== undefined) props.offline = collaboration.offline;
	if (collaboration.token !== undefined) props.token = collaboration.token;
	const resolvedUser = userOf(collaboration, people, user);
	if (resolvedUser) props.user = resolvedUser;
	return props;
};
