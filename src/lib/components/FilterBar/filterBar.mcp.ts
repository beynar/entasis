export const filterBarDescription = `
# FilterBar

Edit and save structured filters shared by tables, boards, calendars and lists.

## Usage

\`\`\`svelte
<script lang="ts">
  import { FilterBar, createFilterPredicate, type FilterQuery, type FilterField } from 'entasis/filter-bar';
  const fields: FilterField[] = [
    { key: 'name', label: 'Name' },
    { key: 'points', type: 'number', label: 'Points' }
  ];
  const tasks = [{ name: 'Write tests', points: 2 }, { name: 'Publish', points: 5 }];
  let query = $state<FilterQuery>({ join: 'and', rules: [] });
  const visible = $derived(tasks.filter(createFilterPredicate(query)));
</script>

<FilterBar {fields} bind:value={query} />
<p>{visible.length} tasks</p>
\`\`\`

## Props

- Each field has a unique key, a label, a type ('text', 'number', 'date', 'boolean' or 'select') and optional operators. A select field accepts Combobox items including an async source with an AbortSignal and optional getValueOption.
- value is a serializable FilterQuery with join ('and' or 'or') and rules. Each rule has a unique id, field, operator and optionally value and valueLabel. A group has an id, a join and its own rules. groupable defaults to true. defaultValue initializes the query and onValueChange receives an accepted edit.
- Operators are eq, neq, contains, startsWith, gt, gte, lt, lte, empty and notEmpty. Equality compares typed values exactly. Text searches respect locale. Date values are local YYYY-MM-DD strings. Row values can also be Date instances.
- Call createFilterPredicate(query, { locked, locale, getValue }) once per query change and pass the result to Array.filter. The default accessor reads row[field]. Empty groups are ignored. Pass the same locked rules to the bar and predicate to keep these conditions outside every user group and saved view. Enforce access restrictions on the server.
- views contain value, label and query. The active view matches the current filters. Bind view to distinguish identical filters. onViewChange receives the chosen view so the application can restore its layout. onSaveView receives a detached { label, query } snapshot for the application to store.
- variant is 'soft' or 'outline'. readOnly retains focus without editing. disabled prevents interaction. Use the horizontal arrow keys in the toolbar. Escape discards an open draft.
- size accepts 'small', 'normal' and 'large'. density follows theme spacing unless set to 'compact', 'normal' or 'comfortable'. color accepts a semantic role and inherits the default theme color. Pass theme to style individual parts and i18n to override the active locale.

## Styling hooks

The typed maps filterBarDataAttributes and filterBarCssVariables document the styling hooks. Use data-rule-id, data-join, data-locked, data-readonly, data-disabled and data-highlighted. The shared popup exposes data-open, data-closed, data-entering, data-exiting, data-side, data-align, data-anchor-hidden, data-modality, data-arrow, data-uncentered, data-popup-open and data-popup-side, with --available-width, --available-height, --anchor-width, --anchor-height and --transform-origin.
`;
