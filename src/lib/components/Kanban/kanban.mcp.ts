export const kanbanDescription = `
# Kanban Component

A column board with drag-and-drop cards, built on the \`useDndList\` attachment
utility. Cards reorder within a column and move across
columns; columns themselves reorder by dragging their header. It supports a
live placeholder preview or an insertion-line indicator; accept/reject logic and
edge math come from the utility. Opt-in extras: swimlanes (\`lanes\`), keyboard moves
(\`keyboard\`) and multi-select (\`selectionMode\`), which drags or moves the selected cards
together. A board without them renders and behaves exactly as before.

## Basic Usage

\`\`\`svelte
<script>
	import { Kanban } from 'entasis/kanban';

	let columns = $state([
		{ id: 'todo', title: 'Todo', cards: [{ id: 'a', title: 'Write specs' }] },
		{ id: 'doing', title: 'Doing', cards: [] },
		{ id: 'done', title: 'Done', cards: [] }
	]);
</script>

<Kanban bind:columns />
\`\`\`

## Props

### Core Props
- **columns**: KanbanColumnData[] (bindable, required) - The board data; reassigned on every card/column move
  - KanbanColumnData: { id, title, cards, color?, limit? }
  - KanbanCard: { id, title?, description?, laneId? } — only \`id\` is required; \`title\`/\`description\` feed the default card (title falls back to id); \`laneId\` names the card's lane on a board with \`lanes\`. Extend with your own fields and render them via the card snippet
- **accepts**: ({ card, from, to, fromLane?, toLane? }) => boolean - Cross-column move policy; return false to reject (no preview, drop ignored). Column \`limit\` is enforced on top. With \`lanes\` it is also asked for a lane change inside one column (\`from === to\`) and gets \`fromLane\`/\`toLane\`. A multiple selection moving together asks it for every card; one refusal refuses the move.
- **sortableColumns**: boolean (default: true) - Columns reorder by dragging their header
- **disabled**: boolean (default: false) - Read-only board: cards and columns render but cannot move
- **canDrag**: ({ card, column }) => boolean - Per-card drag gate; return false to keep a card in place
- **cardHandle**: boolean (default: false) - Cards drag only from an element marked \`data-dnd-handle\` — for cards with interactive content. The default card renders a grip; custom card snippets receive it as the \`handle\` param (\`{@render handle()}\`) or mark their own element
- **density**: 'compact' | 'normal' | 'comfortable' (defaults to Theme.defaultDensity) - Spacing token scaling header, list and card paddings/gaps; also stamped as data-density on the root
- **columnHeight**: string - Fixed column height (any CSS length, e.g. '28rem'). Card lists scroll inside it and auto-scroll while a drag hovers near their edges, so cards can be dropped anywhere in a long column. Columns stretch to the tallest by default so an empty column remains a drop target. Pass \`columnHeight="auto"\` for individual heights.
- **columnMinWidth** sets the minimum width of each column (default \`17rem\`, capped at the available width). Columns divide extra space evenly.
- **descriptionLines** limits default descriptions to two lines. Use zero to show everything.
- **bleed** moves the page padding inside the scroll area on a full-width board. Ancestors that clip paint must allow overflow up to the page edge.
- **scrollButtons** shows a button on each side with more columns, centered on the visible board. It follows reading direction and reduced motion.
- **scrollFade** enables the optional horizontal fade. All three switches default to false.

\`\`\`svelte
<div class="px-xl">
  <Kanban bind:columns bleed scrollButtons columnMinWidth="17rem" descriptionLines={2} />
</div>
\`\`\`

- **indicator**: boolean (default: false) - Keeps cards and columns in place during drag and draws the shared insertion line. When false, the dragged card/column renders as a dimmed placeholder at its prospective slot.
- **animated**: boolean (default: true) - Enables FLIP movement for the live preview and final settling after drop. The bound columns state only changes at drop. Automatically disabled under prefers-reduced-motion.

### Swimlanes
- **lanes**: KanbanLane[] - Rows crossing every column under one shared header row. KanbanLane: { id, title, open?, defaultOpen? }. Each card names its lane with \`laneId\` (missing or unknown → first lane); a move into another lane rewrites the card's \`laneId\` in \`columns\` (a new card object). An empty array means no lanes.
  - **limit with lanes**: a column \`limit\` is a WIP limit for the whole column, across lanes. A full column refuses cards from other columns in every lane; a lane change inside a column never hits its own limit. The header count stays "n / limit" for the column.
  - **open state** follows the disclosure law per lane: leave \`open\` out and the board keeps it (from \`defaultOpen\`, default true); set \`open\` to control it yourself from \`onLaneOpenChange\`.
  - One scroll container for the whole board: give the board a height (\`class="h-[40rem]"\`) to scroll lanes under the sticky header row; lane titles stick to the inline start when it scrolls sideways. \`columnHeight\` and the \`column\` slot do not apply with lanes. Track widths come from \`--kanban-column-min\`/\`--kanban-column-max\` (17rem / 1fr).
- **onLaneOpenChange**: ({ lane, index, open, details }) => void - Before a lane expands or collapses. \`details.reason\` is \`trigger-press\` from the header (or \`api.toggle(event)\`), \`imperative-action\` from \`api.setOpen(open)\` without an event; \`details.cancel()\` keeps the lane as it is
- **laneHeader**: Slot<KanbanLanePayload> — a snippet taking { lane, index, count, open, api } - Replaces the default lane toggle (chevron, title, card count). \`api\` is a KanbanLaneApi: { open, triggerAttributes, toggle(event?), setOpen(open, event?) }; render your own button with \`{...api.triggerAttributes}\` (aria-expanded, aria-controls) and \`onclick={api.toggle}\`

### Keyboard
- **keyboard**: boolean (default: false) - Cards take focus and move without a pointer. The board is one tab stop (the last focused card); the arrow keys move between cards (left/right across columns, mirrored right to left; up/down within a column and on into the next lane), Home/End jump within a column, printable keys type ahead. Space or Enter picks the focused card up; then the arrow keys choose its column (left/right), position (up/down, Home/End) and lane (up/down past a lane's ends, Page Up/Page Down); Space or Enter drops; Escape (or Tab) puts it back. Columns that refuse the card (\`accepts\`, \`limit\`) are skipped, or announced as refused when nothing further takes it; a card \`canDrag\` refuses is announced and not picked up. Every step is announced in a live region in the active locale. The move runs through the same checks, \`onCardDragStart\`/\`onCardDragEnd\` and \`onCardMove\` as a drag, and focus stays on the moved card. Each card list becomes a \`listbox\` of \`option\` cards (APG listbox pattern): keep interactive controls out of cards. To give Enter another meaning, handle \`onkeydowncapture\` on the board and call \`preventDefault()\`.

### Selection
- **selectionMode**: 'none' | 'single' | 'multiple' (default: 'none') - Turns on card selection (and makes cards focusable, as with \`keyboard\`).
  - Pointer: ⌘/Ctrl-click toggles a card; Shift-click adds the range from the last clicked card within its column (just the card across columns). A plain click selects nothing, so card activation keeps working; a plain click on a list's empty space clears.
  - Keyboard: Ctrl/⌘+Space toggles the focused card, Shift+Space adds the range from the anchor, Shift+ArrowUp/Down extends while moving focus, Ctrl/⌘+A selects the focused card's column (its lane cell with lanes), Escape clears.
  - Dragging, or keyboard-moving, a selected card moves every selected card that \`canDrag\` lets move; they land together as one block in board order around the dragged card. An unselected card moves alone. One \`onCardMove\` reports them all in \`cards\`.
- **selection**: string[] (bindable) - Selected card ids, in the order they were selected. Ids of cards no longer on the board stay until you remove them.
- **defaultSelection**: string[] - Initial selection when \`selection\` is not bound.
- **onSelectionChange**: (selection: string[]) => void - After a person changes the selection; parent updates stay silent.

### Event Props
- **onCardMove**: ({ card, from, to, columns, cards }) => void - Fires once per completed move (pointer, keyboard or agent; same-column reorders included), AFTER the single \`columns\` reassignment; \`columns\` is the new board state. \`from\`/\`to\` are KanbanCardPlace: { columnId, index } where \`index\` is the position in the column's \`cards\`, plus \`laneId\` and \`laneIndex\` (position among that lane's cards in the column) on a board with lanes. \`card\` is the card as it is after the move (new \`laneId\` after a lane change). \`cards\` lists every moved card as { card, from, to } in board order — one entry for a single move, several when a selection moved together
- **onColumnMove**: ({ column, from, to }) => void - Fires when a column is reordered
- **onCardDragStart**: ({ card, column, index }) => void - A card drag started (pointer drag or keyboard pick-up)
- **onCardDragEnd**: ({ card, dropped }) => void - A card drag ended (drop or cancel), after state updates

### Content Props (Slots)

Every content slot is a \`Slot\`: pass a plain string for static text, or a snippet for markup.

- **card**: Slot<KanbanCardPayload> — a string or a snippet taking { card, column, index, columnIndex, isDragging, handle, selected, lane } - Custom card renderer (default: title + muted description). \`index\` and \`columnIndex\` are the rendered positions (following the live preview unless \`indicator\` is enabled); \`isDragging\` identifies the dragged card; \`handle\` is the ready-made drag grip (data-dnd-handle) — render it wherever the grip belongs, it is empty unless \`cardHandle\` is on; \`selected\` is true for a card in \`selection\` (style it — the row also carries \`data-selected\` and, for a custom card, a selected ring); \`lane\` is the card's lane with \`lanes\`
- **columnHeader**: Slot<KanbanColumnPayload> — a string or a snippet taking { column, index } - Custom header (default: color dot + title + count, count shows "n / limit" when a limit is set)
- **columnFooter**: Slot<KanbanColumnPayload> — a string or a snippet taking { column, index } - Rendered below the card list (e.g. an "Add card" button), via the \`footer\` theme part
- **column**: Slot<KanbanColumnContentPayload> — a string or a snippet taking { column, index, header, items, footer } - Full column composition: \`header\`/\`items\`/\`footer\` are ready-made snippets (\`items\` is the dnd-wired card list — drop target, live preview, animations). Render them in any arrangement with your own chrome; replaces the default layout inside the column shell.

\`\`\`svelte
<Kanban bind:columns>
	{#snippet column({ column, header, items })}
		{@render header()}
		{@render items()}
		<button onclick={() => addCard(column.id)}>+ Add card</button>
	{/snippet}
</Kanban>
\`\`\`
- **empty**: Slot<KanbanEmptyPayload> — a string or a snippet taking { column } - Rendered inside an empty column's list (via the \`empty\` theme part). Nothing renders by default — the empty list keeps its min-height and data-dnd-over tint as the drop area

### Styling Props
- **class**: string - Classes for the board container
- **ref**: HTMLElement | null (bindable) - Reference to the board's root element; other HTML attributes spread onto it
- **theme**: KanbanThemeProps - Theme overrides

## Behavior notes

- A column with \`limit\` rejects incoming drops when full (its own reorders still work); the header count renders "n / limit".
- Cards from another Kanban instance on the same page are rejected automatically (list ids are namespaced per board).
- Drop position uses the live preview by default: the dragged card sits dimmed ([data-kanban-preview]) at the slot it would land in and cards part to make room. With \`indicator\`, cards remain fixed and the shared line marks the insertion edge. The hovered column list also tints (data-dnd-over).
- The pointer holds the card where it took it; let go, the card joins its place. Escape puts it back.
- Beside a column the last place aimed at stays, and the drop still lands there (the preview always shows what a drop will do). The header and the footer of a column aim at its first and last place. Over a column that refuses the card, the preview returns to where the card was, the cursor says so, and a drop changes nothing.
- On a touch screen, a finger that rests on a card picks it up and one that moves first scrolls; a grip (\`cardHandle\`) starts at once. The wheel scrolls what is under the pointer during a drag.
- With \`columnHeight\` set (or any scrollable ancestor), dragging near a scroll container's edge auto-scrolls it; the board itself also auto-scrolls horizontally when dragging near its sides.
- While the columns are wider than the board, the root becomes a named \`role="region"\` with \`tabindex="0"\` so the horizontal scroll is reachable from the keyboard; the tab stop disappears again once everything fits.

### Scrollable columns
\`\`\`svelte
<Kanban bind:columns columnHeight="28rem" />
\`\`\`

## Examples

### Move policy and limits
\`\`\`svelte
<Kanban
	bind:columns
	accepts={({ from, to }) => forwardOnly(from.id, to.id)}
	onCardMove={(move) => console.log(move)}
/>
\`\`\`

### Custom card
\`\`\`svelte
<script lang="ts">
	import { Kanban, type KanbanCard, type KanbanColumnData } from 'entasis/kanban';
	import { Chip } from 'entasis/chip';

	// Extend KanbanCard with your own fields; the card snippet receives them typed.
	type TaskCard = KanbanCard & { priority: 'high' | 'low' };

	let columns: KanbanColumnData<TaskCard>[] = $state([
		{ id: 'todo', title: 'Todo', cards: [{ id: 'a', title: 'Write specs', priority: 'high' }] },
		{ id: 'done', title: 'Done', cards: [] }
	]);
</script>

<Kanban bind:columns>
	{#snippet card({ card })}
		<div class="rounded-lg bg-surface-floating px-3 py-2 ring-1 ring-neutral/10">
			<span class="text-sm font-medium">{card.title}</span>
			<Chip size="small" color={card.priority === 'high' ? 'danger' : 'info'}>{card.priority}</Chip>
		</div>
	{/snippet}
</Kanban>
\`\`\`

### Swimlanes
\`\`\`svelte
<script lang="ts">
	import { Kanban, type KanbanCard, type KanbanColumnData, type KanbanLane } from 'entasis/kanban';

	// Rows by person: each card names its lane; a move into another lane rewrites laneId.
	const lanes: KanbanLane[] = [
		{ id: 'ana', title: 'Ana' },
		{ id: 'ben', title: 'Ben', defaultOpen: false }
	];
	let columns: KanbanColumnData<KanbanCard>[] = $state([
		{ id: 'todo', title: 'Todo', cards: [{ id: 't1', title: 'Spec', laneId: 'ana' }] },
		{ id: 'doing', title: 'Doing', limit: 3, cards: [{ id: 't2', title: 'API', laneId: 'ben' }] }
	]);
</script>

<Kanban
	bind:columns
	{lanes}
	keyboard
	class="h-[36rem]"
	onCardMove={({ card, to }) => save(card.id, { state: to.columnId, assignee: to.laneId })}
>
	{#snippet laneHeader({ lane, count, api })}
		<button {...api.triggerAttributes} onclick={api.toggle}>{lane.title} · {count}</button>
	{/snippet}
</Kanban>
\`\`\`

### Selection and bulk moves
\`\`\`svelte
<script lang="ts">
	let selection = $state<string[]>([]);
</script>

<Kanban
	bind:columns
	bind:selection
	selectionMode="multiple"
	keyboard
	onCardMove={({ cards }) => saveMany(cards.map(({ card, to }) => ({ id: card.id, ...to })))}
>
	{#snippet card({ card, selected })}
		<div class={selected ? 'ring-2 ring-selected rounded-md p-md' : 'rounded-md p-md'}>{card.title}</div>
	{/snippet}
</Kanban>
<p>{selection.length} selected</p>
\`\`\`

## Theme Customization

Parts: root, column, columnWrapper (dragging variant), columnHeader (sortable,
density variants), columnDot, columnTitle, count, list (density), card (density,
handle, selected variants), cardWrapper (dragging — the dimmed placeholder and the cards a
selection carries; focusable, selected, custom), cardHandle, cardTitle, cardDescription, empty,
footer (density); with lanes: lanes (the grid), headerRow, laneHeader, laneToggle, laneChevron
(open), laneRow.

\`\`\`svelte
<Kanban
	bind:columns
	theme={{
		column: { base: 'w-80' },
		list: { base: 'gap-2' }
	}}
/>
\`\`\`

## Styling hooks

Attributes are presence attributes (set while the state holds, omitted otherwise) unless they carry a value.

**Data attributes**
- \`data-kanban\`: On the root: the board's id.
- \`data-kanban-bleed\` marks the frame of a board with inner scroll padding.
- \`data-kanban-scroll\` identifies the \`previous\` and \`next\` buttons. Style them through \`theme.scrollButton\`. The outer positioning element uses \`theme.frame\`.
- \`data-density\`: On the root: the resolved \`density\`.
- \`data-kanban-column\`: On a column shell (with \`lanes\`: the header shell and every lane cell): the column id.
- \`data-color\`: On a column shell: the column \`color\` (\`primary\` when unset).
- \`data-kanban-lane\`: With \`lanes\`, on a lane row and on each of its card lists: the lane id.
- \`data-kanban-lane-header\`: With \`lanes\`, on a lane's header row: the lane id.
- \`data-open\`: With \`lanes\`, on a lane header row and its lane row: present while the lane is expanded.
- \`data-closed\`: With \`lanes\`, on a lane header row and its lane row: present while the lane is collapsed.
- \`data-kanban-card\`: With \`keyboard\` or a \`selectionMode\`, on a card row (the focusable option): the card id.
- \`data-selected\`: On a card row: present while the card is in \`selection\`.
- \`data-kanban-preview\`: On the card row standing in for the dragged card at its prospective slot (live preview).
- \`data-dnd-list\`: On a card list (and, without lanes, the root): its drag-and-drop list id.
- \`data-dnd-item\`: On a card row or a column row: the card or column id.
- \`data-dnd-over\`: On a card list: \`true\` while a drag (pointer or keyboard) aims at it.
- \`data-dnd-dragging\`: On the row being dragged (pointer or keyboard): \`true\`.
- \`data-dnd-handle\`: On a column header with \`sortableColumns\`, and on the card grip with \`cardHandle\`.

**CSS variables**
- \`--kanban-column-min\`: Minimum column width on any board (default \`17rem\`).
- \`--kanban-column-max\`: Maximum column width on any board (default \`1fr\`).
- \`--kanban-bleed-start\` and \`--kanban-bleed-end\` are the measured gutters.
- \`--kanban-description-lines\` is the line limit applied to built-in cards.

The maps are exported as \`kanbanDataAttributes\` and \`kanbanCssVariables\`.

## AI agents

Under \`<Theme webmcp>\`, AI agents get \`read_board\` (ids, titles and descriptions; with lanes, the lanes and each card's \`laneId\`) and \`move_card\` (\`cardId\`, \`columnId\`, with lanes \`laneId\`, and \`index\` — among the target lane's cards in that column with lanes), held to \`disabled\`, \`canDrag\`, \`accepts\` and \`limit\`, and which the browser may confirm. An agent moves one card at a time; the selection does not travel with it. \`tool={false}\` keeps them from agents. See \`entasis/webmcp\`.
`;
