import type { Editor } from 'edytor/core';
import {
	applyAIComposerSelectionBlock,
	applyAIComposerSelectionFormat,
	applyAIComposerSelectionLink,
	applyAIComposerSelectionList,
	type AIComposerSelectionBlockType,
	type AIComposerSelectionFormat,
	type AIComposerSelectionFormats,
	type AIComposerSelectionListType,
	type AIComposerSelectionState
} from './selection-formatting.js';

type SelectionToolbarOptions = {
	editor: Editor | null;
	rootElement: HTMLElement | null;
};

const noFormats: AIComposerSelectionFormats = {
	bold: false,
	italic: false,
	code: false,
	strikethrough: false,
	highlight: false
};

/**
 * What a formatting toolbar shows of the selection, and what its buttons do to it: the fixed
 * toolbar and the one that floats over selected words.
 */
export abstract class SelectionToolbar<Options extends SelectionToolbarOptions> {
	protected selection = $state<AIComposerSelectionState | null>(null);

	constructor(protected options: () => Options) {}

	/** Reads the selection again. */
	abstract update(): void;

	get formats() {
		return this.selection?.formats ?? noFormats;
	}

	get blockType() {
		return this.selection?.blockType ?? 'paragraph';
	}

	get listType() {
		return this.selection?.listType ?? null;
	}

	get linkUrl() {
		return this.selection?.linkUrl ?? '';
	}

	format(format: AIComposerSelectionFormat) {
		this.apply((editor, selection) => applyAIComposerSelectionFormat(editor, selection, format));
	}

	list(listType: AIComposerSelectionListType) {
		this.apply((editor, selection) => applyAIComposerSelectionList(editor, selection, listType));
	}

	block(blockType: AIComposerSelectionBlockType) {
		this.apply((editor, selection) => applyAIComposerSelectionBlock(editor, selection, blockType));
	}

	link(url: string | null) {
		this.apply((editor, selection) => applyAIComposerSelectionLink(editor, selection, url));
	}

	reset() {
		this.selection = null;
	}

	/** Runs a change on the selection, then gives focus back to the text. */
	private apply(
		change: (editor: Editor, selection: AIComposerSelectionState['selection']) => void
	) {
		const { editor, rootElement } = this.options();
		if (!editor || !this.selection) return;
		change(editor, this.selection.selection);
		rootElement?.focus({ preventScroll: true });
	}
}
