export const wheelPickerDataAttributes = {
	'data-disabled': 'On the wheel when disabled or empty.',
	'data-readonly': 'On a read-only wheel.',
	'data-dragging': 'On the wheel during a pointer drag.',
	'data-highlighted': 'On the active option in the center band.',
	'data-selected': 'On the selected option.'
} as const;

export const wheelPickerCssVariables = {
	'--wheel-row-height': 'Height of one row and of the selection band, set by size.'
} as const;

export type WheelPickerDataAttribute = keyof typeof wheelPickerDataAttributes;
export type WheelPickerCssVariable = keyof typeof wheelPickerCssVariables;
