// The document editor's words, from the i18n catalog: what its menus, bars, panels and cards say
// (`chromeWords`), and the words edytor itself shows and announces (`edytorLabels`: kinds, marks,
// placeholders, the block menu's actions, tables, equations…), handed to `<Edytor labels>`.
import type { PartialLabels } from 'edytor';
import type { Messages } from '$lib/i18n/en.js';
import type { DocumentEditorColorName } from './documentEditor.chrome.js';

export const colorName = (t: Messages, name: DocumentEditorColorName) =>
	({
		default: t.documentEditorColorDefault,
		gray: t.documentEditorColorGray,
		brown: t.documentEditorColorBrown,
		orange: t.documentEditorColorOrange,
		yellow: t.documentEditorColorYellow,
		green: t.documentEditorColorGreen,
		blue: t.documentEditorColorBlue,
		purple: t.documentEditorColorPurple,
		pink: t.documentEditorColorPink,
		red: t.documentEditorColorRed
	})[name];

/** A slash menu section heading, by edytor's group key; others show as they are. */
export const groupName = (t: Messages, group: string) =>
	(
		({
			'Basic blocks': t.documentEditorGroupBasic,
			'Advanced blocks': t.documentEditorGroupAdvanced,
			Media: t.documentEditorGroupMedia,
			Layout: t.documentEditorGroupLayout,
			Color: t.documentEditorGroupColor,
			Inline: t.documentEditorGroupInline
		}) as Record<string, string>
	)[group] ?? group;

/** A table menu row's words, by its id. */
export const tableRowName = (t: Messages, id: string) =>
	(
		({
			'insert-above': t.documentEditorInsertAbove,
			'insert-below': t.documentEditorInsertBelow,
			'insert-left': t.documentEditorInsertLeft,
			'insert-right': t.documentEditorInsertRight,
			'move-up': t.documentEditorMoveUp,
			'move-down': t.documentEditorMoveDown,
			'move-left': t.documentEditorMoveLeft,
			'move-right': t.documentEditorMoveRight,
			'delete-row': t.documentEditorDeleteRow,
			'delete-column': t.documentEditorDeleteColumn
		}) as Record<string, string>
	)[id] ?? id;

/** A comment's time, in the catalog's locale. */
export const commentTime = (t: Messages, at: number) =>
	Number.isFinite(at)
		? new Intl.DateTimeFormat(t.locale, {
				month: 'short',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit'
			}).format(at)
		: '';

/** The words edytor shows and says in the view, from the catalog. Read once, when it mounts. */
export const edytorLabels = (t: Messages, placeholder?: string): PartialLabels => ({
	editor: {
		suggestion: t.documentEditorSuggestion,
		block: (kind: string) => t.documentEditorBlockOf(kind),
		blocks: (count: number) => t.documentEditorBlockCount(count),
		movedUp: (what: string) => t.documentEditorMovedUp(what),
		movedDown: (what: string) => t.documentEditorMovedDown(what),
		indented: (what: string) => t.documentEditorIndented(what),
		outdented: (what: string) => t.documentEditorOutdented(what),
		moved: (what: string) => t.documentEditorMoved(what),
		deleted: (what: string) => t.documentEditorDeleted(what)
	},
	suggestions: { notSuggested: t.documentEditorNotSuggested },
	richText: {
		kinds: {
			paragraph: t.documentEditorParagraph,
			heading1: t.documentEditorHeading(1),
			heading2: t.documentEditorHeading(2),
			heading3: t.documentEditorHeading(3),
			toggleHeading1: t.documentEditorToggleHeading(1),
			toggleHeading2: t.documentEditorToggleHeading(2),
			toggleHeading3: t.documentEditorToggleHeading(3),
			bulletedList: t.documentEditorBulletedList,
			numberedList: t.documentEditorNumberedList,
			todoList: t.documentEditorTodoList,
			toggleList: t.documentEditorToggleList,
			callout: t.documentEditorCallout,
			quote: t.documentEditorQuote,
			divider: t.documentEditorDivider
		},
		marks: {
			bold: t.documentEditorBold,
			italic: t.documentEditorItalic,
			underline: t.documentEditorUnderline,
			strike: t.documentEditorStrike,
			code: t.documentEditorCode
		},
		checkbox: t.documentEditorCheckboxDone,
		emptyBody: {
			toggle: t.documentEditorEmptyBody(t.documentEditorToggleKind),
			callout: t.documentEditorEmptyBody(t.documentEditorCalloutKind)
		},
		calloutIcon: { change: t.documentEditorChangeIcon, add: t.documentEditorAddIcon },
		placeholders: {
			heading: (level: number) => t.documentEditorHeading(level),
			toggleHeading: (level: number) => t.documentEditorToggleHeading(level),
			list: t.documentEditorListPlaceholder,
			todo: t.documentEditorTodoPlaceholder,
			toggle: t.documentEditorTogglePlaceholder,
			quote: t.documentEditorQuotePlaceholder,
			callout: t.documentEditorCalloutPlaceholder,
			caption: t.documentEditorCaptionPlaceholder,
			empty: placeholder ?? t.documentEditorEmptyPlaceholder
		}
	},
	blockMenu: {
		turnInto: t.documentEditorTurnInto,
		color: t.documentEditorColor,
		colors: {
			default: t.documentEditorColorDefault,
			gray: t.documentEditorColorGray,
			brown: t.documentEditorColorBrown,
			orange: t.documentEditorColorOrange,
			yellow: t.documentEditorColorYellow,
			green: t.documentEditorColorGreen,
			blue: t.documentEditorColorBlue,
			purple: t.documentEditorColorPurple,
			pink: t.documentEditorColorPink,
			red: t.documentEditorColorRed
		},
		colorText: (color: string) => t.documentEditorColorText(color),
		colorBackground: (color: string) => t.documentEditorColorBackground(color),
		copyLink: t.documentEditorCopyLink,
		duplicate: t.documentEditorDuplicate,
		moveUp: t.documentEditorMoveUp,
		moveDown: t.documentEditorMoveDown,
		delete: t.documentEditorDelete,
		ctrl: t.documentEditorCtrl,
		shift: t.documentEditorShift,
		deleteKey: t.documentEditorDeleteKey
	},
	image: { image: t.documentEditorImage },
	media: {
		embed: t.documentEditorEmbed,
		bookmark: t.documentEditorBookmark,
		file: t.documentEditorFile,
		video: t.documentEditorVideo,
		audio: t.documentEditorAudio,
		uploading: t.documentEditorUploading
	},
	code: { code: t.documentEditorCode },
	columns: {
		columns: (count: number) => t.documentEditorColumns(count),
		resize: t.documentEditorResizeColumns
	},
	page: { page: t.documentEditorPage, untitled: t.documentEditorUntitled },
	toc: {
		toc: t.documentEditorTableOfContents,
		untitled: t.documentEditorUntitled,
		empty: t.documentEditorTocEmpty
	},
	pageLink: { untitled: t.documentEditorUntitled },
	comments: { comment: t.documentEditorComment, sidebar: t.documentEditorComments },
	table: {
		table: t.documentEditorTable,
		headerRow: t.documentEditorHeaderRow,
		headerColumn: t.documentEditorHeaderColumn,
		fullWidth: t.documentEditorFullWidth,
		insertRowAbove: t.documentEditorInsertRowAbove,
		insertRowBelow: t.documentEditorInsertRowBelow,
		insertColumnLeft: t.documentEditorInsertColumnLeft,
		insertColumnRight: t.documentEditorInsertColumnRight,
		deleteRow: t.documentEditorDeleteRow,
		deleteColumn: t.documentEditorDeleteColumn,
		distributeColumns: t.documentEditorDistributeColumns,
		resize: t.documentEditorResizeColumn,
		emptyCell: t.documentEditorEmptyCell
	},
	equation: {
		block: t.documentEditorBlockEquation,
		inline: t.documentEditorInlineEquation,
		blockPlaceholder: t.documentEditorBlockEquationPlaceholder,
		inlinePlaceholder: t.documentEditorInlineEquationPlaceholder,
		invalid: t.documentEditorInvalidEquation
	}
});
