/** Styling hooks on the toast's list item. */
export const toastDataAttributes = {
	'data-color': 'The resolved semantic color.',
	'data-update-key': 'The number of updates received by this toast since it appeared.',
	'data-paused':
		'Present while a finite countdown is held by hover, keyboard focus, a press, a swipe or window inactivity.'
} as const;

export type ToastDataAttribute = keyof typeof toastDataAttributes;

export const toastCssVariables = {
	'--toast-duration':
		'The full duration of the current countdown as a CSS time in ms. Absent for a persistent toast.'
} as const;

export type ToastCssVariable = keyof typeof toastCssVariables;
