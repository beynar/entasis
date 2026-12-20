import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Sizes } from '$lib/types/theme.js';
import type { WheelPickerThemeProps } from './wheelPicker.theme.js';

export type WheelPickerItem<T extends string | number = string | number> =
	T | { value: T; label: string };

export type WheelPickerProps<T extends string | number = string | number> = WithAttachments<{
	/** Accessible name of the wheel. */
	label: string;
	/** Ordered choices. Each value must be unique. */
	items: readonly WheelPickerItem<T>[];
	/** Bindable selection. Pass null to preview the first row without selecting it. */
	value?: T | null;
	/** Initial selection if value is omitted. Defaults to the first item. */
	defaultValue?: T | null;
	/** Fires when the user selects a different value, including while rolling. */
	onValueChange?: (value: T) => void;
	/** Number of rows on the drum. Odd, from 3 to 11. Defaults to 7. */
	visibleCount?: number;
	/** Wrap at both ends when the drum has more items than visible rows. */
	loop?: boolean;
	/** Row height and text scale. */
	size?: Sizes;
	/** Semantic role of the selection band. */
	color?: Colors;
	/** Appearance of the selection band. */
	variant?: 'soft' | 'outline';
	/** Keep the current selection focusable but prevent edits. */
	readOnly?: boolean;
	/** Prevent interaction and remove the wheel from the Tab order. */
	disabled?: boolean;
	/** Additional root classes. */
	class?: string;
	/** Class overrides for the wheel parts. */
	theme?: WheelPickerThemeProps;
}>;
