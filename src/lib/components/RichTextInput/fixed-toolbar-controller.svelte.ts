import type { Editor } from 'edytor/core';
import { readAIComposerSelectionState } from './composer/selection-formatting.js';
import { SelectionToolbar } from './composer/selection-toolbar.svelte.js';

type RichTextInputFixedToolbarOptions = {
	editor: Editor | null;
	rootElement: HTMLElement | null;
	enabled: boolean;
};

export class RichTextInputFixedToolbarController extends SelectionToolbar<RichTextInputFixedToolbarOptions> {
	update() {
		const { editor, rootElement, enabled } = this.options();
		this.selection = enabled
			? readAIComposerSelectionState(editor, rootElement, { requireText: false })
			: null;
	}
}
