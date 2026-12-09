import {
	blocksInRange,
	isCollapsed,
	orderedRange,
	setMark,
	toggleMark,
	type ContentRun,
	type Editor,
	type Marks,
	type Selection
} from 'edytor/core';
import type { AnchoredReference } from '../anchored-reference.js';
import type { RichTextInputFormat } from '../richTextInput.props.js';

export type AIComposerSelectionFormat = 'bold' | 'italic' | 'code' | 'strikethrough' | 'highlight';
export type AIComposerSelectionListType = 'bullet' | 'number';
export type AIComposerSelectionBlockType =
	'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'quote';

export type AIComposerSelectionFormats = Record<AIComposerSelectionFormat, boolean>;

/** The editor's selection, kept so a toolbar can act on it after taking focus (the link field). */
type SavedSelection = Selection;

export type AIComposerSelectionState = {
	anchor: AnchoredReference | null;
	selection: SavedSelection;
	signature: string;
	linkUrl: string;
	formats: AIComposerSelectionFormats;
	blockType: AIComposerSelectionBlockType;
	listType: AIComposerSelectionListType | null;
};

type ReadSelectionOptions = {
	requireText?: boolean;
	requireAnchor?: boolean;
};

export const AI_COMPOSER_DEFAULT_RICH_TEXT_FORMATS: RichTextInputFormat[] = [
	'bold',
	'italic',
	'code',
	'link',
	'bulletList',
	'orderedList'
];

export const AI_COMPOSER_ALL_RICH_TEXT_FORMATS: RichTextInputFormat[] = [
	'bold',
	'italic',
	'code',
	'strikethrough',
	'highlight',
	'link',
	'bulletList',
	'orderedList',
	'heading1',
	'heading2',
	'heading3',
	'quote'
];

/** The editor's mark for each toolbar format. */
const MARKS: Record<AIComposerSelectionFormat, string> = {
	bold: 'bold',
	italic: 'italic',
	code: 'code',
	strikethrough: 'strike',
	highlight: 'highlight'
};

const LIST_TYPES: Record<AIComposerSelectionListType, string> = {
	bullet: 'bullet',
	number: 'ordered'
};

const isSet = (value: unknown) => value !== undefined && value !== null && value !== false;

function linkHrefOf(value: unknown): string {
	if (typeof value === 'string') return value;
	if (value && typeof value === 'object' && 'href' in value) {
		const href = (value as { href?: unknown }).href;
		return typeof href === 'string' ? href : '';
	}
	return '';
}

function blockTypeOf(editor: Editor, blockId: string): AIComposerSelectionBlockType {
	const block = editor.doc.block(blockId);
	if (block?.type === 'quote') return 'quote';
	if (block?.type === 'heading') {
		const level = Number(String(block.data?.level ?? '1').replace(/^h/i, ''));
		if (level === 2) return 'heading2';
		if (level === 3) return 'heading3';
		return 'heading1';
	}
	return 'paragraph';
}

function listTypeOf(editor: Editor, blockId: string): AIComposerSelectionListType | null {
	const type = editor.doc.block(blockId)?.type;
	if (type === 'bullet' || type === 'bulleted-list-item') return 'bullet';
	if (type === 'ordered' || type === 'numbered-list-item') return 'number';
	return null;
}

function inspectRunsSlice(runs: readonly ContentRun[], from: number, to: number) {
	let pos = 0;
	let text = '';
	let hasAtom = false;
	for (const run of runs) {
		const len = 'atom' in run ? 1 : run.text.length;
		const end = pos + len;
		if (end > from && pos < to) {
			if ('atom' in run) {
				hasAtom = true;
			} else {
				const sliceFrom = Math.max(0, from - pos);
				const sliceTo = Math.min(len, to - pos);
				text += run.text.slice(sliceFrom, sliceTo);
			}
		}
		pos = end;
		if (pos >= to) break;
	}
	return { text, hasAtom };
}

export function readSelectedText(editor: Editor): {
	content: string;
	hasAtom: boolean;
	blocks: readonly string[];
	collapsed: boolean;
} | null {
	const sel = editor.selection;
	if (!sel || sel.kind !== 'range') return null;
	const range = orderedRange(editor.doc, sel);
	if (!range) return null;
	const collapsed = isCollapsed(sel);
	const blocks = blocksInRange(editor.doc, range.start, range.end);
	if (collapsed) return { content: '', hasAtom: false, blocks, collapsed: true };

	const chunks: string[] = [];
	let hasAtom = false;
	for (const id of blocks) {
		const block = editor.doc.block(id);
		if (!block) continue;
		const from = id === range.start.block ? range.start.offset : 0;
		const to = id === range.end.block ? range.end.offset : editor.doc.lengthOf(id);
		const inspected = inspectRunsSlice(block.runs, from, to);
		if (inspected.hasAtom) hasAtom = true;
		chunks.push(inspected.text);
	}
	return { content: chunks.join('\n'), hasAtom, blocks, collapsed: false };
}

export function readAIComposerSelectionState(
	editor: Editor | null,
	rootElement: HTMLElement | null,
	options: ReadSelectionOptions = {}
): AIComposerSelectionState | null {
	if (!editor || !rootElement || typeof window === 'undefined') return null;
	const sel = editor.selection;
	if (!sel || sel.kind !== 'range') return null;
	const range = orderedRange(editor.doc, sel);
	if (!range) return null;

	const selected = readSelectedText(editor);
	if (!selected) return null;
	if (options.requireText !== false) {
		if (selected.collapsed || selected.content.trim().length === 0) return null;
	}
	// A range over a token formats nothing the token shows: no toolbar for it.
	if (!selected.collapsed && selected.hasAtom) return null;

	const anchor = createSelectedTextAnchor(rootElement);
	if (!anchor && options.requireAnchor !== false) return null;

	// At a caret, the marks the next character takes (a toolbar press stages them there).
	const marks: Marks = selected.collapsed
		? (sel.marks ?? editor.doc.marksAt(range.start))
		: editor.doc.marksAt({ block: range.start.block, offset: range.start.offset + 1 });

	return {
		anchor,
		selection: sel,
		signature: [
			range.start.block,
			range.start.offset,
			range.end.block,
			range.end.offset,
			selected.content
		].join(':'),
		linkUrl: isSet(marks.link) ? linkHrefOf(marks.link) : '',
		formats: {
			bold: isSet(marks.bold),
			italic: isSet(marks.italic),
			code: isSet(marks.code),
			strikethrough: isSet(marks.strike),
			highlight: isSet(marks.highlight)
		},
		blockType: blockTypeOf(editor, range.start.block),
		listType: listTypeOf(editor, range.start.block)
	};
}

/** Put the toolbar's selection back when focus left the editor (the link field took it). */
function restoreSelection(editor: Editor, selection: SavedSelection) {
	if (!selection) return false;
	if (editor.selection !== selection) editor.setSelection(selection);
	return editor.selection?.kind === 'range';
}

function selectedBlockIds(editor: Editor): readonly string[] {
	const sel = editor.selection;
	if (!sel) return [];
	if (sel.kind === 'blocks') return sel.ids;
	const range = orderedRange(editor.doc, sel);
	return range ? blocksInRange(editor.doc, range.start, range.end) : [];
}

export function applyAIComposerSelectionFormat(
	editor: Editor,
	selection: SavedSelection,
	format: AIComposerSelectionFormat
) {
	if (!restoreSelection(editor, selection)) return;
	toggleMark(editor, MARKS[format]);
}

export function applyAIComposerSelectionList(
	editor: Editor,
	selection: SavedSelection,
	listType: AIComposerSelectionListType
) {
	if (!restoreSelection(editor, selection)) return;
	const blocks = selectedBlockIds(editor);
	// Every selected block already in this list leaves it; otherwise they all join it.
	const leave = blocks.every((id) => listTypeOf(editor, id) === listType);
	editor.transact((tx) => {
		for (const id of blocks) {
			tx.patch(id, {
				type: leave ? 'paragraph' : LIST_TYPES[listType],
				data: { level: undefined }
			});
		}
	});
}

export function applyAIComposerSelectionBlock(
	editor: Editor,
	selection: SavedSelection,
	blockType: AIComposerSelectionBlockType
) {
	if (!restoreSelection(editor, selection)) return;
	const blocks = selectedBlockIds(editor);
	editor.transact((tx) => {
		for (const id of blocks) {
			if (blockType === 'paragraph' || blockType === 'quote') {
				tx.patch(id, { type: blockType, data: { level: undefined } });
			} else {
				tx.patch(id, { type: 'heading', data: { level: Number(blockType.slice(-1)) } });
			}
		}
	});
}

export function applyAIComposerSelectionLink(
	editor: Editor,
	selection: SavedSelection,
	url: string | null
) {
	if (!restoreSelection(editor, selection)) return;
	const href = url?.trim();
	setMark(editor, 'link', href || null);
}

function createSelectedTextAnchor(rootElement: HTMLElement): AnchoredReference | null {
	const domSelection = window.getSelection();
	if (!domSelection || domSelection.rangeCount === 0) return null;
	if (!domSelection.anchorNode || !domSelection.focusNode) return null;
	if (
		!rootElement.contains(domSelection.anchorNode) ||
		!rootElement.contains(domSelection.focusNode)
	) {
		return null;
	}

	const range = domSelection.getRangeAt(0).cloneRange();
	if (range.collapsed) return null;

	return {
		contextElement: rootElement,
		getBoundingClientRect: () => getRangeRect(range, rootElement),
		getClientRects: () => {
			const rects = Array.from(range.getClientRects()).filter(hasRectSize);
			return rects.length > 0 ? rects : [rootElement.getBoundingClientRect()];
		}
	};
}

function getRangeRect(range: Range, rootElement: HTMLElement) {
	const rects = Array.from(range.getClientRects()).filter(hasRectSize);
	if (rects.length === 0) return rootElement.getBoundingClientRect();

	const left = Math.min(...rects.map((rect) => rect.left));
	const top = Math.min(...rects.map((rect) => rect.top));
	const right = Math.max(...rects.map((rect) => rect.right));
	const bottom = Math.max(...rects.map((rect) => rect.bottom));
	return new DOMRect(left, top, right - left, bottom - top);
}

function hasRectSize(rect: DOMRect) {
	return rect.width > 0 || rect.height > 0;
}
