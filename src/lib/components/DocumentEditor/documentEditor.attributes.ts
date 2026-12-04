/**
 * The styling hooks a DocumentEditor exposes. Attributes are presence attributes (`''` while the
 * state holds, omitted otherwise) unless the description says they carry a value. The document
 * itself carries edytor's own hooks (`data-edytor`, `data-edytor-block`, `data-edytor-type`…).
 */
export const documentEditorDataAttributes = {
	'data-entasis-document-editor': 'On the root: always present.',
	'data-size': "On the root: the `size` (`'small' | 'normal' | 'large'`).",
	'data-density': "On the root: the `density` (`'compact' | 'normal' | 'comfortable'`).",
	'data-full-width': 'On the root: present with `fullWidth`.',
	'data-readonly': 'On the root: present with `readOnly`.',
	'data-collaborative': 'On the root: present with `collaboration`.',
	'data-ready': 'On the root: present once the editor is mounted and its document ready.',
	'data-document-editor-menu':
		"On a menu's surface: which menu it is (`slash`, `mention`, `page`, `block`, `block-flyout`, `language`, `table`, `url-paste`, `callout-icons`).",
	'data-open': 'On each menu, bar, panel and card: present while it shows.',
	'data-side':
		'On each floating menu, bar and panel: the side of its anchor it sits on (`top`, `bottom`, `left`, `right`), after flipping.',
	'data-align':
		'On each floating menu, bar and panel: its alignment on that side (`start`, `center`, `end`).',
	'data-highlighted': "On a menu row: present while it is the keyboard's (or the pointer's) row.",
	'data-disabled': 'On a menu row that cannot run (a table row action with nowhere to go).',
	'data-current':
		"On a block menu, toolbar or language row: `'true'` on the block's current kind, colour or language.",
	'data-document-editor-handle': 'On the `+` and the grip beside a block: `add` or `grip`.',
	'data-draggable': "On a block's grip: `'true'` while the block can be dragged.",
	'data-document-editor-history':
		"On the version history panel (`''`) and on its preview's page (`preview`).",
	'data-document-editor-version': 'On a version of the history list: its key.',
	'data-selected': 'On the version of the history list being previewed.',
	'data-failed': "On the history's status line while its last outcome is a failure."
} as const;

/** The name of a DocumentEditor data attribute. */
export type DocumentEditorDataAttribute = keyof typeof documentEditorDataAttributes;

/** The CSS variables a theme may set on the editor (or above it) to change its geometry and type. */
export const documentEditorCssVariables = {
	'--document-editor-page-max': "The reading column's width (`708px`; `none` with `fullWidth`).",
	'--document-editor-gutter':
		'The room either side of the column, where the block handles sit (per `density`).',
	'--document-editor-head': 'The room above the first block (per `density`).',
	'--document-editor-tail':
		'The room under the last block, where a click lands at the end (per `density`).',
	'--document-editor-font-size': "The document's text size (per `size`)."
} as const;

/** The name of a DocumentEditor CSS variable. */
export type DocumentEditorCssVariable = keyof typeof documentEditorCssVariables;
