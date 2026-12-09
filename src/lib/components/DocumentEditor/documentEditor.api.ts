// The narrow handle a DocumentEditor gives `bind:api` and its `header` and `footer` snippets. The
// edytor view behind it (its blocks, selection, plugins and document) is not public, so it can
// change without breaking a consumer.
import type { BlockSpec, JsonDoc } from 'edytor/core';
import type { JSONBlock } from 'edytor';

/** A heading of the document, as the outline and the palette's "Go to heading" list it. */
export type DocumentEditorHeading = {
	/** The heading block's id. */
	id: string;
	/** 1, 2 or 3. */
	level: number;
	/** Its plain text. */
	text: string;
};

/**
 * Where an insertion goes: after the block holding the caret, at the end of the document, or right
 * after the block (or heading) of that id, as its next sibling.
 */
export type DocumentEditorInsertPosition = 'caret' | 'end' | { after: string };

export interface DocumentEditorApi {
	/** Whether the editor is mounted and its document ready to read and edit. */
	readonly ready: boolean;
	/** Whether the document refuses edits (`readOnly`). */
	readonly readOnly: boolean;
	/** Whether the document is a shared one (`collaboration`). */
	readonly collaborative: boolean;
	/** Moves the focus into the document, its caret at the `start` or `end` (default: where it was). */
	readonly focus: (position?: 'start' | 'end') => void;
	/** The document as edytor v9's `JsonDoc`. */
	readonly getJSON: () => JsonDoc | undefined;
	/** The document's plain text, a block per line. */
	readonly getText: () => string;
	/** The document as markdown (loads edytor's converter on first use). */
	readonly exportMarkdown: () => Promise<string>;
	/** The document as HTML (loads edytor's converter on first use). */
	readonly exportHTML: () => Promise<string>;
	/** The headings of the document, in reading order. */
	readonly outline: () => DocumentEditorHeading[];
	/** Puts the caret at the start of block `id` and scrolls it into view; `false` when it is gone. */
	readonly goTo: (id: string) => boolean;
	/**
	 * Inserts `text` as paragraphs (one per line) after the caret's block, at the end or after a
	 * block; `false` when the document is read-only or not ready, or the block is gone.
	 */
	readonly insertText: (text: string, position?: DocumentEditorInsertPosition) => boolean;
	/** Inserts blocks (`BlockSpec` or legacy `JSONBlock`) after the caret's block, at the end or after a block. */
	readonly insertBlocks: (
		blocks: readonly (BlockSpec | JSONBlock)[],
		position?: DocumentEditorInsertPosition
	) => boolean;
	/** Opens the find bar (with `query` typed in); `false` without the `find` plugin. */
	readonly openFind: (query?: string) => boolean;
	/** Opens the command palette; `false` when `commandPalette` is off. */
	readonly openCommandPalette: () => boolean;
	/** Opens the version history panel; `false` without `history` or before the editor is ready. */
	readonly openHistory: () => boolean;
	/** Undoes this view's last edit. */
	readonly undo: () => void;
	/** Redoes this view's last undone edit. */
	readonly redo: () => void;
}
