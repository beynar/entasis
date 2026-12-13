export const dndGridDescription = `
# DndGrid Component

A draggable, resizable grid layout for dashboards and boards of widgets. Items sit on columns and
rows (\`{ id, x, y, w, h }\` in cells), move and resize with the pointer, the keyboard or an agent,
and the rest of the layout makes room and packs after each change. It renders positioned markup on
the server (no measuring before the first paint), follows the writing direction, and needs no CSS
of its own. The packing and push rules adapt react-grid-layout's, as dnd-grid and snapgrid do.

## Basic Usage

\`\`\`svelte
<script>
	import { DndGrid } from 'entasis/dnd-grid';

	let layout = $state([
		{ id: 'sales', label: 'Sales', x: 0, y: 0, w: 6, h: 3 },
		{ id: 'visitors', label: 'Visitors', x: 6, y: 0, w: 6, h: 3 },
		{ id: 'orders', label: 'Orders', x: 0, y: 3, w: 12, h: 2 }
	]);
</script>

<DndGrid bind:value={layout}>
	{#snippet item({ item })}
		<div class="p-md">{item.label}</div>
	{/snippet}
</DndGrid>
\`\`\`

## Props

### Layout
- **value**: DndGridItem[] (bindable) - The layout. Reassigned once per finished gesture (never mid-drag), with your own fields kept.
  - DndGridItem: { id, x, y, w, h, label?, minW?, maxW?, minH?, maxH?, static?, draggable?, resizable?, keepAspect?, hidden?, resizeHandles?, constraints?, at? } — \`x\` columns from the inline start, \`y\` rows from the top, \`w\`/\`h\` in cells. \`label\` names the item for screen readers (falls back to \`id\`). \`static\` items never move or resize and the others flow around them (at derived narrow breakpoints they still flow without blocking). \`keepAspect\` scales \`h\` when width changes at derived breakpoints. \`at[cols]\` holds owned per-breakpoint overrides ({ x, y, w, h, minW?, maxW?, minH?, maxH?, hidden? }).
- **defaultValue**: DndGridItem[] - Initial layout when \`value\` is not bound.
- **onValueChange**: (value) => void - After a person, an agent or \`api\` changed the layout; parent updates stay silent. Inside it, \`isAgentAction()\` tells an agent's change.
- **onItemChange**: ({ reason, item, value, columns }) => void - Right after \`onValueChange\`: which item changed and why. \`reason\` is one of \`move\`, \`resize\`, \`drop\`, \`add\`, \`remove\`, \`update\`, \`transfer-out\`, \`transfer-in\`; \`item\` is the item as it is now (as it was, for \`remove\` and \`transfer-out\`); \`columns\` the column count the change was made at.
- **columns**: number | Record<number, number> (default: 12) - The column count, or a map from a minimum grid width in px to a count: \`{ 0: 1, 640: 6, 1024: 12 }\`. Responsive grids emit scoped CSS \`@container\` rules (with the Theme's CSP \`nonce\`) and per-breakpoint CSS variables so SSR paints the right breakpoint on frame 0 with zero flash or CLS. Narrower counts read each item's \`at[count]\` entry or cascade-derive from the nearest wider owned breakpoint via row-flow (keeping band order and apportioning row widths cleanly); newly added items reconcile near their reading-order neighbor.
- **rowHeight**: number | Record<number, number> (default: 64) - Height of one row in px, or a breakpoint map matching \`columns\`.
- **gap**: number | Record<number, number> - Space between cells in px, or a breakpoint map. Defaults from \`density\`: 8, 12, 16.
- **derive**: (layout, fromColumns, toColumns) => DndGridItem[] - Custom derivation function for responsive breakpoints (replaces the default row-flow derivation).
- **density**: 'compact' | 'normal' | 'comfortable' (defaults to Theme.defaultDensity) - The gap (unless \`gap\` is set) and the default item's padding.
- **maxRows**: number - The most rows the grid holds; moves and resizes that would grow past it are refused.

### Behaviour
- **compact**: 'vertical' | 'horizontal' | 'none' (default: 'vertical') - How items pack after a change: float up, slide toward the inline start, or stay where they are put.
- **collision**: 'push' | 'block' | 'overlap' (default: 'push') - When an item lands on another: push it away, refuse the move (the item stays at its last free place; the keyboard jumps over occupied cells), or let them overlap (no packing).
- **constraints**: DndGridConstraint[] - Rules every moved or resized item obeys, before collisions: \`dndGridSnap(stepX, stepY?)\` (place on every nth column/row), \`dndGridRegion({ x, y, w, h })\` (stay inside a region), \`dndGridAspectRatio(ratio)\` (keep width / height in pixels), or your own \`{ name?, position?(item, { x, y }, context), size?(item, { w, h }, handle, context) }\`. \`context\`: { columns, maxRows, columnWidth, rowHeight, gap, layout }. Items take their own \`constraints\` too. \`minW\`/\`maxW\`/\`minH\`/\`maxH\` and the grid's edges always apply.
- **resizeHandles**: DndGridHandle[] (default: ['bottom-end']) - Handles of every item, logical: \`top\`, \`bottom\`, \`start\`, \`end\`, \`top-start\`, \`top-end\`, \`bottom-start\`, \`bottom-end\` (\`dndGridHandles\` lists them all). An item's \`resizeHandles\` replaces them.
- **draggable**: boolean (default: true) / **resizable**: boolean (default: true) - For every item; an item's own flag wins.
- **readOnly**: boolean (default: false) - Nothing moves, resizes or drops in; items stay focusable and the keyboard says they cannot move.
- **handle**: boolean | 'touch' (default: false) - Items drag only from an element marked \`data-dnd-grid-handle\`: render the payload's \`handle\` grip, or mark your own. Pass \`'touch'\` to require the grip only on touch pointers (keeping vertical page scrolling smooth) while allowing free drag with a mouse. Without it the whole item drags, except from buttons, links, fields and anything marked \`data-dnd-grid-cancel\`.
- **variant**: 'surface' | 'plain' (default: 'surface') - Item chrome: a raised surface, or nothing for items that bring their own Card.
- **color**: Colors - Semantic color role (\`primary\`, \`success\`, \`warning\`, \`error\`, \`info\`, \`neutral\`, …) for the drop indicator placeholder and keyboard-grabbed ring. Defaults to the Theme's \`defaultColor\`.
- **guides**: 'interacting' | 'always' | 'none' (default: 'interacting') - When to show the background grid guides.
- **guideVariant**: 'cells' | 'lines' | 'dots' (default: 'cells') - How guides render: soft rounded cells, continuous 1 px hairlines centered in every gap, or intersection dots (\`lines\` and \`dots\` render as a single pure-CSS layer synced to \`@container\` variables with zero FOUC; tint via \`theme={{ guides: 'text-...' }}\`).
- **animated**: boolean (default: true) - Items glide to their new place; off under prefers-reduced-motion.
- **autoScroll**: boolean (default: true) - While dragging near the edge of the scrolling ancestor (or the page), it scrolls.
- **label**: string - Accessible name of the grid (default "Grid layout" in the active locale).

### Responsive layouts
- **Base vs derived**: the widest column count in \`columns\` is the **base** (stored on each item's \`x\`, \`y\`, \`w\`, \`h\`). Narrower counts are **derived** automatically unless items carry \`at[cols]\`.
- **Widest → narrower (row-flow & cascade)**: derivation groups items into horizontal bands by \`y\` overlap, apportions widths cleanly without breaking rows (e.g. \`5 + 7\` at \`12 → 6\` becomes \`2 + 4\`), stacks bands in \`(x, y)\` order in 1 column (putting right sidebars after main content), lets \`static\` items flow while staying non-draggable, and optionally adjusts \`h\` when \`keepAspect: true\`. Each narrow count cascades from the **nearest wider owned breakpoint** (not always the base).
- **Narrower → wider (isolated)**: editing at a narrow count writes \`at[cols]\` for every item. It **never** modifies wider breakpoints, while narrower un-owned counts cascade from that new \`at[cols]\`.
- **Later base edits, adds & deletes**: moving/resizing at the base does not overwrite an owned \`at[cols]\`. Adding an item at the base reconciles it into owned narrow breakpoints near its reading-order neighbor; adding at a narrow count also finds free space at the base; removing an item deletes it from every breakpoint. Call \`api.reset(cols?)\` to drop \`at[cols]\` and return to automatic derivation.
- **Zero-flash SSR**: responsive grids emit per-breakpoint CSS variables and one scoped \`<style nonce>\` with \`@container\` rules, so the first painted frame matches the container width before JS loads, with no transition flash on resize.

### Pointer and touch
A press on an item drags it once the pointer has moved 4 px (a touch after a 350 ms hold with gentle haptic feedback, so the page still scrolls under a swipe; pass \`handle="touch"\` to require the grip on touch). The item follows the pointer, a placeholder shows where it would land and the others make room live. In 1-column mode (\`data-list-mode\`), dragging locks to vertical list reordering and hides horizontal resize handles. On coarse pointers, resize handles expand their hit area to ~44 px and keep their marks visible. Escape cancels a pointer gesture. Native drags of content inside a draggable item (images, links) are suppressed.

### Keyboard
The grid is one tab stop (the last focused item). Arrow keys move focus to the nearest item in that direction (mirrored right to left), Home/End to the first/last in reading order. Space or Enter picks the focused item up; then the arrow keys move it a cell at a time (stepping on while packing would hold it in place, and over occupied cells under \`block\`), Shift + arrow keys resize it from its bottom and end edges, Space or Enter drops, and Escape (or Tab, or leaving the item) puts it back. Every step is announced (place and size) in the active locale. Keyboard moves run through the same constraints, callbacks and \`onValueChange\` as pointer moves.

### Drops from outside
- **acceptDrop**: (event: DragEvent) => boolean | { w, h } - Native drag and drop (files, a palette of draggable elements): \`false\` refuses, \`true\` takes it as 2 × 2, or give its size. A placeholder shows where it lands and the items make room. Without it nothing from outside drops in.
- **onDrop**: ({ x, y, w, h, event, layout }) => DndGridNewItem | void - The drop. Return the new item (a new \`id\` and your fields) to add it with reason \`drop\`, or return nothing and add it yourself from \`x\`, \`y\`, \`w\`, \`h\`. Its place and size default to the drop's; a \`w\` and \`h\` of its own (read from the dropped data, which \`acceptDrop\` cannot see) win.

### Grids that trade items
- **group**: string - Grids with the same group trade items: drag an item out of one and drop it in another. The target shows where it would land (its width capped to the target's columns); the source reports \`onItemChange\` with \`transfer-out\`, the target with \`transfer-in\`. Ids must be unique across the group.
- **accepts**: ({ item }) => boolean - Whether this grid takes an item from another grid of its group.

### Callbacks
- **onDragStart** / **onDrag** / **onDragEnd**: ({ item, target, layout, source, dropped? }) - A drag (pointer or keyboard pick-up) began, aims at a new place, ended. \`item\` is as it was at the start, \`target\` the rectangle it would land on, \`layout\` the layout after a drop there, \`source\` 'pointer' | 'keyboard'. \`onDragEnd\` runs after \`value\` changed; \`dropped\` is false when nothing changed (cancelled, or put back).
- **onResizeStart** / **onResize** / **onResizeEnd**: the same payload plus \`handle\` (\`bottom-end\` from the keyboard).
- **onColumnsChange**: (columns) => void - The column count changed (responsive \`columns\`).

### Content (Slots)
- **item**: Slot<DndGridItemPayload> — a string or a snippet taking { item, index, columns, dragging, resizing, grabbed, draggable, handle, remove } - The item's content (default: its \`label\` or \`id\`). Each item's content wrapper is a CSS size container (\`@container\`), so widget internals can adapt purely with container queries. \`columns\` is the active column count; \`index\` is its position in reading order; \`dragging\`/\`resizing\` are pointer gestures, \`grabbed\` a keyboard pick-up; \`handle\` is the ready-made grip snippet (\`{@render handle()}\`); \`remove()\` takes the item out (reason \`remove\`). Keep interactive controls inside it: they never start a drag.
- **placeholder**: Snippet<[{ item, rect }]> - Content of the drop placeholder (\`item\` is null for a drop from outside).
- **resizeHandle**: Snippet<[{ handle, item }]> - The look of each resize handle (the hit area stays the grid's).
- **empty**: Slot - Shown when the layout is empty.

### API (\`bind:api\`)
DndGridApi: { layout, columns, add(item), remove(id), update(id, patch), findSpace({ w, h }), optimize(options?), reset(columns?), isOwned(columns?), focus(id) }. \`add\` places an item without \`x\`/\`y\` in the first free place (or pushes what is at the given place) and returns it as placed, or null when it does not fit. \`update\` changes fields, place or size (a new place or size pushes what it lands on). \`optimize\` repacks items to eliminate holes and minimizes edit cost or balances sizes, firing \`onValueChange\` when changed. \`reset(cols?)\` clears user-owned \`at[cols]\` overrides for one breakpoint or all, and \`isOwned(cols?)\` reports whether a breakpoint has user overrides. Changes from \`add\`, \`remove\` and \`update\` report through \`onItemChange\`.

### Other Props
- **tool**: WebMCPToolProp - Under \`<Theme webmcp>\`, agents get \`read_grid_layout\` (ids, labels, places, sizes, what each item allows) and \`place_grid_item\` (\`{ id, x?, y?, w?, h? }\`), held to the rules a person's gesture is held to; a read-only grid offers no \`place_grid_item\`. \`tool\` names or describes it, \`false\` keeps the grid from agents.
- **ref**: HTMLElement (bindable) - The root element.
- **class**, **theme** - Root classes; theme parts \`root\`, \`canvas\`, \`item\`, \`content\`, \`label\`, \`placeholder\`, \`guides\`, \`guide\`, \`handle\`, \`handleMark\`, \`dragHandle\`, \`empty\`.

## Helpers
- \`dndGridFindSpace(layout, { w, h }, columns, maxRows?)\` - The first free place for an item.
- \`dndGridCompact(layout, 'vertical' | 'horizontal' | 'none', columns)\` - Packs a layout (to tidy a saved one).
- \`dndGridOptimize(layout, columns, options?)\` - Automagically optimizes placement and sizes (\`options\`: \`{ strategy?: 'score' | 'minimal' | 'balanced' | 'pack' | 'compact', weights?: { move?, resize?, resizedItem?, empty?, height? }, resize?: boolean | 'width' | 'height', preserveOrder?: boolean, maxRows?, draggable?, resizable?, constraints? }\`). \`score\` (default) runs a multi-seed local-search solver minimizing the exact edit score (1 pt per col/row moved + 1 pt per col/row resized by default) while eliminating holes; \`minimal\` prefers moving over resizing, then fewest resized items and lowest relative impact; \`balanced\` proportionally expands rows into a symmetric Bento grid; \`pack\` repacks positions without resizing; \`compact\` trims oversized items within bounds when doing so eliminates rows. Always respects \`static\`, \`draggable\`, \`resizable\`, bounds and constraints.
- \`dndGridScore(before, after, columns, options?)\` - Computes the exact optimization score breakdown (\`{ total, edit, moves, resizes, movedItems, resizedItems, emptyCells, height }\`).

## Styling hooks

Data attributes (\`dndGridDataAttributes\`):
- \`data-dnd-grid\` (root), \`data-dnd-grid-canvas\` (inner responsive canvas), \`data-density\`, \`data-color\`, \`data-columns\` (current count), \`data-list-mode\` (1-column vertical list mode), \`data-interacting\` (a gesture or drop is in progress)
- \`data-dnd-grid-item\` (item id), \`data-static\`, \`data-dragging\`, \`data-resizing\`, \`data-grabbed\`
- \`data-dnd-grid-placeholder\`, \`data-dnd-grid-resize-handle\` (its edge), \`data-dnd-grid-handle\` (drag grip), \`data-dnd-grid-cancel\` (yours: never starts a drag)

CSS variables (\`dndGridCssVariables\`), set on the root: \`--dnd-grid-columns\`, \`--dnd-grid-gap\`, \`--dnd-grid-row-height\`.

## Examples

### Widgets with a header grip and a close button
\`\`\`svelte
<DndGrid bind:value={layout} handle variant="plain" resizeHandles={['bottom-end', 'end', 'bottom']}>
	{#snippet item({ item, handle, remove })}
		<Card class="h-full">
			<div class="flex items-center gap-sm">
				{@render handle()}
				<span class="flex-1">{item.label}</span>
				<Button size="small" variant="ghost" onclick={remove}>Close</Button>
			</div>
		</Card>
	{/snippet}
</DndGrid>
\`\`\`

### Responsive columns
\`\`\`svelte
<DndGrid
	bind:value={layout}
	bind:api
	columns={{ 0: 1, 560: 6, 960: 12 }}
	rowHeight={{ 0: 52, 560: 44 }}
	handle="touch"
	onColumnsChange={(count) => (currentCols = count)}
/>
<!-- Clear custom overrides for the active breakpoint and return to row-flow derivation -->
<Button onclick={() => api.reset(currentCols)}>Reset {currentCols}-col layout</Button>
\`\`\`

### A palette of widgets dropped in
\`\`\`svelte
<div draggable="true" ondragstart={(e) => e.dataTransfer?.setData('text/widget', 'chart')}>Chart</div>

<DndGrid
	bind:value={layout}
	acceptDrop={(e) => e.dataTransfer?.types.includes('text/widget') ? { w: 4, h: 3 } : false}
	onDrop={({ event }) => ({ id: crypto.randomUUID(), label: event.dataTransfer?.getData('text/widget') })}
/>
\`\`\`

### Two grids trading items
\`\`\`svelte
<DndGrid bind:value={left} group="board" />
<DndGrid bind:value={right} group="board" columns={4} accepts={({ item }) => item.w <= 4} />
\`\`\`
`;
