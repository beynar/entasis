import { describe, expect, test } from 'vitest';
import type { MatchableItem } from './match.js';
import { createItemRanker, splitByRanges } from './matchRank.js';

const order = (kind: 'literal' | 'near', items: MatchableItem[], query: string, locale = 'en') => {
	const ranker = createItemRanker({ locale });
	const match =
		kind === 'near' ? ranker.near(query) : (item: MatchableItem) => ranker.literal(item, query);
	return items
		.flatMap((item) => {
			const found = match(item);
			return found ? [{ item, rank: found.rank }] : [];
		})
		.sort((a, b) => a.rank - b.rank)
		.map(({ item }) => item.label);
};
const labels = (...names: string[]) => names.map((label) => ({ label }));
const marked = (kind: 'literal' | 'near', label: string, query: string, locale = 'en') => {
	const ranker = createItemRanker({ locale });
	const found = kind === 'near' ? ranker.near(query)({ label }) : ranker.literal({ label }, query);
	return splitByRanges(label, found?.ranges ?? [])
		.map((part) => (part.match ? `[${part.text}]` : part.text))
		.join('');
};

describe('literal matches', () => {
	test('go from the label itself to the middle of a word', () => {
		const items = [
			{ label: 'Portable' },
			{ label: 'Grid', keywords: ['table view'] },
			{ label: 'Rows', keywords: ['table'] },
			{ label: 'Data table' },
			{ label: 'Tables' },
			{ label: 'Table' }
		];
		expect(order('literal', items, 'table')).toEqual([
			'Table',
			'Tables',
			'Data table',
			'Rows',
			'Grid',
			'Portable'
		]);
	});

	test('of two alike, the word with less left to type comes first, then the order given', () => {
		const items = labels('Tabbar', 'Table of contents', 'Table', 'Tabs', 'Data tab');
		expect(order('literal', items, 'tab')).toEqual([
			'Tabs',
			'Table of contents',
			'Table',
			'Tabbar',
			'Data tab'
		]);
		const moves = labels('Move later', 'Move to', 'Remove', 'Unmoved');
		expect(order('literal', moves, 'move')).toEqual(['Move later', 'Move to', 'Remove', 'Unmoved']);
	});

	test('mark what answered, whatever the case and accents', () => {
		expect(marked('literal', 'Sortable table', 'tab')).toBe('Sortable [tab]le');
		expect(marked('literal', 'Crème brûlée', 'BRULEE')).toBe('Crème [brûlée]');
		expect(marked('literal', 'Crème brûlée'.normalize('NFD'), 'creme')).toBe(
			'[Crème] brûlée'.normalize('NFC')
		);
		expect(marked('literal', 'İzmir', 'izm', 'tr')).toBe('[İzm]ir');
		expect(marked('literal', '東京タワー', 'タワ')).toBe('東京[タワ]ー');
		expect(marked('literal', 'C++ guide', 'c++')).toBe('[C++] guide');
	});

	test('an empty label or keyword is skipped', () => {
		const items = [{ label: null }, { label: 'Save', keywords: ['', undefined as never, 'write'] }];
		expect(order('literal', items, 'write')).toEqual(['Save']);
		expect(order('near', items, 'wrote')).toEqual(['Save']);
	});

	test('found in a keyword alone, the label carries no mark', () => {
		const found = createItemRanker({ locale: 'en' }).literal(
			{ label: 'Launch', keywords: ['deploy'] },
			'deploy'
		);
		expect(found?.ranges).toEqual([]);
	});
});

describe('near matches', () => {
	test.each([
		['btn', 'Button', '[B]u[t]to[n]'],
		['selct', 'Select', '[Sel]e[ct]'],
		['setings', 'Settings', '[Set]t[ings]'],
		['calender', 'Calendar', '[Calendar]'],
		['dialgo', 'Dialog', '[Dialog]'],
		['carsousel', 'Carousel', '[Carousel]'],
		['nubmer', 'Animated number', 'Animated [number]'],
		['sort list', 'List to sort', '[List] to [sort]'],
		['éclir', 'Eclair', '[Ecl]a[ir]']
	])('%s finds %s', (query, label, expected) => {
		expect(marked('near', label, query)).toBe(expected);
	});

	test.each([
		['late', 'Date'],
		['zzz', 'Pizza'],
		['bt', 'Button'],
		['tables chairs', 'Tables'],
		['dropdown', 'Drawer'],
		['!!', 'Alert']
	])('%s does not find %s', (query, label) => {
		expect(order('near', labels(label), query)).toEqual([]);
	});

	test('a letter of its own in the locale stays a different letter', () => {
		expect(order('near', labels('Piña'), 'pina', 'es')).toEqual([]);
		expect(order('near', labels('Piña'), 'pina', 'en')).toEqual(['Piña']);
	});

	test('the label with the fewest other words comes first', () => {
		expect(order('near', labels('Toggle button', 'Button group', 'Button'), 'btn')).toEqual([
			'Button',
			'Toggle button',
			'Button group'
		]);
	});

	test('the label counts before a keyword', () => {
		const items = [{ label: 'Menu', keywords: ['settings'] }, { label: 'Settings page' }];
		expect(order('near', items, 'setings')).toEqual(['Settings page', 'Menu']);
	});
});
