export { default as DocumentEditor } from './DocumentEditor.svelte';
export type {
	DocumentEditorCollaboration,
	DocumentEditorFormat,
	DocumentEditorPage,
	DocumentEditorPerson,
	DocumentEditorPluginKey,
	DocumentEditorPluginOptions,
	DocumentEditorPlugins,
	DocumentEditorProps,
	DocumentEditorValue
} from './documentEditor.props.js';
export type {
	DocumentEditorApi,
	DocumentEditorHeading,
	DocumentEditorInsertPosition
} from './documentEditor.api.js';
export {
	documentEditorCssVariables,
	documentEditorDataAttributes,
	type DocumentEditorCssVariable,
	type DocumentEditorDataAttribute
} from './documentEditor.attributes.js';
export {
	documentEditorTheme,
	setDocumentEditorTheme,
	useDocumentEditorTheme,
	type DocumentEditorTheme,
	type DocumentEditorThemeProps
} from './documentEditor.theme.js';
