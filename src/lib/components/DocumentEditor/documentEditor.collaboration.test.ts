// The props DocumentEditor hands `<CollaborativeEdytor>`: its collaboration settings as they are,
// and the presence user, taken from `people` unless the app names one.
import { describe, expect, test } from 'vitest';
import { caretColorOf, collaborativeProps, userOf } from './documentEditor.collaboration.js';

const people = [
	{ id: 'ada', label: 'Ada Lovelace', color: '#123456' },
	{ id: 'grace', label: 'Grace Hopper' }
];

describe('DocumentEditor collaboration props', () => {
	test('the presence user is the current user among people, named and coloured as there', () => {
		expect(userOf({ room: 'r' }, people, 'ada')).toEqual({
			name: 'Ada Lovelace',
			color: '#123456'
		});
		expect(userOf({ room: 'r' }, people, 'grace')).toEqual({
			name: 'Grace Hopper',
			color: caretColorOf('grace')
		});
	});

	test('without user the first person acts; without people nobody does', () => {
		expect(userOf({}, people, undefined)?.name).toBe('Ada Lovelace');
		expect(userOf({}, [], undefined)).toBeUndefined();
		expect(userOf({}, [], 'zoe')).toEqual({ name: 'zoe', color: caretColorOf('zoe') });
	});

	test("the app's own user wins", () => {
		const custom = { name: 'Bot', color: '#000000' };
		expect(userOf({ user: custom }, people, 'ada')).toBe(custom);
	});

	test('a caret colour is stable per id and comes from the palette', () => {
		expect(caretColorOf('ada')).toBe(caretColorOf('ada'));
		expect(caretColorOf('ada')).toMatch(/^#[0-9a-f]{6}$/);
	});

	test('only the settings given are passed, as they are, with the presence user', () => {
		const token = () => 't';
		const props = collaborativeProps(
			{
				room: 'doc-42',
				url: 'wss://sync.example.com/rooms',
				offline: false,
				token
			},
			people,
			'grace'
		);

		expect(props).toEqual({
			room: 'doc-42',
			url: 'wss://sync.example.com/rooms',
			offline: false,
			token,
			user: { name: 'Grace Hopper', color: caretColorOf('grace') }
		});
		expect(props?.token).toBe(token);
	});

	test('an in-process CRDT backend without a room returns undefined for CollaborativeEdytor props', () => {
		const backend = {} as never;
		expect(collaborativeProps({ backend }, people, 'ada')).toBeUndefined();
	});
});
