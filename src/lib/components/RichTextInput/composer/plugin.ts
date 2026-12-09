// The RichTextInput's own edytor plugin, listed after rich text so its keymap wins (edytor runs
// keymap handlers last-to-first): the suggestion menu's keys and the submit shortcut, the formats
// the input allows (shortcuts, markdown typed), and the token atom.
import {
	caret,
	isCollapsed,
	MARKDOWN_SHORTCUT_ORIGIN,
	nextId,
	type AtomRun,
	type ContentRun,
	type Editor,
	type JsonDoc,
	type KeyHandler,
	type Plugin
} from 'edytor/core';
import type { RichTextInputFormat, RichTextInputSubmitShortcut } from '../richTextInput.props.js';
import {
	parseInline,
	readTokenTag,
	TOKEN_TYPE,
	tokenAtom,
	type AIComposerTokenData,
	type Marks
} from './markdown.js';

export type AIComposerSuggestionHandle = {
	moveHighlight: (delta: number) => void;
	selectHighlighted: () => boolean;
};

export type RichTextInputPluginOptions = {
	getFormats: () => readonly RichTextInputFormat[];
	getMenuOpen: () => boolean;
	getSuggestions: () => AIComposerSuggestionHandle | undefined;
	getSubmitShortcut: () => RichTextInputSubmitShortcut;
	getOnSubmitShortcut: () => ((event: KeyboardEvent) => void) | undefined;
	closeMenu: () => void;
	/** Alt+F10: move focus into the selection toolbar; answers whether it took it. */
	focusToolbar: () => boolean;
	onChange: (value: JsonDoc) => void;
	onSelectionChange: () => void;
};

/** The rich text plugin's mark chords, each with the format that allows it (none: never). */
const MARK_CHORDS = {
	'mod+b': 'bold',
	'mod+i': 'italic',
	'mod+e': 'code',
	'mod+shift+s': 'strikethrough',
	'mod+shift+x': 'strikethrough',
	'mod+u': null,
	'mod+shift+h': null
} as const satisfies Record<string, RichTextInputFormat | null>;

/** Native formatting commands (a phone's format menu), each with the format that allows it. */
export const RICH_TEXT_NATIVE_FORMATS: Record<string, RichTextInputFormat | null> = {
	formatBold: 'bold',
	formatItalic: 'italic',
	formatStrikeThrough: 'strikethrough',
	insertUnorderedList: 'bulletList',
	insertOrderedList: 'orderedList',
	formatUnderline: null,
	formatSuperscript: null,
	formatSubscript: null,
	formatFontColor: null,
	formatBackColor: null,
	formatFontName: null,
	formatJustifyCenter: null,
	formatJustifyFull: null,
	formatJustifyLeft: null,
	formatJustifyRight: null,
	formatIndent: null,
	formatOutdent: null
};

const TOKEN_ATOM_CLASS =
	'cn-ai-composer-token border-neutral-muted bg-neutral-muted text-neutral-muted-readable inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 align-baseline text-xs font-medium select-none';

function mountTokenAtom(host: HTMLElement, atom: AtomRun) {
	const element = host.ownerDocument.createElement('span');
	element.className = TOKEN_ATOM_CLASS;
	const sync = (next: AtomRun) => {
		const data = (next.data ?? {}) as Partial<AIComposerTokenData>;
		if (data.kind) element.setAttribute('data-ai-token', data.kind);
		else element.removeAttribute('data-ai-token');
		if (data.id) element.setAttribute('data-ai-token-id', data.id);
		else element.removeAttribute('data-ai-token-id');
		element.textContent = data.label ?? '';
	};
	sync(atom);
	host.appendChild(element);
	return { update: sync };
}

type Allows = (format: RichTextInputFormat) => boolean;

type BlockRuleMatch = {
	blockId: string;
	length: number;
	type: string;
	data?: Record<string, unknown>;
};

type InlineRuleMatch = {
	blockId: string;
	from: number;
	length: number;
	runs: readonly ContentRun[];
};

const BLOCK_PATTERNS: {
	find: RegExp;
	match: (result: RegExpExecArray) => {
		format: RichTextInputFormat;
		type: string;
		data?: Record<string, unknown>;
	};
}[] = [
	{
		find: /^(#{1,3}) $/,
		match: (result) => ({
			format: `heading${result[1].length}` as RichTextInputFormat,
			type: 'heading',
			data: { level: result[1].length }
		})
	},
	{ find: /^> $/, match: () => ({ format: 'quote', type: 'quote' }) },
	{ find: /^[-*+] $/, match: () => ({ format: 'bulletList', type: 'bullet' }) },
	{ find: /^\d+[.)] $/, match: () => ({ format: 'orderedList', type: 'ordered' }) }
];

const INLINE_MARKED_RULES: {
	find: RegExp;
	formats: RichTextInputFormat[];
	marks: Marks;
}[] = [
	{
		find: /(?<!\*)\*\*\*([^*\s](?:[^*]*[^*\s])?)\*\*\*$/,
		formats: ['bold', 'italic'],
		marks: { bold: true, italic: true }
	},
	{
		find: /(?<!\*)\*\*([^*\s](?:(?:[^*]|\*(?!\*))*[^*\s])?)\*\*$/,
		formats: ['bold'],
		marks: { bold: true }
	},
	{
		find: /(?<![_\w])__([^_\s](?:[^_]*[^_\s])?)__$/,
		formats: ['bold'],
		marks: { bold: true }
	},
	{
		find: /(?<!=)==([^=\s](?:[^=]*[^=\s])?)==$/,
		formats: ['highlight'],
		marks: { highlight: true }
	},
	{
		find: /(?<!~)~~([^~\s](?:[^~]*[^~\s])?)~~$/,
		formats: ['strikethrough'],
		marks: { strike: true }
	},
	{
		find: /(?<![*\w])\*([^*\s](?:[^*]*[^*\s])?)\*$/,
		formats: ['italic'],
		marks: { italic: true }
	},
	{
		find: /(?<![_\w])_([^_\s](?:[^_]*[^_\s])?)_$/,
		formats: ['italic'],
		marks: { italic: true }
	}
];

const TOKEN_TAG_END_RE = /<(?:File|Reference|Mention|Skill|Command)\s+[^>]*?\/>$/;
const INLINE_CODE_END_RE = /(?<!`)`([^`\n]+)`$/;
const INLINE_LINK_END_RE = /\[([^\]\n]+)\]\(([^)\s]+)\)$/;

/** Text between the last inline atom (or block start) and `offset`, plus its starting offset. */
function plainSegmentBefore(editor: Editor, blockId: string, offset: number) {
	let position = 0;
	let start = 0;
	let text = '';
	for (const part of editor.doc.block(blockId)?.runs ?? []) {
		if (position >= offset) break;
		if ('atom' in part) {
			position += 1;
			start = position;
			text = '';
		} else {
			text += part.text.slice(0, offset - position);
			position += part.text.length;
		}
	}
	return { text, start };
}

function matchBlockRule(editor: Editor, allows: Allows): BlockRuleMatch | null {
	const sel = editor.selection;
	if (!sel || sel.kind !== 'range' || !isCollapsed(sel)) return null;
	const { block: blockId, offset } = sel.anchor;
	const block = editor.doc.block(blockId);
	if (!block || block.type !== 'paragraph' || offset === 0) return null;
	const { text, start } = plainSegmentBefore(editor, blockId, offset);
	if (start !== 0) return null;
	for (const pattern of BLOCK_PATTERNS) {
		const result = pattern.find.exec(text);
		if (!result) continue;
		const target = pattern.match(result);
		if (!allows(target.format)) return null;
		return { blockId, length: result[0].length, type: target.type, data: target.data };
	}
	return null;
}

function matchInlineRule(
	editor: Editor,
	allows: Allows,
	getFormats: () => readonly RichTextInputFormat[]
): InlineRuleMatch | null {
	const sel = editor.selection;
	if (!sel || sel.kind !== 'range' || !isCollapsed(sel)) return null;
	const { block: blockId, offset } = sel.anchor;
	if (offset === 0) return null;
	const { text } = plainSegmentBefore(editor, blockId, offset);
	if (!text) return null;

	const tokenMatch = TOKEN_TAG_END_RE.exec(text);
	if (tokenMatch) {
		const token = readTokenTag(tokenMatch[0]);
		if (token) {
			return {
				blockId,
				from: offset - tokenMatch[0].length,
				length: tokenMatch[0].length,
				runs: [tokenAtom(token.data), { text: ' ' }]
			};
		}
	}

	const codeMatch = INLINE_CODE_END_RE.exec(text);
	if (codeMatch && allows('code')) {
		return {
			blockId,
			from: offset - codeMatch[0].length,
			length: codeMatch[0].length,
			runs: [{ text: codeMatch[1], marks: { code: true } }]
		};
	}

	const linkMatch = INLINE_LINK_END_RE.exec(text);
	if (linkMatch && allows('link')) {
		return {
			blockId,
			from: offset - linkMatch[0].length,
			length: linkMatch[0].length,
			runs: parseInline(linkMatch[1], { link: linkMatch[2] }, getFormats())
		};
	}

	for (const rule of INLINE_MARKED_RULES) {
		if (!rule.formats.every(allows)) continue;
		const match = rule.find.exec(text);
		if (!match) continue;
		return {
			blockId,
			from: offset - match[0].length,
			length: match[0].length,
			runs: parseInline(match[1], rule.marks, getFormats())
		};
	}
	return null;
}

export function createRichTextInputPlugin(options: RichTextInputPluginOptions): Plugin {
	return (editor) => {
		const allows: Allows = (format) => options.getFormats().includes(format);

		const pick = () => {
			if (!options.getMenuOpen()) return false;
			options.getSuggestions()?.selectHighlighted();
			return true;
		};
		const submit = (shortcut: RichTextInputSubmitShortcut, event: KeyboardEvent) => {
			const onSubmit = options.getOnSubmitShortcut();
			if (!onSubmit || options.getSubmitShortcut() !== shortcut || event.altKey) return false;
			onSubmit(event);
			return true;
		};
		const moveHighlight =
			(delta: number): KeyHandler =>
			() => {
				if (!options.getMenuOpen()) return false;
				options.getSuggestions()?.moveHighlight(delta);
				return true;
			};
		const gate =
			(format: RichTextInputFormat | null): KeyHandler =>
			() =>
				!format || !allows(format);

		const keymap: Record<string, KeyHandler> = {
			arrowdown: moveHighlight(1),
			arrowup: moveHighlight(-1),
			tab: () => pick(),
			escape: () => {
				if (!options.getMenuOpen()) return false;
				options.closeMenu();
				return true;
			},
			enter: (_ed, event) => {
				if (event.isComposing) return false;
				if (pick()) return true;
				return submit('enter', event);
			},
			'shift+enter': (_ed, event) => {
				if (event.isComposing) return false;
				if (pick()) return true;
				return submit('shift-enter', event);
			},
			'mod+enter': (_ed, event) => {
				if (event.isComposing) return false;
				if (pick()) return true;
				return submit('command-enter', event);
			},
			'alt+f10': () => options.focusToolbar(),
			...Object.fromEntries(
				Object.entries(MARK_CHORDS).map(([chord, format]) => [chord, gate(format)])
			)
		};

		const offSelection = editor.onSelection(() => options.onSelectionChange());

		const applyShortcutIfMatched = (expectedDocVersion: number) => {
			if (editor.readonly || editor.doc.version !== expectedDocVersion) return;
			const blockRule = matchBlockRule(editor, allows);
			if (blockRule) {
				editor.backend.stopCapturing();
				editor.transact((tx) => {
					tx.splice(blockRule.blockId, 0, blockRule.length);
					tx.patch(blockRule.blockId, {
						type: blockRule.type,
						...(blockRule.data ? { data: blockRule.data } : {})
					});
					tx.select(caret(blockRule.blockId, 0, {}));
				}, MARKDOWN_SHORTCUT_ORIGIN);
				editor.backend.stopCapturing();
				return;
			}
			const inlineRule = matchInlineRule(editor, allows, options.getFormats);
			if (inlineRule) {
				editor.backend.stopCapturing();
				editor.transact((tx) => {
					tx.splice(inlineRule.blockId, inlineRule.from, inlineRule.length);
					let offset = inlineRule.from;
					for (const part of inlineRule.runs) {
						if ('atom' in part) {
							tx.splice(inlineRule.blockId, offset, 0, {
								id: part.id || nextId('a'),
								type: part.type,
								...(part.data ? { data: part.data } : {})
							});
							offset += 1;
						} else {
							tx.splice(inlineRule.blockId, offset, 0, part.text, part.marks);
							offset += part.text.length;
						}
					}
					// Typing on after the shortcut is unmarked.
					tx.select(caret(inlineRule.blockId, offset, {}));
				}, MARKDOWN_SHORTCUT_ORIGIN);
				editor.backend.stopCapturing();
			}
		};

		return {
			keymap,
			atoms: {
				[TOKEN_TYPE]: {
					tag: 'span',
					mount: (host, { atom }) => mountTokenAtom(host, atom)
				}
			},
			onChange: (change) => {
				options.onChange(editor.doc.toJSON());
				if (change.local && !change.history && change.origin === 'local') {
					// Run after the outer transaction finishes recording its undo entry so Cmd/Ctrl+Z
					// restores the raw typed markdown markers.
					const docVersion = change.version;
					queueMicrotask(() => applyShortcutIfMatched(docVersion));
				}
			},
			onDestroy: () => {
				offSelection();
			}
		};
	};
}
