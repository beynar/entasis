// The document editor's words, from the i18n catalog: colour names, slash menu group headings,
// table row names, block kind labels, and formatted comment timestamps.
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
			Colors: t.documentEditorGroupColor,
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

/** A block kind's localized label, by its v9 slug (`paragraph`, `heading1`, `bullet`, etc.). */
export const kindLabel = (t: Messages, slug: string): string =>
	(
		({
			paragraph: t.documentEditorParagraph,
			heading1: t.documentEditorHeading(1),
			heading2: t.documentEditorHeading(2),
			heading3: t.documentEditorHeading(3),
			bullet: t.documentEditorBulletedList,
			ordered: t.documentEditorNumberedList,
			todo: t.documentEditorTodoList,
			toggle: t.documentEditorToggleList,
			quote: t.documentEditorQuote,
			callout: t.documentEditorCallout,
			divider: t.documentEditorDivider,
			code: t.documentEditorCode,
			table: t.documentEditorTable,
			image: t.documentEditorImage,
			video: t.documentEditorVideo,
			audio: t.documentEditorAudio,
			file: t.documentEditorFile,
			embed: t.documentEditorEmbed,
			bookmark: t.documentEditorBookmark,
			equation: t.documentEditorBlockEquation,
			toc: t.documentEditorTableOfContents,
			page: t.documentEditorPage
		}) as Record<string, string>
	)[slug] ?? t.documentEditorBlock;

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
