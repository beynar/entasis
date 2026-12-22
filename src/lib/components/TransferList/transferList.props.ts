import type { Snippet } from 'svelte';
import type { InputProps } from '../Form/Field/field.js';
import type { Messages } from '$lib/i18n/en.js';
import type { Colors } from '$lib/types/theme.js';
import type { TransferListThemeProps } from './transferList.theme.js';

export interface TransferListItem {
	/** Stable, unique id, independent of the label. */
	value: string;
	label: string;
	description?: string;
	keywords?: readonly string[];
	disabled?: boolean;
}
export type TransferSide = 'source' | 'target';
export type TransferListProps<Item extends TransferListItem = TransferListItem> = Omit<
	InputProps<'checkboxes'>,
	'value' | 'defaultValue' | 'onValueChange' | 'theme'
> & {
	/** Rows in display order. Each value must be unique across both lists. */
	items: readonly Item[];
	/** Values on the target side. Checking a row does not transfer it. */
	value?: string[] | null;
	/** Initial assigned values when value is omitted. */
	defaultValue?: string[];
	/** Called once with the complete assignment after each accepted transfer. */
	onValueChange?: (value: string[]) => void;
	/** Accessible heading of the available items list. */
	sourceLabel?: string;
	/** Accessible heading of the assigned items list. */
	targetLabel?: string;
	/** Show a search field in each pane. Defaults to true. */
	searchable?: boolean;
	/** Optional independent page length per pane. Search covers all pages. */
	pageSize?: number;
	/** Allow pointer transfers. Buttons and keyboard shortcuts remain available if false. */
	draggable?: boolean;
	/** Semantic color role. Defaults to the active theme color. */
	color?: Colors;
	/** Outline or soft background for the two panels. */
	variant?: 'outline' | 'soft';
	/** Render a non-interactive row body using the original item. */
	item?: Snippet<[Item]>;
	/** Override localized labels and announcements for this component. */
	i18n?: Partial<Messages>;
	/** Overrides for individual component parts. */
	theme?: TransferListThemeProps;
};
