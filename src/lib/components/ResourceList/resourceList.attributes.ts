/**
 * Styling hooks written by ResourceList. Presence attributes are set while the state holds and
 * omitted otherwise; valued attributes document their set of values.
 */
export const resourceListDataAttributes = {
	'data-color':
		'On the root: the resolved semantic accent color role; on a status dot: the status color role.',
	'data-size': 'On the root: the resolved `size` (`small`, `normal`, or `large`).',
	'data-density': 'On the root: the resolved `density` (`compact`, `normal`, or `comfortable`).',
	'data-variant': 'On the root: the surface `variant` (`plain`, `surface`, or `bordered`).',
	'data-selection-mode':
		'On the root: the active `selectionMode` (`none`, `single`, or `multiple`).',
	'data-modality':
		'On the root: `keyboard` or `pointer`, the last input modality that moved focus in the list.',
	'data-loading': 'On the root: present while `loading` is true.',
	'data-disabled':
		'On the root or a row: present while the list or that individual row is disabled.',
	'data-section': 'On a section group wrapper: the section `id`.',
	'data-collapsed': 'On a collapsible section wrapper: present while the section is collapsed.',
	'data-open': 'On a section items panel: present while the section is expanded.',
	'data-closed': 'On a section items panel: present while the section is collapsed.',
	'data-entering': 'On a section items panel: present while the expand transition is running.',
	'data-exiting': 'On a section items panel: present while the collapse transition is running.',
	'data-row-id': 'On a row and its option: the stable item `id`.',
	'data-selected': 'On a row and its option: present while the item is selected.',
	'data-highlighted':
		'On a section header, row, or option: present while that stop holds the roving keyboard highlight.',
	'data-active': 'On a row and its option: present while `item.id === activeId`.',
	'data-indeterminate':
		'On a section select-all checkbox: present while some (but not all) enabled items in that section are selected.'
} as const;

/** The name of a ResourceList data attribute. */
export type ResourceListDataAttribute = keyof typeof resourceListDataAttributes;

/**
 * ResourceList defines no runtime CSS custom properties of its own; theming flows through
 * `resourceListTheme` and the shared theme tokens.
 */
export const resourceListCssVariables = {} as const;

/** The name of a ResourceList CSS variable. */
export type ResourceListCssVariable = keyof typeof resourceListCssVariables;
