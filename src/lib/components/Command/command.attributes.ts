import { dialogCssVariables, dialogDataAttributes } from '../Dialog/dialog.attributes.js';

export const commandDataAttributes = {
	...dialogDataAttributes,
	'data-value': 'The command value on an option.',
	'data-highlighted': 'Present on the current option.',
	'data-selected': 'Present on the active descendant of the search input.',
	'data-disabled': 'Present on disabled options.'
} as const;
export type CommandDataAttribute = keyof typeof commandDataAttributes;
export const commandCssVariables = dialogCssVariables;
export type CommandCssVariable = keyof typeof commandCssVariables;
