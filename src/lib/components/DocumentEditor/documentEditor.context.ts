// What the document editor hands its chrome menus and islands. `DocumentEditorChrome` renders
// inside the tree and forwards all contexts (Theme, i18n, and this one) to dynamically mounted
// islands (`DocumentEditorCodeHeader`, `DocumentEditorMediaEmpty`) via `getAllContexts()`.
import { getContext, setContext } from 'svelte';
import type { DocumentEditorMessages } from './documentEditor.words.js';
import type { Sizes } from '$lib/types/theme.js';
import type { useDocumentEditorTheme } from './documentEditor.theme.js';

export type DocumentEditorClasses = ReturnType<typeof useDocumentEditorTheme>;

export type DocumentEditorUi = {
	/** The catalog, with the editor's `i18n` overrides. */
	readonly t: DocumentEditorMessages;
	readonly size: Sizes;
	readonly classes: DocumentEditorClasses;
	/** The people of mentions and comments, by id. */
	readonly person: (id: string) => { label: string; avatar?: string; color?: string } | undefined;
};

const KEY = Symbol('entasis.documentEditor');

export const setDocumentEditorUi = (ui: DocumentEditorUi) => setContext(KEY, ui);

export const useDocumentEditorUi = (): DocumentEditorUi => {
	const ui = getContext<DocumentEditorUi | undefined>(KEY);
	if (!ui) throw new Error('A DocumentEditor menu renders inside a DocumentEditor.');
	return ui;
};
