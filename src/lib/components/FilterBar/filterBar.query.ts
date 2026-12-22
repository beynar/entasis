import { createListFilter } from '$lib/utils/listFilter.js';
import { getCalendarDateKey } from '../Form/Calendar/useCalendar.svelte.js';
import type { FilterPredicateOptions, FilterQuery, FilterRule } from './filterBar.props.js';

type Predicate<Row> = (row: Row) => boolean;
const empty = (value: unknown) =>
	value === undefined ||
	value === null ||
	value === '' ||
	(Array.isArray(value) && value.length === 0);

/** Compile once per query change, outside the row loop. An empty query imposes no restrictions. */
export function createFilterPredicate<Row = Record<string, unknown>>(
	query: FilterQuery,
	{
		locked = [],
		getValue = (row, key) => (row as Record<string, unknown>)[key],
		locale
	}: FilterPredicateOptions<Row> = {}
): Predicate<Row> {
	function comparison({ operator, value }: FilterRule): Predicate<unknown> {
		if (operator === 'empty') return empty;
		if (operator === 'notEmpty') return (actual) => !empty(actual);
		if (value === undefined) return () => false;
		if (operator === 'eq') return (actual) => actual === value;
		if (operator === 'neq') return (actual) => actual !== value;
		if (operator === 'contains' || operator === 'startsWith') {
			const match = createListFilter({ locale })[operator];
			return (actual) =>
				typeof actual === 'string' && typeof value === 'string' && match(actual, value);
		}
		if (typeof value === 'boolean') return () => false;
		const compare: Record<'lt' | 'gt' | 'lte' | 'gte', Predicate<string | number>> = {
			gt: (actual) => actual > value,
			gte: (actual) => actual >= value,
			lt: (actual) => actual < value,
			lte: (actual) => actual <= value
		};
		const test = compare[operator];
		return (actual) =>
			(typeof actual === 'number' || typeof actual === 'string') &&
			typeof actual === typeof value &&
			actual !== '' &&
			!!test &&
			test(actual);
	}
	function compile(rule: FilterRule): Predicate<Row> {
		const check = comparison(rule);
		return (row) => {
			const raw = getValue(row, rule.field);
			return check(
				raw instanceof Date
					? Number.isFinite(raw.getTime())
						? getCalendarDateKey(raw)
						: null
					: raw
			);
		};
	}
	function group({ rules, join }: FilterQuery): Predicate<Row> | undefined {
		const checks: Predicate<Row>[] = [];
		for (const node of rules) {
			const test = 'rules' in node ? group(node) : compile(node);
			if (test) checks.push(test);
		}
		if (!checks.length) return;
		if (checks.length === 1) return checks[0];
		const every = join === 'and';
		return (row) => {
			for (const check of checks) if (check(row) !== every) return !every;
			return every;
		};
	}
	const matches = group(query) ?? (() => true);
	if (!locked.length) return matches;
	const required = group({ join: 'and', rules: locked })!;
	return (row) => required(row) && matches(row);
}

/** Compare filter meaning, ignoring UI identity and cached labels. */
export const sameFilters = (a: FilterQuery, b: FilterQuery): boolean =>
	a === b ||
	(a.join === b.join &&
		a.rules.length === b.rules.length &&
		a.rules.every((node, i) => {
			const other = b.rules[i];
			if ('rules' in node) return 'rules' in other && sameFilters(node, other);
			return (
				!('rules' in other) &&
				node.field === other.field &&
				node.operator === other.operator &&
				node.value === other.value
			);
		}));

export const snapshot = ({ join, rules }: FilterQuery): FilterQuery => ({
	join,
	rules: rules.map((node) => ('rules' in node ? { id: node.id, ...snapshot(node) } : { ...node }))
});

/** Replace just the ancestry of a changed group. Prune a group when its last rule is removed. */
export function updateGroup(
	query: FilterQuery,
	id: string | undefined,
	edit: (group: FilterQuery) => FilterQuery
): FilterQuery {
	if (id === undefined) return edit(query);
	for (const [index, node] of query.rules.entries()) {
		if (!('rules' in node)) continue;
		const next = node.id === id ? edit(node) : updateGroup(node, id, edit);
		if (next === node) continue;
		const rules = query.rules.slice();
		if (next.rules.length) rules[index] = { ...next, id: node.id };
		else rules.splice(index, 1);
		return { ...query, rules };
	}
	return query;
}
