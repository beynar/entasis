// Edits the input makes itself, outside typing: a new value from the parent, text or a token placed
// at the selection, a suggestion's token over its trigger, the caret at the end.
import {
	caret,
	deleteRangeInTx,
	isCollapsed,
	nextId,
	orderedRange,
	type BlockSpec,
	type ContentRun,
	type Editor,
	type JsonDoc,
	type Op
} from 'edytor/core';
import { tokenAtom, type AIComposerTokenData } from './markdown.js';
import type { TriggerState } from './trigger.js';

const runsLength = (runs: readonly ContentRun[] | undefined) =>
	(runs ?? []).reduce((length, part) => length + ('atom' in part ? 1 : part.text.length), 0);

type IdentifiedBlockSpec = BlockSpec & {
	readonly id: string;
	readonly children?: readonly IdentifiedBlockSpec[];
};

function withIds(block: BlockSpec): IdentifiedBlockSpec {
	const { children, ...rest } = block;
	const runs = block.runs?.map((part) =>
		'atom' in part ? { ...part, id: part.id || nextId('a') } : part
	);
	return {
		...rest,
		id: block.id ?? nextId('b'),
		...(runs && { runs }),
		...(children && { children: children.map(withIds) })
	};
}

function lastNestedSpec(blocks: readonly IdentifiedBlockSpec[]): IdentifiedBlockSpec | null {
	let last: IdentifiedBlockSpec | null = null;
	let current: readonly IdentifiedBlockSpec[] | undefined = blocks;
	while (current?.length) {
		last = current[current.length - 1];
		current = last.children;
	}
	return last;
}

export function ensureNonEmptyDoc(doc: JsonDoc): JsonDoc {
	return doc.children.length ? doc : { children: [{ type: 'paragraph', runs: [] }] };
}

export function placeCaretAtEnd(editor: Editor) {
	const id = editor.doc.order().at(-1);
	if (id) {
		editor.setSelection(caret(id, editor.doc.lengthOf(id)));
		return;
	}
	if (editor.readonly) return;
	editor.transact((tx) => {
		const [created] = tx.insert(null, 0, [{ type: 'paragraph', runs: [] }]);
		if (created) tx.select(caret(created, 0));
	}, 'materialize');
}

/**
 * Replace the whole document, as a parent's new value. Written on the backend itself, so it
 * also lands while the input is read-only or disabled, and runs no typing rule.
 */
export function replaceDocument(editor: Editor, doc: JsonDoc) {
	const blocks: readonly BlockSpec[] = ensureNonEmptyDoc(doc).children;
	const existing = [...editor.doc.children(null)];
	const ops: Op[] = [];
	if (existing.length) ops.push({ op: 'remove', ids: existing, promote: false });
	ops.push({ op: 'insert', parent: null, index: 0, blocks });
	editor.backend.commit(ops, 'replace');
}

/**
 * Place a document at the selection, over a selected range: one paragraph as inline content at
 * the caret, more as blocks. With no selection yet, at the document's end. Returns whether it
 * was written.
 */
export function insertDocAtSelection(editor: Editor, doc: JsonDoc) {
	if (doc.children.length === 0) return false;
	if (!editor.selection) placeCaretAtEnd(editor);
	const sel = editor.selection;
	if (!sel || sel.kind !== 'range') return false;
	const range = orderedRange(editor.doc, sel);
	if (!range) return false;

	const [first] = doc.children;
	const inline = doc.children.length === 1 && first.type === 'paragraph' && !first.children?.length;
	const specs = doc.children.map(withIds);

	const written = editor.transact((tx) => {
		const at = isCollapsed(sel) ? range.start : deleteRangeInTx(tx, range.start, range.end, editor);
		if (inline) {
			let offset = at.offset;
			for (const run of first.runs ?? []) {
				if ('atom' in run) {
					tx.splice(at.block, offset, 0, {
						id: run.id || nextId('a'),
						type: run.type,
						...(run.data ? { data: run.data } : {})
					});
					offset += 1;
				} else {
					tx.splice(at.block, offset, 0, run.text, run.marks);
					offset += run.text.length;
				}
			}
			tx.select(caret(at.block, offset));
			return true;
		}

		const caretBlock = tx.doc.block(at.block);
		const blockLen = tx.doc.lengthOf(at.block);
		const pos = tx.doc.positionOf(at.block);
		if (!caretBlock || !pos) return false;

		const fillsEmptyParagraph =
			caretBlock.type === 'paragraph' && blockLen === 0 && tx.doc.children(at.block).length === 0;

		if (fillsEmptyParagraph) {
			tx.insert(pos.parent, pos.index, specs);
			tx.remove([at.block], false);
		} else if (at.offset === 0 && blockLen > 0) {
			tx.insert(pos.parent, pos.index, specs);
		} else {
			if (at.offset < blockLen) tx.split(at.block, at.offset);
			tx.insert(pos.parent, pos.index + 1, specs);
		}

		const last = lastNestedSpec(specs);
		if (last) tx.select(caret(last.id, runsLength(last.runs)));
		return true;
	}, 'paste');

	return Boolean(written);
}

/** Text at the selection, as typed: no markdown read. */
export function insertTextAtSelection(editor: Editor, text: string) {
	if (!text) return false;
	return insertDocAtSelection(editor, {
		children: [{ type: 'paragraph', runs: [{ text }] }]
	});
}

/** A token at the selection, a space after it so typing goes on beside it. */
export function insertTokenAtSelection(editor: Editor, data: AIComposerTokenData) {
	return insertDocAtSelection(editor, {
		children: [{ type: 'paragraph', runs: [tokenAtom(data), { text: ' ' }] }]
	});
}

/** A suggestion's token over its trigger and query, one undo step, the caret after its space. */
export function insertTokenForTrigger(
	editor: Editor,
	menu: TriggerState,
	data: AIComposerTokenData
) {
	const { blockId, startOffset, endOffset } = menu;
	const atom = tokenAtom(data);
	const written = editor.transact((tx) => {
		if (endOffset > startOffset) tx.splice(blockId, startOffset, endOffset - startOffset);
		tx.splice(blockId, startOffset, 0, {
			id: atom.id,
			type: atom.type,
			...(atom.data ? { data: atom.data } : {})
		});
		tx.splice(blockId, startOffset + 1, 0, ' ');
		tx.select(caret(blockId, startOffset + 2));
		return true;
	});
	return Boolean(written);
}
