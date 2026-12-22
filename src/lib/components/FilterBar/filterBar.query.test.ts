import { test, expect } from 'vitest';
import { createFilterPredicate, sameFilters, snapshot, updateGroup } from './filterBar.query.js';
import type { FilterQuery, FilterRule } from './filterBar.props.js';
const query: FilterQuery = {
	join: 'or',
	rules: [
		{ id: 'name', field: 'name', operator: 'startsWith', value: 'eva' },
		{
			id: 'active',
			join: 'and',
			rules: [
				{ id: '1', field: 'open', operator: 'eq', value: false },
				{ id: '2', field: 'count', operator: 'gte', value: 0 },
				{ id: '3', field: 'date', operator: 'lt', value: '2027-01-01' }
			]
		}
	]
};
test('grouped typed rules survive a round trip, including false, zero, dates and accented text', () => {
	const locked: FilterRule[] = [
		{ id: 'workspace', field: 'workspace', operator: 'eq', value: 'a' }
	];
	const match = createFilterPredicate(JSON.parse(JSON.stringify(query)), { locked, locale: 'fr' });
	expect(match({ name: 'Éva', workspace: 'b' })).toBe(false);
	expect(match({ name: 'Éva', workspace: 'a' })).toBe(true);
	const row = { workspace: 'a', open: false, count: 0, date: new Date(2026, 11, 31, 23, 59) };
	expect(match(row)).toBe(true);
	expect(match({ ...row, date: '2027-01-01' })).toBe(false);
	expect(match({ ...row, count: null })).toBe(false);
	expect(match({ ...row, count: '0' })).toBe(false);
});
test('an empty query does not limit rows, empty and missing values stay distinct from zero', () => {
	const match = createFilterPredicate<{ metadata: { email?: string | number } }>(
		{ join: 'and', rules: [{ id: 'email', field: 'email', operator: 'empty' }] },
		{ getValue: (row) => row.metadata.email }
	);
	expect(match({ metadata: {} })).toBe(true);
	expect(match({ metadata: { email: 0 } })).toBe(false);
	expect(createFilterPredicate({ join: 'or', rules: [] })({})).toBe(true);
});
test('saving a query detaches nested state and editing only copies the affected branch', () => {
	const copy = snapshot(query);
	expect(sameFilters(copy, query)).toBe(true);
	expect(copy.rules[1]).not.toBe(query.rules[1]);
	const next = updateGroup(copy, 'active', (group) => ({ ...group, join: 'or' }));
	expect(sameFilters(next, query)).toBe(false);
	expect(next.rules[0]).toBe(copy.rules[0]);
	expect(updateGroup(next, 'active', (group) => ({ ...group, rules: [] })).rules).toEqual([
		query.rules[0]
	]);
	expect(
		updateGroup(query, 'stale', () => {
			throw Error('missing group');
		})
	).toBe(query);
});
test('empty subgroups never bypass real rules in an OR expression', () => {
	const match = createFilterPredicate({
		join: 'or',
		rules: [{ id: 'empty', join: 'and', rules: [] }, query.rules[0]]
	});
	expect(match({ name: 'Lou' })).toBe(false);
	expect(match({ name: 'Evan' })).toBe(true);
});
