import type { Snippet } from 'svelte';
import type {
	AudioPluginOptions,
	BlockHandlesOptions,
	BlockMenuOptions,
	BookmarkPluginOptions,
	CalloutIconsOptions,
	CodePluginOptions,
	CollaborativeEdytorProps,
	CommentsClient,
	CommentsPluginOptions,
	EmbedPluginOptions,
	EquationPluginOptions,
	FilePluginOptions,
	FindPluginOptions,
	HistoryClient,
	ImagePluginOptions,
	JSONDoc,
	MarqueePluginOptions,
	MentionPluginOptions,
	PageLinkItem,
	PageLinkPluginOptions,
	Plugin,
	RichTextPluginOptions,
	SlashMenuOptions,
	TablePluginOptions,
	ToolbarOptions,
	Uploader,
	VideoPluginOptions
} from 'edytor';
import type { Density, Sizes } from '$lib/types/theme.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { WebMCPToolProp } from '$lib/utils/webmcp/webmcp.types.js';
import type { Messages } from '$lib/i18n/en.js';
import type { DocumentEditorApi } from './documentEditor.api.js';
import type { DocumentEditorThemeProps } from './documentEditor.theme.js';

/**
 * A person of the document: `@` mentions pick from them, comments show their name and avatar, and
 * presence paints their caret in their `color`.
 */
export type DocumentEditorPerson = {
	/** The person's id in your app: stored in mentions, comments and presence. */
	id: string;
	/** The name shown in menus, on comments and beside a collaborator's caret. */
	label: string;
	/** A line under the name in the `@` menu (an email, a role). */
	description?: string;
	/** An avatar image URL (http, https or a data image). */
	avatar?: string;
	/** A CSS colour for this person's caret and selection when collaborating. */
	color?: string;
};

/** A page `[[` links to: `{ id, title, href?, icon? }`. */
export type DocumentEditorPage = PageLinkItem;

/** Each bundled plugin's options, by its key in `plugins`. */
export type DocumentEditorPluginOptions = {
	richText: RichTextPluginOptions;
	code: CodePluginOptions;
	table: TablePluginOptions;
	columns: true;
	image: ImagePluginOptions;
	file: FilePluginOptions;
	video: VideoPluginOptions;
	audio: AudioPluginOptions;
	embed: EmbedPluginOptions;
	bookmark: BookmarkPluginOptions;
	equation: EquationPluginOptions;
	mention: Partial<MentionPluginOptions>;
	pageLink: Partial<PageLinkPluginOptions>;
	toc: true;
	markdownShortcuts: true;
	find: FindPluginOptions;
	marquee: MarqueePluginOptions;
	arrowMove: true;
	placeholder: true;
	blockHandles: BlockHandlesOptions;
	blockMenu: BlockMenuOptions;
	slashMenu: SlashMenuOptions;
	toolbar: ToolbarOptions;
	comments: Partial<Omit<CommentsPluginOptions, 'client'>>;
	calloutIcons: CalloutIconsOptions;
	imageToolbar: true;
	mediaEmpty: true;
	suggestions: true;
	suggestionBar: true;
	sharedSuggestions: true;
};

/** A bundled plugin's key in `plugins`. */
export type DocumentEditorPluginKey = keyof DocumentEditorPluginOptions;

/**
 * Which bundled plugins the editor lists, and their options: `false` leaves one out, `true` (or
 * absent) lists it with the editor's own menus, an object lists it with these options over them (a
 * menu snippet of your own among them: `{ slashMenu: { menu } }`).
 */
export type DocumentEditorPlugins = {
	[K in DocumentEditorPluginKey]?: boolean | DocumentEditorPluginOptions[K];
};

/**
 * Edit the document together: the settings of edytor's `<CollaborativeEdytor>`, passed as they are
 * and read once, when the editor mounts. `room` alone keeps a copy in the browser (IndexedDB) and
 * syncs the open tabs; with `server` people edit the room together, with presence. `document`
 * shares one CRDT document between views (edytor's `createDocument()`), `sync` is a custom
 * provider and `snapshot` paints the room's JSON until the document is ready.
 *
 * Its code (Yjs, the sync providers and presence) loads only once this prop is set.
 */
export type DocumentEditorCollaboration = Pick<
	CollaborativeEdytorProps,
	| 'room'
	| 'server'
	| 'params'
	| 'actor'
	| 'presence'
	| 'requireHydration'
	| 'onSyncExpired'
	| 'onSyncRefused'
	| 'document'
	| 'sync'
	| 'snapshot'
>;

/** What `value` holds: edytor's document JSON, or markdown with `format="markdown"`. */
export type DocumentEditorValue = JSONDoc | string;

/** The form `value`, `defaultValue` and `onValueChange` use. */
export type DocumentEditorFormat = 'json' | 'markdown';

export type DocumentEditorProps = WithAttachments<{
	/**
	 * The document. `json` (the default `format`) is edytor's document JSON; with
	 * `format="markdown"` a markdown string. A value the parent passes replaces the document (edits
	 * are lost, undo restarts); the value the editor reported does not. Bindable. With
	 * `collaboration` the shared document is the source of truth: `value` only seeds an empty room.
	 */
	value?: DocumentEditorValue | null;
	/** The document the editor starts with when `value` is omitted. */
	defaultValue?: DocumentEditorValue | null;
	/** Called after every change of the document, remote ones included, in `format`. */
	onValueChange?: (value: DocumentEditorValue) => void;
	/**
	 * The form of `value`: `json` (edytor's `JSONDoc`) or `markdown`. Markdown loads edytor's
	 * converter on demand and keeps what markdown can say (no colours, comments or columns).
	 * @default 'json'
	 */
	format?: DocumentEditorFormat;
	/** Shows the document without letting anyone change it: no handles, menus or toolbar. */
	readOnly?: boolean;
	/** The hint an empty paragraph shows (default: the catalog's "Type '/' for commands"). */
	placeholder?: string;
	/** The accessible name of the document (default: the catalog's "Document"). */
	label?: string;
	/** The bundled plugins on or off, and their options. */
	plugins?: DocumentEditorPlugins;
	/** Your own edytor plugins, listed before the bundled ones (their kinds and keys win). */
	extraPlugins?: Plugin[];
	/** Stores an image, file, video or audio a user adds; without it those accept links only. */
	upload?: Uploader;
	/** The people of `@` mentions, comment authors and collaborators. */
	people?: readonly DocumentEditorPerson[];
	/** The current user's id among `people` (comments' author, presence; default the first). */
	user?: string;
	/** The pages `[[` links to; the page link plugin is listed only with them. */
	pages?: readonly DocumentEditorPage[];
	/**
	 * The comment threads' store: edytor's `createMemoryCommentsClient({ user })` in memory, or a
	 * room's `createCommentsClient`. None (or `false`): no comments.
	 */
	comments?: CommentsClient | false;
	/**
	 * Edit a shared document with others: edytor's `<CollaborativeEdytor>` settings, read once. The
	 * actor defaults to `user` among `people`; a `document` of your own carries its actor. Absent:
	 * a local document, with no CRDT, sync or presence code loaded.
	 */
	collaboration?: DocumentEditorCollaboration;
	/**
	 * The versions of the document, for the version history panel (the palette's "Version history"
	 * and `api.openHistory()`): edytor's `HistoryClient`, an object with `list`, `read`, `restore`
	 * and `undo` (`createHistoryClient({ server, room })` for a room's history, or your own store).
	 * With `collaboration`, the room writes a restore and every view receives it; on a local
	 * document the editor writes the restored version itself once `restore` answers `applied`.
	 * The panel's code loads only once it opens. None (or `false`): no history.
	 */
	history?: HistoryClient | false;
	/**
	 * How the document appears to AI agents under `<Theme webmcp>`: `read_editor_document`,
	 * `search_editor_document`, and, unless `readOnly`, `insert_blocks`, `replace_block` and
	 * `delete_block`. `name`, `title` and `description` apply to `read_editor_document`, `consequential`
	 * to the edits. `false` keeps it from agents.
	 */
	tool?: WebMCPToolProp;
	/**
	 * The command palette on Mod+K (insert a block, turn the block into another, go to a heading,
	 * find, comments and suggestions). `false` leaves it out.
	 * @default true
	 */
	commandPalette?: boolean;
	/**
	 * The review bar above the document while shared suggestions are on: the Editing / Suggesting
	 * switch, and Accept all and Reject all while suggestions are pending.
	 * @default true
	 */
	review?: boolean;
	/** Users may nest blocks (Tab, drops). Read once. @default true */
	nesting?: boolean;
	/** Text scale of the document and its menus. @default 'normal' */
	size?: Sizes;
	/** Room around the document: the page's gutters and the space under the last block. @default 'normal' */
	density?: Density;
	/** Lets the document use the whole width instead of a reading column. @default false */
	fullWidth?: boolean;
	/** Bindable handle to focus, insert, export and open the find bar or the palette. Browser only. */
	api?: DocumentEditorApi;
	/** Rendered above the document, with the handle (a title, your own toolbar). */
	header?: Snippet<[DocumentEditorApi]>;
	/** Rendered below the document, with the handle. */
	footer?: Snippet<[DocumentEditorApi]>;
	/** Per-instance i18n overrides merged over the global catalog. */
	i18n?: Partial<Messages>;
	/** A class on the root element. */
	class?: string;
	/** Theme overrides for the editor's parts. */
	theme?: DocumentEditorThemeProps;
}>;
