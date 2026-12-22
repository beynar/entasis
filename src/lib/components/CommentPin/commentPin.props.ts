import type { Snippet } from 'svelte';
import type { AvatarItem } from '../Avatar/avatar.props.js';
import type { Colors, Sizes } from '$lib/types/theme.js';
import type { Messages } from '$lib/i18n/en.js';
import type { OpenChangeHandler } from '$lib/utils/openChange.js';
import type { PopoverProps } from '../Popover/popover.props.js';
import type { CommentPinThemeProps } from './commentPin.theme.js';

export interface CommentPinItem {
	id: string;
	/** Physical coordinates in percent of the positioned parent, measured from its top left. */
	x: number;
	y: number;
	label: string;
	author?: AvatarItem;
	unread?: number;
	resolved?: boolean;
	disabled?: boolean;
	color?: Colors;
}
export interface CommentPinPayload<Item extends CommentPinItem = CommentPinItem> {
	item: Item;
	close: () => void;
}
export interface CommentPinMovePayload<Item extends CommentPinItem = CommentPinItem> {
	item: Item;
	/** Physical horizontal coordinate in percent of the positioned parent (0–100). */
	x: number;
	/** Physical vertical coordinate in percent of the positioned parent (0–100). */
	y: number;
}
export type CommentPinProps<Item extends CommentPinItem = CommentPinItem> = Pick<
	PopoverProps,
	'position' | 'arrow' | 'collisionBoundary' | 'shiftBoundary' | 'mobileSheet'
> & {
	/** One overlay is shared by all pins on the surface. */
	items: readonly Item[];
	/** Coalesce nearby markers within this distance in CSS pixels. Off by default. */
	clusterRadius?: number;
	/** Open a shared anchored popover or a modal dialog. */
	presentation?: 'popover' | 'dialog';
	/** Bindable visibility of the active thread. */
	open?: boolean;
	/** Initial visibility when open is omitted. */
	defaultOpen?: boolean;
	/** Called before a user-driven visibility change. Call details.cancel() to refuse it. */
	onOpenChange?: OpenChangeHandler;
	/** Called when the overlay has finished opening. */
	onAfterOpen?: () => void;
	/** Called when the overlay has finished closing. */
	onAfterClose?: () => void;
	/** Allow dragging individual markers (and nudging with arrow keys). Defaults to true when onMove is provided. */
	draggable?: boolean;
	/** Called with the marker and its clamped percentage coordinates (0–100) after a drag or arrow-key nudge. */
	onMove?: (payload: CommentPinMovePayload<Item>) => void;
	/** Application-owned discussion, reply form and resolution actions. */
	children: Snippet<[CommentPinPayload<Item>]>;
	/** Replace the face of each marker with content for the corresponding thread. */
	marker?: Snippet<[Item]>;
	/** Control size. Defaults to normal. */
	size?: Sizes;
	/** Semantic color role. Defaults to the active theme color. */
	color?: Colors;
	/** Classes added to the root element. */
	class?: string;
	/** Overrides for individual component parts. */
	theme?: CommentPinThemeProps;
	/** Override localized labels and announcements for this component. */
	i18n?: Partial<Messages>;
};
