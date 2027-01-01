import type { InputProps } from '../Field/field.js';
import type { TimeInputThemeProps } from './timeInput.theme.js';
import type { TimeBounds, TimeFormat } from './timeInputValue.js';

export type TimeInputProps = InputProps<'time'> & {
	/** Present the picker in a bottom sheet on small screens. Defaults to false. */
	mobileSheet?: boolean;
	/** Placeholder text shown in the masked input; defaults to the `format` string. */
	placeholder?: string;
	/** Unit for the numeric value: minutes, seconds, or milliseconds since midnight. */
	as?: 'minuteSinceMidnight' | 'secondSinceMidnight' | 'millisecondSinceMidnight';
	/** Parts of the hour shown and typed, such as `HH:MM`, `HH:MM:SS` or `HH:MM AA`. */
	format?: TimeFormat;
	/** Largest value one can type in each part. */
	maxValues?: TimeBounds;
	/** Smallest value one can type in each part. */
	minValues?: TimeBounds;
	/** Theme overrides for the time input and its field container. */
	theme?: TimeInputThemeProps & InputProps<'time'>['theme'];
};
