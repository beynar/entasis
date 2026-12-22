import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Density, Sizes } from '$lib/types/theme.js';
import type { Messages } from '$lib/i18n/en.js';
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { TraceThemeProps } from './trace.theme.js';

export type TraceStatus = 'pending' | 'running' | 'success' | 'error' | 'skipped';
export type TraceView = 'steps' | 'timeline';
export interface TraceItem {
	/** Stable and unique throughout this trace, including nested operations. */
	id: string;
	label: string;
	/** Milliseconds from the start of the entire run, including for child operations. */
	start: number;
	/** Omit while running. */
	end?: number;
	status?: TraceStatus;
	detail?: string;
	color?: Colors;
	children?: readonly TraceItem[];
}
export interface TraceItemPayload<Item extends TraceItem = TraceItem> {
	item: Item;
	status: TraceStatus;
	start: number;
	end: number;
	duration: number;
	depth: number;
}
export type TraceProps = WithAttachments<
	Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'class' | 'children'> & {
		/** Operations in display order, with stable ids and a shared time origin. */
		items: readonly TraceItem[];
		/** Use steps for a list or timeline for aligned operation intervals. */
		view?: TraceView;
		/** Currently inspected operation. Selecting it again clears the selection. */
		value?: string | null;
		/** Initial inspected id when value is omitted. */
		defaultValue?: string | null;
		/** Receive the inspected id, or null when the user closes its details. */
		onValueChange?: (value: string | null) => void;
		/** Playback position, in milliseconds. Clips the timeline and hides future results. */
		elapsed?: number;
		/** Epoch milliseconds. Drives one shared clock while operations run unless elapsed is provided. */
		startedAt?: number;
		/** Fixed scale for a timeline that will receive more events. */
		duration?: number;
		/** Accessible name of the operations list. */
		label?: string;
		/** Control size. Defaults to normal. */
		size?: Sizes;
		/** Internal spacing. Inherits the theme density unless set explicitly. */
		density?: Density;
		/** Prevent interaction and remove the control from keyboard navigation. */
		disabled?: boolean;
		/** Custom content for the selected operation, including its projected status and timing. */
		detail?: Snippet<[TraceItemPayload]>;
		/** Format an interval in milliseconds for the timeline and operation rows. */
		formatDuration?: (milliseconds: number) => string;
		/** Classes added to the root element. */
		class?: string;
		/** Overrides for individual component parts. */
		theme?: TraceThemeProps;
		/** Override localized labels and announcements for this component. */
		i18n?: Partial<Messages>;
		/** Bindable reference to the root element. */
		ref?: HTMLDivElement | null;
	}
>;
