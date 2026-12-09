// The headless v9 plugin list and slash menu items of a DocumentEditor. All plugins are imported
// from `edytor/core` (zero Svelte, zero CRDT), and the chrome renders declaratively in
// `DocumentEditorChrome.svelte`.
import {
	audioPlugin,
	BLOCK_COLORS,
	blocksSelection,
	bookmarkPlugin,
	caret,
	codePlugin,
	columnsPlugin,
	commentsPlugin,
	dndPlugin,
	embedPlugin,
	equationPlugin,
	filePlugin,
	findPlugin,
	imagePlugin,
	insertColumns,
	insertEquation,
	insertInlineEquation,
	insertTable,
	markdownShortcutsPlugin,
	mentionPlugin,
	pageLinkPlugin,
	pagePlugin,
	richTextPlugin,
	setBlockColor,
	setBlockType,
	setHeadingLevel,
	suggestionsPlugin,
	tablePlugin,
	tocPlugin,
	videoPlugin,
	type Editor,
	type Plugin,
	type SlashItem
} from 'edytor/core';
import type { Messages } from '$lib/i18n/en.js';
import type {
	DocumentEditorPage,
	DocumentEditorPerson,
	DocumentEditorPluginKey,
	DocumentEditorPluginOptions,
	DocumentEditorPlugins,
	DocumentEditorUploader
} from './documentEditor.props.js';
import { colorName } from './documentEditor.words.js';

export type DocumentEditorPluginInput = {
	plugins?: DocumentEditorPlugins;
	extraPlugins?: readonly Plugin[];
	upload?: DocumentEditorUploader;
	/** Read on each `@` query, so the list may change after mount. */
	people: () => readonly DocumentEditorPerson[];
	/** Read on each `[[` query; `undefined` leaves the page link plugin out (unless it has a search). */
	pages: () => readonly DocumentEditorPage[] | undefined;
	/** Whether comments are enabled. */
	comments?: boolean;
	/** Whether suggestions are enabled. */
	suggestions?: boolean;
	/** Whether block nesting (Tab / Shift+Tab) is allowed. */
	nesting?: boolean;
};

const matching = (query: string, text: string) =>
	text.toLowerCase().includes(query.trim().toLowerCase());

/** The options of `key`: `undefined` when it is off, else the app's object (or `{}`). */
export const optionsOf = <K extends DocumentEditorPluginKey>(
	plugins: DocumentEditorPlugins,
	key: K
): Partial<DocumentEditorPluginOptions[K]> | undefined => {
	const given: unknown = plugins[key];
	if (given === false) return undefined;
	if (given === true || given === undefined) return {};
	return given as Partial<DocumentEditorPluginOptions[K]>;
};

/** Whether the plugin of `key` is on. */
export const isOn = (plugins: DocumentEditorPlugins | undefined, key: DocumentEditorPluginKey) =>
	plugins?.[key] !== false;

/** The headless v9 plugins of a document editor. */
export const documentEditorPlugins = ({
	plugins = {},
	extraPlugins = [],
	upload,
	people,
	pages,
	comments = false,
	suggestions = false,
	nesting = true
}: DocumentEditorPluginInput): Plugin[] => {
	const list: Plugin[] = [];
	const on = <K extends DocumentEditorPluginKey>(
		key: K,
		make: (options: Partial<DocumentEditorPluginOptions[K]>) => Plugin
	) => {
		const options = optionsOf(plugins, key);
		if (options) list.push(make(options));
	};
	const uploaderFor = (opt?: { upload?: DocumentEditorUploader }) => opt?.upload ?? upload;

	on('richText', () => richTextPlugin());
	on('markdownShortcuts', () => markdownShortcutsPlugin());
	on('code', () => codePlugin());
	on('table', () => tablePlugin());
	on('columns', () => columnsPlugin());
	on('image', (opt) => imagePlugin({ upload: uploaderFor(opt) }));
	on('video', (opt) => videoPlugin({ upload: uploaderFor(opt) }));
	on('audio', (opt) => audioPlugin({ upload: uploaderFor(opt) }));
	on('file', (opt) => filePlugin({ upload: uploaderFor(opt) }));
	on('embed', () => embedPlugin());
	on('bookmark', () => bookmarkPlugin());
	on('page', (opt) => pagePlugin({ onOpen: opt.onOpen }));
	on('equation', (opt) => equationPlugin(opt));
	on('toc', () => tocPlugin());
	on('find', () => findPlugin());
	on('dnd', () => dndPlugin());

	if (comments && isOn(plugins, 'comments')) {
		list.push(commentsPlugin());
	}
	if (suggestions && isOn(plugins, 'suggestions')) {
		list.push(suggestionsPlugin());
	}

	on('mention', (opt) =>
		mentionPlugin({
			trigger: opt.trigger,
			search:
				opt.search ??
				((query) =>
					people()
						.filter((person) => matching(query, person.label))
						.map(({ id, label, description, avatar }) => ({
							id,
							label,
							description,
							avatar
						})))
		})
	);

	const pageLink = optionsOf(plugins, 'pageLink');
	if (pageLink && (pageLink.search || pages())) {
		list.push(
			pageLinkPlugin({
				trigger: pageLink.trigger,
				onOpen: pageLink.onOpen,
				search:
					pageLink.search ??
					((query) => (pages() ?? []).filter((page) => matching(query, page.title)))
			})
		);
	}

	if (!nesting) {
		// In v9 keymaps run last-to-first, so blocking Tab/Shift+Tab here disables list/block nesting.
		list.push(() => ({
			keymap: {
				tab: () => true,
				'shift+tab': () => true
			}
		}));
	}

	// Consumer `extraPlugins` come last so their keymaps run first and win.
	list.push(...extraPlugins);
	return list;
};

// ── Slash menu & command palette items ───────────────────────────────────────────────────────

const setBlockTypeAndData = (
	editor: Editor,
	id: string,
	type: string,
	data?: Record<string, unknown>
) => {
	editor.transact((tx) => {
		if (!tx.doc.block(id)) return false;
		tx.patch(id, data ? { type, data } : { type });
		return true;
	});
};

const dispatchOpenEquation = (blockId: string, atomId?: string) => {
	if (typeof document === 'undefined') return;
	const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(blockId) : blockId;
	const activeHost = (document.activeElement as HTMLElement | null)?.closest?.(
		'[data-edytor]'
	) as HTMLElement | null;
	const host =
		(activeHost?.querySelector(`[data-edytor-block="${esc}"]`) ? activeHost : null) ??
		(document
			.querySelector(`[data-edytor-block="${esc}"]`)
			?.closest('[data-edytor]') as HTMLElement | null);
	host?.dispatchEvent(
		new CustomEvent('edytor:open-equation', {
			bubbles: true,
			cancelable: true,
			detail: { blockId, atomId }
		})
	);
};

const insertVoidAt = (
	editor: Editor,
	blockId: string,
	type: string,
	data?: Record<string, unknown>
) => {
	const pos = editor.doc.positionOf(blockId);
	if (!pos) return;
	const empty = editor.doc.lengthOf(blockId) === 0;
	const paragraphAfter = type === 'divider' || type === 'toc';
	if (empty) {
		editor.transact((tx) => {
			tx.patch(blockId, data ? { type, data } : { type });
			if (paragraphAfter) {
				const [next] = tx.insert(pos.parent, pos.index + 1, [{ type: editor.defaultBlockType }]);
				if (next) tx.select(caret(next, 0));
			} else {
				tx.select(blocksSelection([blockId]));
			}
		});
		return;
	}
	editor.transact((tx) => {
		const [created] = tx.insert(pos.parent, pos.index + 1, [data ? { type, data } : { type }]);
		if (!created) return;
		if (paragraphAfter) {
			const [next] = tx.insert(pos.parent, pos.index + 2, [{ type: editor.defaultBlockType }]);
			if (next) tx.select(caret(next, 0));
		} else {
			tx.select(blocksSelection([created]));
		}
	});
};

/** Default localized slash items, filtered to the block kinds registered on `editor`. */
export const documentEditorSlashItems = (editor: Editor, t: Messages): readonly SlashItem[] => {
	const has = (type: string) => editor.blocks.has(type);
	const items: SlashItem[] = [];
	const push = (enabled: boolean, item: SlashItem) => {
		if (enabled) items.push(item);
	};

	push(has('paragraph'), {
		id: 'paragraph',
		label: t.documentEditorParagraph,
		group: 'Basic blocks',
		keywords: ['p', 'paragraph', 'text'],
		run: (ed, id) => {
			setBlockType(ed, id, 'paragraph');
		}
	});
	push(has('heading'), {
		id: 'heading1',
		label: t.documentEditorHeading(1),
		group: 'Basic blocks',
		keywords: ['h1', 'title', 'heading'],
		run: (ed, id) => {
			setHeadingLevel(ed, id, 1);
		}
	});
	push(has('heading'), {
		id: 'heading2',
		label: t.documentEditorHeading(2),
		group: 'Basic blocks',
		keywords: ['h2', 'subtitle', 'heading'],
		run: (ed, id) => {
			setHeadingLevel(ed, id, 2);
		}
	});
	push(has('heading'), {
		id: 'heading3',
		label: t.documentEditorHeading(3),
		group: 'Basic blocks',
		keywords: ['h3', 'subheading', 'heading'],
		run: (ed, id) => {
			setHeadingLevel(ed, id, 3);
		}
	});
	push(has('bullet'), {
		id: 'bullet',
		label: t.documentEditorBulletedList,
		group: 'Basic blocks',
		keywords: ['ul', 'list', 'bullet'],
		run: (ed, id) => {
			setBlockType(ed, id, 'bullet');
		}
	});
	push(has('ordered'), {
		id: 'ordered',
		label: t.documentEditorNumberedList,
		group: 'Basic blocks',
		keywords: ['ol', 'list', 'numbered', 'ordered'],
		run: (ed, id) => {
			setBlockType(ed, id, 'ordered');
		}
	});
	push(has('todo'), {
		id: 'todo',
		label: t.documentEditorTodoList,
		group: 'Basic blocks',
		keywords: ['checkbox', 'task', 'todo', 'check'],
		run: (ed, id) => {
			setBlockTypeAndData(ed, id, 'todo', { checked: false });
		}
	});
	push(has('toggle'), {
		id: 'toggle',
		label: t.documentEditorToggleList,
		group: 'Basic blocks',
		keywords: ['collapse', 'details', 'toggle'],
		run: (ed, id) => {
			setBlockTypeAndData(ed, id, 'toggle', { open: true });
		}
	});
	push(has('quote'), {
		id: 'quote',
		label: t.documentEditorQuote,
		group: 'Basic blocks',
		keywords: ['blockquote', 'cite', 'quote'],
		run: (ed, id) => {
			setBlockType(ed, id, 'quote');
		}
	});
	push(has('callout'), {
		id: 'callout',
		label: t.documentEditorCallout,
		group: 'Basic blocks',
		keywords: ['note', 'info', 'alert', 'callout'],
		run: (ed, id) => {
			setBlockTypeAndData(ed, id, 'callout', { icon: '💡' });
		}
	});
	push(has('divider'), {
		id: 'divider',
		label: t.documentEditorDivider,
		group: 'Basic blocks',
		keywords: ['hr', 'line', 'rule', 'divider'],
		run: (ed, id) => insertVoidAt(ed, id, 'divider')
	});
	push(has('page'), {
		id: 'page',
		label: t.documentEditorPage,
		group: 'Basic blocks',
		keywords: ['subpage', 'page', 'link'],
		run: (ed, id) => insertVoidAt(ed, id, 'page', { title: t.documentEditorUntitled })
	});

	push(has('code'), {
		id: 'code',
		label: t.documentEditorCode,
		group: 'Advanced blocks',
		keywords: ['pre', 'snippet', 'code'],
		run: (ed, id) => {
			setBlockTypeAndData(ed, id, 'code', { language: '' });
		}
	});
	push(has('table'), {
		id: 'table',
		label: t.documentEditorTable,
		group: 'Advanced blocks',
		keywords: ['grid', 'spreadsheet', 'table'],
		run: (ed) => {
			insertTable(ed, 3, 3);
		}
	});
	push(has('equation'), {
		id: 'equation',
		label: t.documentEditorBlockEquation,
		group: 'Advanced blocks',
		keywords: ['math', 'tex', 'katex', 'latex', 'equation'],
		run: (ed, id) => {
			let eqId: string | undefined;
			if (ed.doc.lengthOf(id) === 0 && ed.doc.block(id)?.type === ed.defaultBlockType) {
				ed.transact((tx) => {
					tx.patch(id, { type: 'equation', data: { tex: '' } });
					tx.select(blocksSelection([id]));
				});
				eqId = id;
			} else {
				eqId = insertEquation(ed, '');
			}
			if (eqId) dispatchOpenEquation(eqId);
		}
	});
	push(editor.atoms.has('equation'), {
		id: 'inlineEquation',
		label: t.documentEditorInlineEquation,
		group: 'Advanced blocks',
		keywords: ['math', 'tex', 'katex', 'latex', 'inline', 'equation'],
		run: (ed, id) => {
			if (ed.roleOf(ed.doc.block(id)?.type ?? '')?.island) return;
			ed.backend.stopCapturing();
			if (!insertInlineEquation(ed, '')) return;
			const sel = ed.selection;
			const blockId = sel?.kind === 'range' ? sel.focus.block : id;
			const offset = sel?.kind === 'range' ? sel.focus.offset - 1 : -1;
			const blk = ed.doc.block(blockId);
			let cur = 0;
			let atomId: string | undefined;
			for (const run of blk?.runs ?? []) {
				if ('atom' in run && cur === offset) {
					atomId = run.id;
					break;
				}
				cur += 'atom' in run ? 1 : run.text.length;
			}
			if (atomId) dispatchOpenEquation(blockId, atomId);
		}
	});
	push(has('toc'), {
		id: 'toc',
		label: t.documentEditorTableOfContents,
		group: 'Advanced blocks',
		keywords: ['outline', 'headings', 'toc'],
		run: (ed, id) => insertVoidAt(ed, id, 'toc')
	});

	push(has('columns'), {
		id: 'columns2',
		label: t.documentEditorColumns(2),
		group: 'Layout',
		keywords: ['columns', 'layout', '2'],
		run: (ed) => {
			insertColumns(ed, 2);
		}
	});
	push(has('columns'), {
		id: 'columns3',
		label: t.documentEditorColumns(3),
		group: 'Layout',
		keywords: ['columns', 'layout', '3'],
		run: (ed) => {
			insertColumns(ed, 3);
		}
	});

	push(has('image'), {
		id: 'image',
		label: t.documentEditorImage,
		group: 'Media',
		keywords: ['picture', 'photo', 'img', 'image'],
		run: (ed, id) => insertVoidAt(ed, id, 'image')
	});
	push(has('video'), {
		id: 'video',
		label: t.documentEditorVideo,
		group: 'Media',
		keywords: ['movie', 'clip', 'video'],
		run: (ed, id) => insertVoidAt(ed, id, 'video')
	});
	push(has('audio'), {
		id: 'audio',
		label: t.documentEditorAudio,
		group: 'Media',
		keywords: ['sound', 'music', 'audio'],
		run: (ed, id) => insertVoidAt(ed, id, 'audio')
	});
	push(has('file'), {
		id: 'file',
		label: t.documentEditorFile,
		group: 'Media',
		keywords: ['attachment', 'upload', 'file'],
		run: (ed, id) => insertVoidAt(ed, id, 'file')
	});
	push(has('embed'), {
		id: 'embed',
		label: t.documentEditorEmbed,
		group: 'Media',
		keywords: ['youtube', 'vimeo', 'figma', 'iframe', 'embed'],
		run: (ed, id) => insertVoidAt(ed, id, 'embed')
	});
	push(has('bookmark'), {
		id: 'bookmark',
		label: t.documentEditorBookmark,
		group: 'Media',
		keywords: ['link', 'card', 'url', 'bookmark'],
		run: (ed, id) => insertVoidAt(ed, id, 'bookmark')
	});

	for (const color of BLOCK_COLORS) {
		const localized = colorName(t, color);
		items.push({
			id: `color.${color}`,
			label: t.documentEditorColorText(localized),
			group: 'Color',
			keywords: [color, 'color', 'text'],
			run: (ed, id) => {
				setBlockColor(ed, id, 'color', color);
			}
		});
	}
	for (const color of BLOCK_COLORS) {
		const localized = colorName(t, color);
		items.push({
			id: `background.${color}`,
			label: t.documentEditorColorBackground(localized),
			group: 'Color',
			keywords: [color, 'background', 'bg', 'highlight'],
			run: (ed, id) => {
				setBlockColor(ed, id, 'background', color);
			}
		});
	}

	return items;
};
