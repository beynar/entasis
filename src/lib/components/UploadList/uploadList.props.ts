import type { Snippet } from 'svelte';
import type { WithAttachments } from '$lib/types/props.js';
import type { Density, Sizes } from '$lib/types/index.js';
import type { FileFormatSource } from '../FileFormat/fileFormat.formats.js';
import type { UploadListThemeProps } from './uploadList.theme.js';

export type UploadStatus = 'pending' | 'uploading' | 'uploaded' | 'failed';

export type UploadListItem = {
	/** Identifies the upload from one render to the next. */
	id: string | number;
	/** The file: a `File`, or any object with its `name`, and its `size` in bytes and MIME `type`. */
	file: FileFormatSource & { name: string; size?: number };
	/** Where the upload stands. */
	status: UploadStatus;
	/**
	 * Share already sent, from 0 to 100, while the status is `uploading`. Without it the bar moves
	 * without saying how far it is.
	 */
	progress?: number | null;
	/** Why the upload failed, in a few words. */
	error?: string;
};

export type UploadListVariant = 'bordered' | 'plain';

export type UploadListProps<Item extends UploadListItem = UploadListItem> = WithAttachments<{
	/**
	 * The uploads, in the order they are shown. The list draws them and reports what a person asks
	 * for; the app sends the files and updates the items.
	 */
	items: readonly Item[];
	/** Stops an upload that is pending or on its way. Without it those rows offer `onRemove`. */
	onCancel?: (item: Item) => void;
	/** Starts a failed upload again. */
	onRetry?: (item: Item) => void;
	/** Takes a file off the list. */
	onRemove?: (item: Item) => void;
	/** Accessible name of the list. Defaults to `Uploads`, in the page's language. */
	label?: string;
	/** One framed surface with a line between the rows, or rows alone. @default 'bordered' */
	variant?: UploadListVariant;
	/** Text, icon and button scale. @default 'normal' */
	size?: Sizes;
	/** Whitespace around each row. Defaults to the Theme density. */
	density?: Density;
	/** Replaces the icon of the file, for a thumbnail for instance. */
	icon?: Snippet<[{ item: Item }]>;
	/** More actions for a row, before the built-in ones. */
	actions?: Snippet<[{ item: Item }]>;
	/** Bindable reference to the root element. */
	ref?: HTMLDivElement | null;
	/** Additional classes for the root element. */
	class?: string;
	/** Theme overrides for the root, the rows and their parts. */
	theme?: UploadListThemeProps;
}>;
