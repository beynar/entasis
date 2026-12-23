import type { Snippet } from 'svelte';
import type { WithAttachments } from '$lib/types/props.js';
import type { Colors, Sizes } from '$lib/types/theme.js';
import type { FileFormatSource } from './fileFormat.formats.js';
import type { FileFormatThemeProps } from './fileFormat.theme.js';

export type FileFormatVariant = 'solid' | 'soft' | 'outline';

export type FileFormatProps = WithAttachments<{
	/**
	 * The file: a `File`, or any object with a `name`, a MIME `type` or both. Its extension
	 * decides the format, and its type does when the extension says nothing.
	 */
	file?: FileFormatSource;
	/** A file name, when there is no `file`. It wins over the name of `file`. */
	name?: string;
	/** The format itself, such as `pdf`. It wins over `file` and `name`. */
	format?: string;
	/**
	 * How the page is painted: filled, tinted, or a sheet with a border.
	 * @default 'solid'
	 */
	variant?: FileFormatVariant;
	/**
	 * A colour role in place of the format's own colour. `neutral` keeps a long list quiet.
	 */
	color?: Colors;
	/**
	 * `small` is 24 pixels wide, `normal` 40 and `large` 64. A class sets any other size
	 * (`size-12`). The format is printed from 36 pixels up; below, the glyph stands alone.
	 * @default 'normal'
	 */
	size?: Sizes;
	/** A glyph in place of the format's own, such as an icon of `entasis/icons`. */
	icon?: Snippet<[{ size?: number | string }]>;
	/** Accessible name. Defaults to the format, such as `PDF file`, in the page's language. */
	label?: string;
	/**
	 * Hides it from assistive technology. For a file whose name is written beside it.
	 * @default false
	 */
	decorative?: boolean;
	/** Bindable reference to the root element. */
	ref?: HTMLSpanElement | null;
	/** Additional classes for the root element. */
	class?: string;
	/** Theme overrides for the root, the page, the fold, the glyph and the printed format. */
	theme?: FileFormatThemeProps;
}>;
