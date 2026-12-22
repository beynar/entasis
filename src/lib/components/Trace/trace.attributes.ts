export const traceDataAttributes = {
	'data-highlighted': 'Present on the keyboard-highlighted operation.',
	'data-view': 'The current steps or timeline view.',
	'data-status': 'The state of an operation at the current playback position.',
	'data-selected': 'Present on the inspected operation.',
	'data-disabled': 'Present on a disabled row.',
	'data-depth': 'Nesting level, starting at zero.'
} as const;
export type TraceDataAttribute = keyof typeof traceDataAttributes;
export const traceCssVariables = {
	'--trace-depth': 'Nesting level of the operation.',
	'--trace-start': 'Relative start position of each timeline bar.',
	'--trace-width': 'Elapsed width of each timeline bar.'
} as const;
export type TraceCssVariable = keyof typeof traceCssVariables;
