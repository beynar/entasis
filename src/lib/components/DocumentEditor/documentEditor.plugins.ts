// The plugin list of a DocumentEditor: edytor's starter list (`registry/edytor/starter`), every
// bundled plugin drawn with the editor's entasis menus, each on or off and configured by its key
// in `plugins`, the app's `extraPlugins` first. The menus are snippets of DocumentEditor.svelte,
// handed in as `chrome`, because they render in edytor's overlay and need the editor's contexts.
import type { Snippet } from 'svelte';
import {
	createArrowMovePlugin,
	createAudioPlugin,
	createBlockHandlesPlugin,
	createBlockMenuPlugin,
	createBookmarkPlugin,
	createCalloutIconsPlugin,
	createCodePlugin,
	createColumnsPlugin,
	createCommentsPlugin,
	createEmbedPlugin,
	createEquationPlugin,
	createFilePlugin,
	createFindPlugin,
	createImagePlugin,
	createImageToolbarPlugin,
	createMarkdownShortcutsPlugin,
	createMarqueePlugin,
	createMediaEmptyPlugin,
	createMentionPlugin,
	createPageLinkPlugin,
	createRichTextPlugin,
	createSharedSuggestionsPlugin,
	createSlashMenuPlugin,
	createSuggestionBarPlugin,
	createSuggestionsPlugin,
	createTablePlugin,
	createTocPlugin,
	createToolbarPlugin,
	createVideoPlugin,
	richTextPlaceholder,
	type BlockHandleSnippetPayload,
	type BlockMenuController,
	type CalloutIconPicker,
	type CodeHeader,
	type CommentCardPayload,
	type CommentsClient,
	type CommentsController,
	type EquationEditor,
	type FindController,
	type ImageToolbar,
	type LanguageMenu,
	type MarqueeBoxPayload,
	type MediaEmptyController,
	type MentionItem,
	type PageLinkItem,
	type Plugin,
	type SlashMenuController,
	type SuggestionBarPayload,
	type TableAddPayload,
	type TableChrome,
	type TableGripPayload,
	type ToolbarController,
	type TriggerMenuController,
	type Uploader,
	type UrlPasteController
} from 'edytor';
import type {
	DocumentEditorPage,
	DocumentEditorPerson,
	DocumentEditorPluginKey,
	DocumentEditorPluginOptions,
	DocumentEditorPlugins
} from './documentEditor.props.js';

/** The editor's menus, as the plugins take them. */
export type DocumentEditorChrome = {
	slashMenu: Snippet<[SlashMenuController]>;
	mentionMenu: Snippet<[TriggerMenuController<MentionItem>]>;
	pageLinkMenu: Snippet<[TriggerMenuController<PageLinkItem>]>;
	blockMenu: Snippet<[BlockMenuController]>;
	blockHandle: Snippet<[BlockHandleSnippetPayload]>;
	toolbar: Snippet<[ToolbarController]>;
	linkCard: Snippet<[ToolbarController]>;
	urlPasteMenu: Snippet<[UrlPasteController]>;
	codeHeader: Snippet<[CodeHeader]>;
	languageMenu: Snippet<[LanguageMenu]>;
	calloutIcons: Snippet<[CalloutIconPicker]>;
	tableGrip: Snippet<[TableGripPayload]>;
	tableMenu: Snippet<[TableChrome]>;
	tableAdd: Snippet<[TableAddPayload]>;
	equationPanel: Snippet<[EquationEditor]>;
	imageToolbar: Snippet<[ImageToolbar]>;
	mediaEmpty: Snippet<[MediaEmptyController]>;
	findBar: Snippet<[FindController]>;
	suggestionBar: Snippet<[SuggestionBarPayload]>;
	commentCard: Snippet<[CommentCardPayload]>;
	commentsHeader: Snippet<[CommentsController]>;
	marqueeBox: Snippet<[MarqueeBoxPayload]>;
};

export type DocumentEditorPluginInput = {
	plugins?: DocumentEditorPlugins;
	extraPlugins?: readonly Plugin[];
	upload?: Uploader;
	/** Read on each `@` query, so the list may change after mount. */
	people: () => readonly DocumentEditorPerson[];
	/** Read on each `[[` query; `undefined` leaves the page link plugin out (unless it has a search). */
	pages: () => readonly DocumentEditorPage[] | undefined;
	comments?: CommentsClient | false;
	/** The current user's id among `people` (default the first person). */
	user?: string;
	/** The selector of the marquee's container (the editor's root). */
	container: string;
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

/** The plugins of a document editor, the app's `extraPlugins` first. */
export const documentEditorPlugins = (
	{
		plugins = {},
		extraPlugins = [],
		upload,
		people,
		pages,
		comments,
		user,
		container
	}: DocumentEditorPluginInput,
	chrome: DocumentEditorChrome
): Plugin[] => {
	const list: Plugin[] = [...extraPlugins];
	const on = <K extends DocumentEditorPluginKey>(
		key: K,
		make: (options: Partial<DocumentEditorPluginOptions[K]>) => Plugin
	) => {
		const options = optionsOf(plugins, key);
		if (options) list.push(make(options));
	};
	const withUpload = <T extends { upload?: Uploader }>(options: T): T =>
		upload && !options.upload ? { ...options, upload } : options;

	on('placeholder', () => () => ({ placeholder: richTextPlaceholder }));
	on('blockHandles', (options) =>
		createBlockHandlesPlugin({ handle: chrome.blockHandle, ...options })
	);
	on('arrowMove', () => createArrowMovePlugin());
	on('image', (options) => createImagePlugin(withUpload(options)));
	on('file', (options) => createFilePlugin(withUpload(options)));
	on('video', (options) => createVideoPlugin(withUpload(options)));
	on('audio', (options) => createAudioPlugin(withUpload(options)));
	on('mediaEmpty', () => createMediaEmptyPlugin({ empty: chrome.mediaEmpty }));
	on('imageToolbar', () => createImageToolbarPlugin({ toolbar: chrome.imageToolbar }));
	on('embed', (options) => createEmbedPlugin({ menu: chrome.urlPasteMenu, ...options }));
	on('bookmark', (options) => createBookmarkPlugin({ menu: chrome.urlPasteMenu, ...options }));
	on('code', (options) =>
		createCodePlugin({ header: chrome.codeHeader, menu: chrome.languageMenu, ...options })
	);
	on('markdownShortcuts', () => createMarkdownShortcutsPlugin());
	on('mention', (options) =>
		createMentionPlugin({
			menu: chrome.mentionMenu,
			items: (query) =>
				people()
					.filter((person) => matching(query, person.label))
					.map(({ id, label, description, avatar }) => ({ id, label, description, avatar })),
			...options
		})
	);
	const pageLink = optionsOf(plugins, 'pageLink');
	if (pageLink && (pageLink.search || pages())) {
		list.push(
			createPageLinkPlugin({
				menu: chrome.pageLinkMenu,
				search: (query) => (pages() ?? []).filter((page) => matching(query, page.title)),
				...pageLink
			})
		);
	}
	on('slashMenu', (options) => createSlashMenuPlugin({ menu: chrome.slashMenu, ...options }));
	on('toolbar', (options) =>
		createToolbarPlugin({ toolbar: chrome.toolbar, card: chrome.linkCard, ...options })
	);
	// Focus goes back to the grip that opened the menu, and keyboard-opened flyouts take it (the
	// menu pattern); `plugins.blockMenu.focusReturn: 'document'` gives Notion's behaviour back.
	on('blockMenu', (options) =>
		createBlockMenuPlugin({ menu: chrome.blockMenu, focusReturn: 'trigger', ...options })
	);
	on('columns', () => createColumnsPlugin());
	on('find', (options) => createFindPlugin({ bar: chrome.findBar, ...options }));
	on('marquee', (options) =>
		createMarqueePlugin({ box: chrome.marqueeBox, container, ...options })
	);
	on('toc', () => createTocPlugin());
	on('table', (options) =>
		createTablePlugin({
			grip: chrome.tableGrip,
			menu: chrome.tableMenu,
			add: chrome.tableAdd,
			...options
		})
	);
	on('equation', (options) => createEquationPlugin({ panel: chrome.equationPanel, ...options }));
	on('suggestions', () => createSuggestionsPlugin());
	on('suggestionBar', () => createSuggestionBarPlugin({ bar: chrome.suggestionBar }));
	on('sharedSuggestions', () => createSharedSuggestionsPlugin());
	on('calloutIcons', (options) =>
		createCalloutIconsPlugin({ picker: chrome.calloutIcons, ...options })
	);
	on('richText', (options) => createRichTextPlugin(options));
	if (comments) {
		const named = (id: string) => {
			const one = people().find((person) => person.id === id);
			return one ? { name: one.label, avatar: one.avatar, color: one.color } : undefined;
		};
		const me = user ?? people()[0]?.id ?? 'me';
		on('comments', (options) =>
			createCommentsPlugin({
				card: chrome.commentCard,
				header: chrome.commentsHeader,
				client: comments,
				user: { id: me, ...named(me) },
				users: named,
				...options
			})
		);
	}
	return list;
};
