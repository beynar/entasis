// What the document editor hands its menus. edytor mounts each menu in its overlay with Svelte's
// `mount()`, outside the component tree, so the editor passes every context it sees (the Theme,
// the i18n catalog, its own) through `DocumentEditorContext`, and the menus read this one.
import { getContext, setContext } from 'svelte';
import type { Messages } from '$lib/i18n/en.js';
import type { Sizes } from '$lib/types/theme.js';
import type { useDocumentEditorTheme } from './documentEditor.theme.js';

export type DocumentEditorClasses = ReturnType<typeof useDocumentEditorTheme>;

export type DocumentEditorUi = {
	/** The catalog, with the editor's `i18n` overrides. */
	readonly t: Messages;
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
