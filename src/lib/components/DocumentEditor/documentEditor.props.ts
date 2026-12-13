import type { Snippet } from 'svelte';
import type {
	BlockMenuOptions,
	EquationPluginOptions,
	JsonDoc,
	MarqueeOptions,
	MediaPluginOptions,
	MentionItem,
	pageLinkPlugin,
	PageLinkItem,
	pagePlugin,
	Plugin,
	SlashItem
} from 'edytor/core';
import type { CrdtBackend } from 'edytor/collab';
import type { CommentsClient, HistoryClient, JSONDoc } from 'edytor';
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

/** Upload callback for image, file, video, and audio blocks. */
export type DocumentEditorUploader = NonNullable<MediaPluginOptions['upload']>;

/** Each bundled plugin's options, by its key in `plugins`. */
export type DocumentEditorPluginOptions = {
	richText: true;
	code: true;
	table: true;
	columns: true;
	image: { upload?: DocumentEditorUploader };
	file: { upload?: DocumentEditorUploader };
	video: { upload?: DocumentEditorUploader };
	audio: { upload?: DocumentEditorUploader };
	embed: true;
	bookmark: true;
	page: NonNullable<Parameters<typeof pagePlugin>[0]>;
	equation: EquationPluginOptions;
	mention: {
		search?: (query: string) => readonly MentionItem[] | Promise<readonly MentionItem[]>;
		trigger?: string;
	};
	pageLink: NonNullable<Parameters<typeof pageLinkPlugin>[0]>;
	toc: true;
	markdownShortcuts: true;
	find: true;
	dnd: true;
	marquee: MarqueeOptions;
	blockHandles: true;
	blockMenu: Pick<BlockMenuOptions, 'focusReturn' | 'items'>;
	slashMenu: { items?: readonly SlashItem[] };
	toolbar: true;
	comments: true;
	calloutIcons: { icons?: readonly string[]; columns?: number };
	imageToolbar: true;
	mediaEmpty: true;
	suggestions: true;
};

/** A bundled plugin's key in `plugins`. */
export type DocumentEditorPluginKey = keyof DocumentEditorPluginOptions;

/**
 * Which bundled plugins the editor lists, and their options: `false` leaves one out, `true` (or
 * absent) lists it with the editor's defaults, an object overrides its options.
 */
export type DocumentEditorPlugins = {
	[K in DocumentEditorPluginKey]?: boolean | DocumentEditorPluginOptions[K];
};

/**
 * Edit the document together: edytor v9's `<CollaborativeEdytor>` settings (`room`, optional
 * `url`, `offline`, `token`, `user`), OR a shared in-process `CrdtBackend` (`backend`) created
 * with `createCrdtBackend()` from `edytor/collab`, read once when the editor mounts. `snapshot`
 * paints a read-only preview until the collaborative chunk loads.
 *
 * Its code (Yjs, sync providers, and presence) loads only once this prop is set.
 */
export type DocumentEditorCollaboration = {
	/** The collaborative room name (used with `<CollaborativeEdytor>`). */
	room?: string;
	/** WebSocket sync URL (omit for offline IndexedDB-only collaboration). */
	url?: string;
	/** Persist updates locally in IndexedDB (default `true`). */
	offline?: boolean;
	/** Auth token or async token factory for WebSocket sync. */
	token?: string | (() => string | Promise<string>);
	/** Local presence user (`name`, optional `color`); defaults to `user` among `people`. */
	user?: { name: string; color?: string };
	/** Shared in-process CRDT backend (`createCrdtBackend()` from `edytor/collab`). */
	backend?: CrdtBackend;
	/** Read-only snapshot rendered until the collaborative module finishes loading. */
	snapshot?: JsonDoc | JSONDoc;
};

/** What `value` holds: edytor's document JSON (`JsonDoc`, or legacy v8 `JSONDoc`), or markdown with `format="markdown"`. */
export type DocumentEditorValue = JsonDoc | JSONDoc | string;

/** The form `value`, `defaultValue` and `onValueChange` use. */
export type DocumentEditorFormat = 'json' | 'markdown';

export type DocumentEditorProps = WithAttachments<{
	/**
	 * The document. `json` (the default `format`) is edytor v9's `JsonDoc` (legacy v8 `JSONDoc`
	 * inputs are also accepted and normalized); with `format="markdown"` a markdown string. A value
	 * the parent passes replaces the document (edits are lost, undo restarts); the value the editor
	 * reported does not. Bindable. With `collaboration` the shared document is the source of truth:
	 * `value` only seeds an empty room.
	 */
	value?: DocumentEditorValue | null;
	/** The document the editor starts with when `value` is omitted. */
	defaultValue?: DocumentEditorValue | null;
	/** Called after every change of the document, remote ones included, in `format`. */
	onValueChange?: (value: DocumentEditorValue) => void;
	/**
	 * The form of `value`: `json` (edytor's `JsonDoc`) or `markdown`. Markdown loads edytor's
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
	/** Your own edytor plugins, listed after the bundled ones (in v9 keymaps run last-to-first, so yours win). */
	extraPlugins?: Plugin[];
	/** Stores an image, file, video or audio a user adds; without it those accept links only. */
	upload?: DocumentEditorUploader;
	/** The people of `@` mentions, comment authors and collaborators. */
	people?: readonly DocumentEditorPerson[];
	/** The current user's id among `people` (comments' author, presence; default the first). */
	user?: string;
	/** The pages `[[` links to; the page link plugin is listed only with them. */
	pages?: readonly DocumentEditorPage[];
	/**
	 * Comment threads: pass `true` for in-memory threads, edytor's `CommentsClient`
	 * (`createMemoryCommentsClient` / `createCommentsClient`) for persistence, or `false` / omit to
	 * leave comments out.
	 */
	comments?: CommentsClient | boolean;
	/**
	 * Edit a shared document with others: edytor v9's `<CollaborativeEdytor>` settings or a shared
	 * `CrdtBackend`, read once. Absent: a local document, with no CRDT, sync or presence code loaded.
	 */
	collaboration?: DocumentEditorCollaboration;
	/**
	 * The versions of the document, for the version history panel (the palette's "Version history"
	 * and `api.openHistory()`): edytor's `HistoryClient`, an object with `list`, `read`, `restore`
	 * and `undo` (`createHistoryClient({ server, room })` for a room's history, or your own store).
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
	 * The review bar above the document while suggestions are on: the Editing / Suggesting
	 * switch, and Accept all and Reject all while suggestions are pending.
	 * @default true
	 */
	review?: boolean;
	/** Users may nest blocks (Tab, drops). Read once. @default true */
	nesting?: boolean;
	/** Text scale of the document and its menus. @default 'normal' */
	size?: Sizes;
	/** Room around the document: the page's gutters and the space under the last block. Inherits `Theme.defaultDensity`. */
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
