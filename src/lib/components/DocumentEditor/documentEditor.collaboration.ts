// The collaborative half of DocumentEditor: edytor's `<CollaborativeEdytor>` (its CRDT document,
// sync providers and presence) and the props it takes from the editor's. DocumentEditor imports
// this module dynamically, only once `collaboration` is set, so a local editor never loads it;
// check:bundle-absent refuses a static import of it from any public entry.
import type { CollaborativeEdytorProps, DocumentActor } from 'edytor';
import type { DocumentEditorCollaboration, DocumentEditorPerson } from './documentEditor.props.js';

export { CollaborativeEdytor } from 'edytor';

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
 * The local author presence shows: `collaboration.actor` when the app gave one, else the current
 * user among `people` (`user`, default the first), named and coloured as they are there.
 */
export const actorOf = (
	collaboration: DocumentEditorCollaboration,
	people: readonly DocumentEditorPerson[],
	user: string | undefined
): DocumentActor | undefined => {
	if (collaboration.actor) return collaboration.actor;
	const id = user ?? people[0]?.id;
	if (!id) return undefined;
	const person = people.find((one) => one.id === id);
	return { id, name: person?.label ?? id, color: person?.color ?? caretColorOf(id) };
};

/**
 * `<CollaborativeEdytor>`'s collaboration props from the editor's: the settings as they are, and
 * the actor from `people` unless the app passes its own `document` (which carries its actor).
 */
export const collaborativeProps = (
	collaboration: DocumentEditorCollaboration,
	people: readonly DocumentEditorPerson[],
	user: string | undefined
): Partial<CollaborativeEdytorProps> => {
	const props: Partial<CollaborativeEdytorProps> = {};
	const keys = [
		'room',
		'server',
		'params',
		'presence',
		'requireHydration',
		'onSyncExpired',
		'onSyncRefused',
		'document',
		'sync',
		'snapshot'
	] as const satisfies readonly (keyof DocumentEditorCollaboration)[];
	for (const key of keys) {
		if (collaboration[key] !== undefined) Object.assign(props, { [key]: collaboration[key] });
	}
	// A document of the app's own carries its actor (edytor refuses both): the derived one is for
	// the documents edytor makes from `room` or `sync`.
	if (collaboration.document) return props;
	const actor = actorOf(collaboration, people, user);
	if (actor) props.actor = actor;
	return props;
};
