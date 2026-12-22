import type { Colors, Density, Sizes } from '$lib/types/theme.js';
import type { Messages } from '$lib/i18n/en.js';
import type { ComboboxItemsSource, ComboboxProps } from '../Form/Combobox/combobox.props.js';
import type { FilterBarThemeProps } from './filterBar.theme.js';

export type FilterOperator =
	'eq' | 'neq' | 'contains' | 'startsWith' | 'gt' | 'gte' | 'lt' | 'lte' | 'empty' | 'notEmpty';
export type FilterField = {
	key: string;
	label: string;
	/** Defaults to the operators for this field type. */
	operators?: readonly FilterOperator[];
} & (
	| { type?: 'text' | 'number' | 'date' | 'boolean' }
	| { type: 'select'; items: ComboboxItemsSource; getValueOption?: ComboboxProps['getValueOption'] }
);

export type FilterRule = {
	/** Stable and unique throughout the query, including in groups. */
	id: string;
	field: string;
	operator: FilterOperator;
	/** Dates are local calendar days in YYYY-MM-DD format. */
	value?: string | number | boolean;
	/** Display label retained for remote options. Does not participate in comparisons. */
	valueLabel?: string;
};
export type FilterGroup = FilterQuery & { id: string };
export type FilterQuery = { join: 'and' | 'or'; rules: readonly (FilterRule | FilterGroup)[] };
export type FilterView = { value: string; label: string; query: FilterQuery };
export type FilterPredicateOptions<Row> = {
	/** These restrictions are always combined with AND, outside the editable query. */
	locked?: readonly FilterRule[];
	getValue?: (row: Row, field: string) => unknown;
	locale?: string;
};
export type FilterBarProps = {
	/** Field keys, labels, value types, allowed operators and option sources. */
	fields: readonly FilterField[];
	/** Bindable query containing the join mode and a tree of rules. */
	value?: FilterQuery;
	/** Initial editable query. Defaults to an empty AND group. */
	defaultValue?: FilterQuery;
	/** Receive the next query after an edit, removal, reset or view change. */
	onValueChange?: (query: FilterQuery) => void;
	/** Displayed separately. Excluded from edits, saved views and Clear filters. */
	locked?: readonly FilterRule[];
	/** Named queries that users can restore from the saved views picker. */
	views?: readonly FilterView[];
	/** When two views have identical filters, prefer this one if it matches. Pass null to mark an unsaved layout. */
	view?: string | null;
	/** Receive the selected view to restore additional application state. */
	onViewChange?: (view: FilterView) => void;
	/** Persistence and additional state such as sort and columns stay in the application. */
	onSaveView?: (snapshot: Pick<FilterView, 'query' | 'label'>) => void;
	/** Show the action for creating nested groups. Defaults to true. */
	groupable?: boolean;
	/** Prevent interaction and remove the control from keyboard navigation. */
	disabled?: boolean;
	/** Keep the current value focusable and prevent edits. */
	readOnly?: boolean;
	/** Use a tinted fill or an outline for individual rules. */
	variant?: 'soft' | 'outline';
	/** Semantic color role. Defaults to the active theme color. */
	color?: Colors;
	/** Control size. Defaults to normal. */
	size?: Sizes;
	/** Internal spacing. Inherits the theme density unless set explicitly. */
	density?: Density;
	/** Classes added to the root element. */
	class?: string;
	/** Overrides for individual component parts. */
	theme?: FilterBarThemeProps;
	/** Override localized labels and announcements for this component. */
	i18n?: Partial<Messages>;
};
