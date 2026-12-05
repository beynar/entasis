export const documentEditorDescription = `
# DocumentEditor Component

A Notion-style document editor on edytor 8: slash menu, block handles and block menu, a selection toolbar with links and colours, tables, columns, code with languages, callouts, equations, images, files, video, audio, embeds and bookmarks, mentions, page links, a table of contents, find and replace, comments and suggestions, all drawn with entasis menus (their floating panels are entasis Popovers, shown in the browser's top layer from inside the editor's overlay, so no sticky header or stacking context covers them), plus a Mod+K command palette. Local by default: edytor's local-first \`<Edytor>\`, with no CRDT, sync or presence code loaded. \`collaboration\` switches to edytor's \`<CollaborativeEdytor>\` (shared document, sync, carets of the other people), loaded on demand. \`history\` adds a version history panel (edytor's \`VersionHistory\`: versions, a read-only preview with what changed since, restore and undo), and under \`<Theme webmcp>\` agents read and edit the document as a person does.

Requires the optional peer \`edytor\` (^8.1.0). Equations load KaTeX from a CDN by default.

## Basic Usage

\`\`\`svelte
<script lang="ts">
	import { DocumentEditor, type DocumentEditorValue } from 'entasis/document-editor';

	let value = $state<DocumentEditorValue>({
		children: [{ type: 'paragraph', content: [{ text: 'Hello' }] }]
	});
</script>

<DocumentEditor bind:value />
\`\`\`

## Markdown

\`\`\`svelte
<DocumentEditor format="markdown" defaultValue={'# Notes\\n\\nStart here.'} onValueChange={save} />
\`\`\`

With \`format="markdown"\`, \`value\`, \`defaultValue\` and \`onValueChange\` use markdown strings. The converter (edytor's \`edytor/export\`) loads on demand, so a markdown value renders in the browser; markdown keeps what it can say (no colours, comments or columns).

## Props
- **value**: \`JSONDoc | string | null\` (bindable) - The document: edytor's document JSON, or markdown with \`format="markdown"\`. A value the parent passes replaces the document (edits are lost, undo restarts); the value the editor reported does not. With \`collaboration\`, the shared document is the source of truth and \`value\` only seeds an empty room
- **defaultValue**: \`JSONDoc | string | null\` - The document it starts with when \`value\` is omitted
- **onValueChange**: \`(value) => void\` - After every change of the document (remote ones included), in \`format\`
- **format**: \`'json' | 'markdown'\` (default: \`'json'\`)
- **readOnly**: boolean (default: false) - Shows the document without letting anyone change it: no handles, menus, toolbar or palette
- **placeholder**: string - The hint an empty paragraph shows (default: the catalog's "Type '/' for commands")
- **label**: string - The accessible name of the document (default: the catalog's "Document")
- **plugins**: \`DocumentEditorPlugins\` - Each bundled plugin on or off and its options: \`false\` leaves one out, \`true\` or absent lists it with the editor's menus, an object passes options (a menu snippet of your own among them: \`{ slashMenu: { menu } }\`). Keys: \`richText\`, \`code\`, \`table\`, \`columns\`, \`image\`, \`file\`, \`video\`, \`audio\`, \`embed\`, \`bookmark\`, \`equation\`, \`mention\`, \`pageLink\`, \`toc\`, \`markdownShortcuts\`, \`find\`, \`marquee\`, \`arrowMove\`, \`placeholder\`, \`blockHandles\`, \`blockMenu\`, \`slashMenu\`, \`toolbar\`, \`comments\`, \`calloutIcons\`, \`imageToolbar\`, \`mediaEmpty\`, \`suggestions\`, \`suggestionBar\`, \`sharedSuggestions\`. Read once
- **extraPlugins**: \`Plugin[]\` - Your own edytor plugins, listed before the bundled ones. Read once
- **upload**: edytor \`Uploader\` - Stores an image, file, video or audio a user adds (\`(file, { progress }) => Promise<string>\`, the stored file's URL; call \`progress(fraction)\` as it goes); without it those accept links only
- **people**: \`{ id, label, description?, avatar?, color? }[]\` - The \`@\` mentions, the comment authors and the collaborators (their name and caret colour)
- **user**: string - The current user's id among \`people\` (comments' author, presence; default the first person)
- **pages**: \`{ id, title, href?, icon? }[]\` - The pages \`[[\` links to; the page link plugin is listed only with them
- **comments**: edytor \`CommentsClient\` | false - The comment threads' store: \`createMemoryCommentsClient({ user })\` in memory, or a room's \`createCommentsClient\`. None: no comments
- **history**: edytor \`HistoryClient\` | false - The versions of the document for the version history panel: an object with \`list()\`, \`read(key)\`, \`restore(key)\` and \`undo()\` (\`createHistoryClient({ server, room, params })\` for a room's history, or your own store). Opened by the palette's "Version history" and \`api.openHistory()\`. With \`collaboration\` the room writes a restore and every view receives it; on a local document the editor writes the restored version itself once \`restore\` answers \`applied\` (the view remounts on it, every block keeping its id; Mod+Z history starts over, Undo restore takes it back while the panel is open). The panel's code (and edytor's history client) loads the first time it opens
- **tool**: \`WebMCPToolProp\` - How the document appears to AI agents under \`<Theme webmcp>\` (below); \`name\`, \`title\` and \`description\` apply to \`read_editor_document\`, \`consequential\` to the edits; \`false\` keeps it from agents
- **collaboration**: \`DocumentEditorCollaboration\` - Edit a shared document with others: edytor's \`room\`, \`server\`, \`params\`, \`actor\`, \`presence\`, \`requireHydration\`, \`onSyncExpired\`, \`onSyncRefused\`, \`document\`, \`sync\` and \`snapshot\`, passed as they are and read once. The actor defaults to the current user among \`people\` (name, colour); a \`document\` of your own carries its actor (\`createDocument({ actor })\`), so \`actor\` and \`requireHydration\` go there. Until its code loads (and on the server) the editor shows \`snapshot\` (else the seed) read-only
- **commandPalette**: boolean (default: true) - The Mod+K palette: insert a block, turn the block into another kind, go to a heading, find, comment, show or hide resolved comments, start or stop suggesting, accept or reject all, version history (with \`history\`), undo, redo
- **review**: boolean (default: true) - The bar above the document while shared suggestions are on: Editing / Suggesting, Accept all and Reject all
- **nesting**: boolean (default: true) - Users may nest blocks (Tab, drops). Read once
- **size**: \`'small' | 'normal' | 'large'\` (default: \`'normal'\`) - The document's text (14, 16, 18px) and its menus
- **density**: \`'compact' | 'normal' | 'comfortable'\` (default: \`'normal'\`) - The room around the document: gutters (where the handles sit), the space above the first and under the last block
- **fullWidth**: boolean (default: false) - The whole width instead of a 708px reading column
- **api**: \`DocumentEditorApi\` (bindable) - The handle below
- **header**, **footer**: \`Snippet<[DocumentEditorApi]>\` - Above and below the document, in its column
- **i18n**: \`Partial<Messages>\` - Per-instance catalog overrides (\`documentEditor*\` keys)
- **class**, **theme** - Root class; theme slots \`root\`, \`page\`, \`slot\`, \`review\`, \`loading\`, \`surface\`, \`menu\`, \`menuList\`, \`menuField\`, \`menuHeading\`, \`menuEmpty\`, \`menuFooter\`, \`rowIcon\`, \`rowHint\`, \`swatch\`, \`toggle\`, \`toolbar\`, \`divider\`, \`panel\`, \`swatches\`, \`linkUrl\`, \`handle\`, \`tableGrip\`, \`tableAdd\`, \`bar\`, \`barRow\`, \`count\`, \`error\`, \`mediaEmpty\`, \`mediaForm\`, \`codeButton\`, \`iconGrid\`, \`iconChoice\`, \`commentCard\`, \`commentQuote\`, \`commentMeta\`, \`commentBody\`, \`suggestionBar\`, \`suggestionLabel\`, \`historyFrame\`, \`history\`, \`historyPreview\`, \`historyHeader\`, \`historyTitle\`, \`historyLegend\`, \`historyCount\`, \`historyPage\`, \`historySide\`, \`historyHeading\`, \`historyList\`, \`historyOption\`, \`historyOptionTitle\`, \`historyOptionMeta\`, \`historyEmpty\`, \`historyFooter\`, \`historyStatus\`, \`historyActions\`

## DocumentEditorApi
\`bind:api\`, and the argument of \`header\` and \`footer\`: \`ready\`, \`readOnly\`, \`collaborative\`, \`focus(position?: 'start' | 'end')\`, \`getJSON()\`, \`getText()\`, \`exportMarkdown(): Promise<string>\`, \`exportHTML(): Promise<string>\`, \`outline(): { id, level, text }[]\`, \`goTo(id)\`, \`insertText(text, position?: 'caret' | 'end' | { after: blockId })\`, \`insertBlocks(blocks, position?)\`, \`openFind(query?)\`, \`openCommandPalette()\`, \`openHistory()\` (\`false\` without \`history\`), \`undo()\`, \`redo()\`.

## Collaboration

\`\`\`svelte
<DocumentEditor
	{people}
	user="ada"
	collaboration={{ room: 'doc-42', server: 'wss://sync.example.com/rooms', params: { token } }}
/>
\`\`\`

The collaborative module (CRDT document, sync providers, presence) is a separate chunk imported only when \`collaboration\` is set; a local editor never loads it.

## Version history

\`\`\`svelte
<script lang="ts">
	import { createHistoryClient } from 'edytor';
	import { DocumentEditor, type DocumentEditorApi } from 'entasis/document-editor';

	const history = createHistoryClient({ server: 'https://sync.example.com/history', room: 'doc-42' });
	let api = $state<DocumentEditorApi>();
</script>

<button onclick={() => api?.openHistory()}>Version history</button>
<DocumentEditor
	bind:api
	{history}
	collaboration={{ room: 'doc-42', server: 'wss://sync.example.com/rooms' }}
/>
\`\`\`

A dialog lists the versions, newest first (their day and half of the day, their editors named from \`people\`, when they were saved and their size), previews the selected one read-only with the blocks added, removed and changed since highlighted (Highlight changes turns it off), and restores it after a confirmation; Undo restore takes the restore back while the dialog is open. A reader (\`readOnly\`) gets no Restore. The list is a listbox: arrows move the selection and the preview, Home and End go to the newest and the oldest. Outcomes (restored, unchanged, unavailable, denied, failed) are announced in a polite live region. edytor has no in-memory history: a local app keeps its own versions and hands any object with the four methods (the docs page has one).

## WebMCP
Under \`<Theme webmcp>\` (its code loads only then):
- **read_editor_document** \`{ format?: 'markdown' | 'text', from?: blockId, to?: blockId }\` - The outline (headings with ids and levels) and the top-level blocks with their id, type and content (markdown by default). At most 200 blocks or 20,000 characters a call: \`leftOut\` and a message say how many were left out and the \`from\` that reads on. Says \`readOnly\`, \`suggesting\` and the pending suggestions
- **search_editor_document** \`{ query, caseSensitive? }\` - The blocks at any depth whose text holds the phrase, with their ids (50 at most, with the total)
- **insert_blocks** \`{ content, format?: 'markdown' | 'text', after?: blockId }\` - New blocks at the end or after a block (or heading)
- **replace_block** \`{ id, content, format? }\` - Rewrites a block (a childless block that stays one block keeps its id)
- **delete_block** \`{ id }\` - Deletes a block and its children

Edits go through the view as a person's do: one undo step each (Mod+Z), \`onValueChange\` sees \`isAgentAction()\`, and while the editor is suggesting they are written as suggestions a person accepts or rejects (the result says \`suggested: true\`). A read-only document offers only the two reads (a call already on its way is refused with the reason). An unknown id is refused with the current top-level ids. Nothing is offered from a \`data-webmcp-off\` or \`aria-hidden\` zone, and only the topmost modal's tools stay (the history dialog's own buttons while it is open).

## Keyboard
- \`/\` opens the slash menu; \`@\` mentions; \`[[\` links a page; Markdown shortcuts (\`#\`, \`-\`, \`1.\`, \`[]\`, \`>\`, \`\`\`\`\`\`) turn a line into a block
- Mod+K opens the command palette (with a selection, the toolbar's link field takes it first); Mod+F the find bar (Enter next, Shift+Enter previous, Escape closes)
- Alt+F10 reaches the selection toolbar (arrows move, Escape returns); a block's grip opens its menu (its Turn into and Color flyouts take focus; Escape gives focus back to the grip, or set \`plugins.blockMenu.focusReturn: 'document'\` for Notion's return to the text), Alt+arrows move the block; Mod+Shift+M comments the selection
- Menus keep the editor's caret: arrows move, Enter picks, Escape closes and restores the caret

## Styling hooks
- The version history: \`data-document-editor-history\` on the panel (and \`preview\` on its page), \`data-document-editor-version\` and \`data-selected\` on its versions, \`data-failed\` on its status; edytor's \`--edytor-version-added\`, \`-removed\`, \`-changed\` (tints) and their \`-bar\` variants colour the highlights
- \`data-entasis-document-editor\` on the root, with \`data-size\`, \`data-density\`, \`data-full-width\`, \`data-readonly\`, \`data-collaborative\`, \`data-ready\`
- Menus, bars, panels and cards: \`data-document-editor-menu\` (which menu), \`data-open\`, \`data-side\`, \`data-align\`; rows: \`data-highlighted\`, \`data-disabled\`, \`data-current\`; handles: \`data-document-editor-handle\`, \`data-draggable\`
- CSS variables: \`--document-editor-page-max\`, \`--document-editor-gutter\`, \`--document-editor-head\`, \`--document-editor-tail\`, \`--document-editor-font-size\`
- The document carries edytor's hooks (\`data-edytor-block\`, \`data-edytor-type\`…) and the \`edytor-notion\` class (edytor's Notion theme, mapped onto the kit's tokens in light and dark)

The typed maps \`documentEditorDataAttributes\` and \`documentEditorCssVariables\` (from \`entasis/document-editor\`) list each name with its meaning.
`;
