import { popoverDataAttributes, popoverCssVariables } from '../Popover/popover.attributes.js';
export const filterBarDataAttributes = {
	...popoverDataAttributes,
	'data-disabled': 'Present on a disabled filter bar.',
	'data-readonly': 'Present when the filters cannot be edited.',
	'data-locked': 'A restriction outside the editable query.',
	'data-join': 'One of and, or. Determines how a group combines its children.',
	'data-rule-id': 'The stable id of a rule.',
	'data-highlighted': 'Present on the highlighted action.'
} as const;
export type FilterBarDataAttribute = keyof typeof filterBarDataAttributes;
export const filterBarCssVariables = { ...popoverCssVariables } as const;
export type FilterBarCssVariable = keyof typeof filterBarCssVariables;
