import { isCivilDateOnly } from '$lib/scheduling/civilDate.js';
import type { Messages } from '$lib/i18n/en.js';
import * as en from '$lib/i18n/en.messages.js';
import { formatDateCached } from '$lib/utils/intl.js';
import { parseLocalDate } from '$lib/utils/localDate.js';
import type { FilterField, FilterOperator, FilterRule } from './filterBar.props.js';

/** The English words this module shows; a component spreads them into its own. */
export const FILTER_RULE_I18N = {
	filterContains: en.filterContains,
	filterEmpty: en.filterEmpty,
	filterNo: en.filterNo,
	filterNotEmpty: en.filterNotEmpty,
	filterStartsWith: en.filterStartsWith,
	filterYes: en.filterYes,
	locale: en.locale
};

export type FilterRuleMessages = Pick<Messages, keyof typeof FILTER_RULE_I18N>;

export type EditorTarget =
	| { kind: 'save' }
	| { kind: 'rule'; group?: string; rule?: FilterRule }
	| { kind: 'group'; group?: string };

const equality: FilterOperator[] = ['eq', 'neq', 'empty', 'notEmpty'];
const ordered: FilterOperator[] = ['eq', 'neq', 'lt', 'lte', 'gt', 'gte', 'empty', 'notEmpty'];
const text: FilterOperator[] = ['contains', 'startsWith', ...equality];
export function operatorsFor(field: FilterField) {
	if (field.operators?.length) return field.operators;
	if (field.type === 'number' || field.type === 'date') return ordered;
	return field.type === 'select' || field.type === 'boolean' ? equality : text;
}
export const operatorLabels = (t: FilterRuleMessages): Record<FilterOperator, string> => ({
	eq: '=',
	neq: '≠',
	contains: t.filterContains,
	startsWith: t.filterStartsWith,
	gt: '>',
	gte: '≥',
	lt: '<',
	lte: '≤',
	empty: t.filterEmpty,
	notEmpty: t.filterNotEmpty
});

export const readDay = (value: FilterRule['value']) =>
	isCivilDateOnly(value) ? parseLocalDate(value) : null;

export function displayValue(
	field: FilterField | undefined,
	rule: FilterRule,
	t: FilterRuleMessages
) {
	const { value, operator } = rule;
	if (operator === 'empty' || operator === 'notEmpty' || value === undefined) return '';
	if (typeof value === 'boolean') return value ? t.filterYes : t.filterNo;
	if (field?.type === 'date') {
		const date = readDay(value);
		return date ? formatDateCached(date, t.locale, { dateStyle: 'medium' }) : String(value);
	}
	if (field?.type === 'select' && Array.isArray(field.items)) {
		for (const option of field.items) {
			if ('items' in option) {
				const match = option.items.find((item) => item.value === value);
				if (match) return match.label;
			} else if (option.value === value) return option.label;
		}
	}
	return rule.valueLabel ?? String(value);
}
