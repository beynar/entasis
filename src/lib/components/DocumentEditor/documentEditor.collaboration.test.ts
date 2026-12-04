// The props DocumentEditor hands `<CollaborativeEdytor>`: its collaboration settings as they are,
// and the actor presence shows, taken from `people` unless the app names one.
import { describe, expect, test } from 'vitest';
import { actorOf, caretColorOf, collaborativeProps } from './documentEditor.collaboration.js';

const people = [
	{ id: 'ada', label: 'Ada Lovelace', color: '#123456' },
	{ id: 'grace', label: 'Grace Hopper' }
];

describe('DocumentEditor collaboration props', () => {
	test('the actor is the current user among people, named and coloured as there', () => {
		expect(actorOf({ room: 'r' }, people, 'ada')).toEqual({
			id: 'ada',
			name: 'Ada Lovelace',
			color: '#123456'
		});
		expect(actorOf({ room: 'r' }, people, 'grace')).toEqual({
			id: 'grace',
			name: 'Grace Hopper',
			color: caretColorOf('grace')
		});
	});

	test('without user the first person acts; without people nobody does', () => {
		expect(actorOf({}, people, undefined)?.id).toBe('ada');
		expect(actorOf({}, [], undefined)).toBeUndefined();
		expect(actorOf({}, [], 'zoe')).toEqual({ id: 'zoe', name: 'zoe', color: caretColorOf('zoe') });
	});

	test("the app's own actor wins", () => {
		const actor = { id: 'bot', name: 'Bot', color: '#000000' };
		expect(actorOf({ actor }, people, 'ada')).toBe(actor);
	});

	test('a caret colour is stable per id and comes from the palette', () => {
		expect(caretColorOf('ada')).toBe(caretColorOf('ada'));
		expect(caretColorOf('ada')).toMatch(/^#[0-9a-f]{6}$/);
	});

	test('only the settings given are passed, as they are, with the actor', () => {
		const onSyncExpired = () => {};
		const params = { token: 't' };
		const props = collaborativeProps(
			{
				room: 'doc-42',
				server: 'wss://sync.example.com/rooms',
				params,
				requireHydration: true,
				onSyncExpired
			},
			people,
			'grace'
		);

		expect(props).toEqual({
			room: 'doc-42',
			server: 'wss://sync.example.com/rooms',
			params,
			requireHydration: true,
			onSyncExpired,
			actor: { id: 'grace', name: 'Grace Hopper', color: caretColorOf('grace') }
		});
		expect(props.params).toBe(params);
		expect('presence' in props).toBe(false);
		expect('document' in props).toBe(false);
	});

	test("an app's own document keeps its actor: none is derived", () => {
		const document = {} as never;
		expect(collaborativeProps({ document }, people, 'ada')).toEqual({ document });
	});
});
