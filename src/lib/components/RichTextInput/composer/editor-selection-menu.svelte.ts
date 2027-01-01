import type { Editor } from 'edytor/core';
import { readAIComposerSelectionState } from './selection-formatting.js';
import { SelectionToolbar } from './selection-toolbar.svelte.js';

type AIComposerSelectionMenuOptions = {
	editor: Editor | null;
	rootElement: HTMLElement | null;
	suggestionMenuOpen: boolean;
	disabled: boolean;
};

export class AIComposerSelectionMenuController extends SelectionToolbar<AIComposerSelectionMenuOptions> {
	private dismissedSignature = $state<string | null>(null);
	private linkEditing = $state(false);

	get open() {
		const options = this.options();
		return !!this.selection && !options.suggestionMenuOpen && !options.disabled;
	}

	update() {
		const options = this.options();
		if (options.suggestionMenuOpen || options.disabled) {
			this.clear();
			return;
		}

		const nextSelection = readAIComposerSelectionState(options.editor, options.rootElement);
		if (!nextSelection) {
			if (this.linkEditing) return;
			// Closed for that selection: the same words selected again bring the toolbar back.
			this.reset();
			return;
		}

		if (nextSelection.signature === this.dismissedSignature) {
			this.selection = null;
			return;
		}

		this.dismissedSignature = null;
		this.selection = nextSelection;
	}

	close() {
		this.dismissedSignature = this.selection?.signature ?? null;
		this.clear();
	}

	setLinkEditing(isEditing: boolean) {
		this.linkEditing = isEditing;
	}

	override reset() {
		this.clear();
		this.dismissedSignature = null;
	}

	override link(url: string | null) {
		if (this.selection) this.linkEditing = false;
		super.link(url);
	}

	private clear() {
		this.selection = null;
		this.linkEditing = false;
	}
}
