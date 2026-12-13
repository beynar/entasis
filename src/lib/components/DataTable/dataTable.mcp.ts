export const dataTableDescription = `
# DataTable

DataTable is the typed, interactive, virtualized table for application data. Its public API is
Entasis-native; TanStack Table Core remains private, but it must be installed as an optional peer
dependency. Use Table for static tabular content.

## Requires

DataTable builds its row model with TanStack Table Core, which ships with entasis.

## Basic usage

\`\`\`svelte
<script lang="ts">
  import {
    createDataTableColumnHelper,
    DataTable
  } from 'entasis/data-table';

  type Person = { id: string; name: string; role: string; active: boolean };
  const column = createDataTableColumnHelper<Person>();
  const columns = [
    column.accessor('name', {
      id: 'name',
      header: 'Name',
      sortable: true,
      filter: { type: 'text' }
    }),
    column.accessor('role', { id: 'role', header: 'Role' }),
    column.accessor('active', {
      id: 'active',
      header: 'Active',
      filter: { type: 'boolean' }
    })
  ];
</script>

<DataTable
  {items}
  {columns}
  getRowId={(person) => person.id}
  height={420}
  search
  pagination={{ pageSize: 25, pageSizes: [25, 50, 100] }}
/>
\`\`\`

\`items\`, \`columns\`, and \`getRowId\` are required. Without \`height\`, DataTable fills a
parent with a definite height so the virtual viewport remains bounded. Pass \`virtualize={false}\`
instead to drop the table into normal document flow at its natural height:

\`\`\`svelte
<DataTable {items} {columns} {getRowId} virtualize={false} />
\`\`\`

## Core props

- **items**: \`readonly TData[]\`, bindable: with \`sortableRows\` a move writes the new order back.
- **columns**: \`readonly DataTableColumn<TData>[]\`.
- **getRowId**: stable row identity used by selection, expansion, virtualization, and focus.
- **height**: optional \`string | number\`; otherwise fills a definite-height parent. Only read
  while virtualizing.
- **virtualize**: default true. False renders every row in normal flow, so the table needs no
  height and no definite-height parent.
- **density**: \`compact | normal | comfortable\`, defaults to Theme.defaultDensity.
- **interactionMode**: \`table | grid\`, default \`table\`.
- **processingMode**: \`client | manual\`, default \`client\`.
- **selectionMode**: \`none | single | multiple\`, default \`none\`.
- **pagination**: \`false | DataTablePaginationConfig\`. False disables pagination processing.
  \`showControls: false\` keeps processing active while hiding the built-in footer. The size select
  always offers the current \`pageSize\`, even when \`pageSizes\` leaves it out.
- **search**: false, true, or placeholder/debounce configuration.
- **showColumnVisibilityControl**: default false.
- **stickyHeader**, **overscan**, **estimatedRowHeight**, and **animateRows** control rendering.
- **sortableRows**, **canDragRow** and **onRowMove** reorder rows (see Row reordering).
- **disabled** blocks sorting controls, selection paths, editing, column manipulation, and row
  reordering.
- **loading** and **error** drive the table's loading skeleton and error state. DataTable draws no
  request indicator: show your own (a \`NetworkIndicator\`, a toast…) from \`loading\` and the
  \`onCellCommit\` promise.
- **api**: bindable narrow external-control instance handle (\`DataTableApi<TData>\`).
- **cell** and **header**: table-level renderer snippets with \`renderDefault\` delegates.
- **class**, **theme**, **ref**, and Svelte attachments follow Entasis conventions.

## Column definitions

\`DataTableColumn<TData, TValue>\` supports \`id\`, \`accessor\`, required \`header\`, optional
\`cell\` and \`aggregatedCell\`, sorting, filtering, grouping, aggregation, editing, visibility,
resizing, reordering, pinning, alignment, \`width\` / \`minWidth\` / \`maxWidth\`, and column
classes.

Use \`createDataTableColumnHelper<TData>()\` to infer accessor values inside cell and editor
configuration. Raw DataTableColumn definitions remain available as an escape hatch.

## Rendering

Column-level renderers are part of the default rendering chain. A table-level \`cell\` renderer
wraps every public ordinary, grouped, aggregated, and placeholder cell. It does not wrap selection
cells, action cells, detail rows, or active editors. A table-level \`header\` renderer wraps only
configured public header content; sorting, menus, dragging, resizing, focus, and ARIA remain owned
by DataTable.

In a group row, the grouped cell's label (expander, value, count) is never cut at its column's
width: it runs on over the empty cells after it, while a cell whose column declares an
\`aggregation\` or an \`aggregatedCell\` paints over it on the row's surface (not when the grouped column is pinned). A cell payload's \`groupSize\` is the
number of rows directly in its group (its items, or its subgroups when grouping is nested), 0
outside a group row.

\`DataTableCellRenderPayload<TData>\` contains the normal cell payload plus \`column\`,
\`placeholder\`, and \`renderDefault\`. \`DataTableHeaderRenderPayload<TData>\` contains the normal
header payload plus \`renderDefault\`.

\`\`\`svelte
{#snippet cell({ columnId, value, renderDefault })}
  {#if columnId === 'status'}
    <Chip>{value}</Chip>
  {:else}
    {@render renderDefault()}
  {/if}
{/snippet}
\`\`\`

Precedence is structural rendering or an active editor, then the table-level renderer, then
\`renderDefault\`, which resolves the column renderer before the built-in fallback.

## Filters

Built-in filters are text, number range, select, multi-select, date range, and boolean.
A custom filter is \`{ type: 'custom', render, predicate }\`. Its renderer receives the column,
current value, active state, \`setValue(value)\`, and \`clear()\`; \`predicate(row, value,
columnValue)\` owns client matching. Filtering, searching, sorting, and grouping reset page one.

## Column menu

The header's options button opens a PopupMenu of plain menu rows: Sort ascending and Sort
descending (radio rows; pressing the checked one clears the sort), a Filter submenu, a Pin column
submenu (Left, Right, Not pinned), Group by this column (a checkbox row), Reset width, and Hide
column, in separated groups; a row the column cannot use is left out, and Clear filter shows while
the column's filter applies. Select and boolean filters are radio rows of the Filter submenu,
starting on All values; multi-select filters are checkbox rows (with a search field past eight
options). Text, number, date, and custom filters are fields above the rows, drawn like a menu's
search field, in the \`filterPanel\` theme part. The toolbar's Columns menu is checkbox rows.

## State and external composition

Use \`createDataTableState(columns, initialState?, pageSize?)\` for controlled state. The bindable
state contains sorting, globalFilter, columnFilters, one-based pagination, rowSelection,
columnVisibility, columnOrder, columnPinning, columnSizing, grouping, and expanded.

DataTable updates replace slices immutably and call \`onStateChange(nextState)\`. Parent-originated
mutations through \`bind:state\` are observed without calling that callback again.

\`bind:api\` exposes a stable \`DataTableApi<TData>\` with reactive state, totals, visible
rows, selected loaded rows, save status, and commands for global/column filters, selection clearing,
page, and page size. Commands use the same guards and reset rules as built-in controls.
\`commitEditing()\` writes the open editor, for a save from outside the table. It resolves \`true\` once
nothing is left to write, also with no editor open and after a write under way, and \`false\` when
\`onCellCommit\` threw, which leaves the editor open on its error.

\`\`\`svelte
<DataTable
  bind:state
  bind:api
  pagination={{ pageSize: 25, showControls: false }}
  {...props}
/>
\`\`\`

## Client and manual processing

Client mode runs filtering, sorting, grouping, aggregation, expansion, and pagination locally.

Manual mode delegates filtering, sorting, and pagination together. It requires \`rowCount\`, and
\`items\` must contain the already processed current page. Grouping and aggregation are client-only
in this release: grouping commands are hidden and unsupported manual grouping state is normalized
away. Abort stale requests when state changes. In manual mode, \`dataTable.selectedRows\` includes
only loaded row objects; all selected IDs remain in \`state.rowSelection\`.

## Editing

Built-in editors are text, number, select, date, and switch. A custom editor snippet receives row
metadata, draft, pending/error state, \`setDraft\`, \`commit\`, and \`cancel\`. DataTable never
mutates rows; changed values call \`onCellCommit\` and render optimistically while the
request runs; the edited cell's editor is \`pending\` and the table is \`aria-busy\` until it settles. Unchanged drafts close without a commit. Rejection rolls back,
restores the editor and draft, and exposes the error. Only one asynchronous transaction can be
active or recoverable. Columns with editors do not enter edit mode without \`onCellCommit\` and
issue a development warning.

Enter and outside clicks commit, Escape cancels, and Tab commits without leaving the edited cell.
In a custom editor, \`commit\` and \`cancel\` give focus back to the cell when focus is still in the editor, and Escape first closes a list the editor holds open.
Calendar selection synchronizes its draft before commit. Arrow keys remain owned by editor controls.

## Slots

- **caption**, **toolbarPrefix**, **toolbarSuffix**, **bulkActions**, **rowActions**,
  **expandedContent**, **loadingContent**, **empty**, **noResults**, and **errorContent**.
- Toolbar slots receive state, selected loaded rows, visible rows, clearFilters, and clearSelection.
- Row slots receive row identity, selection/expansion state, depth, and guarded toggle actions.
- The row actions column is 36px, one icon button; set \`rowActionsWidth\` (pixels) for text
  buttons or several actions.

## Row and cell state

\`getRowAttrs(row)\` adds attributes to the \`<tr>\` and \`getCellAttrs({ row, columnId })\` to the \`<td>\`,
for a \`data-*\` the theme reads. What the table writes itself, \`class\` included, stays its own, and
neither is called for a group row. \`getCellAttrs\` also runs for the structural columns, \`__selection\`,
\`__drag\` and \`__actions\`. Those are pinned with a background of their own, so a row tint names them:

\`\`\`svelte
<script lang="ts">
  import { DataTable, type DataTableColumn } from 'entasis/data-table';

  type Row = { id: string; name: string };
  const items: Row[] = [{ id: 'a', name: 'Ada' }];
  const columns: DataTableColumn<Row>[] = [{ id: 'name', accessor: 'name', header: 'Name' }];
  const changes = new Map<string, string>([['a', 'added']]);
</script>

<DataTable
  {items}
  {columns}
  getRowId={(row) => row.id}
  getRowAttrs={(row) => ({ 'data-change': changes.get(row.id) })}
  theme={{
    row: { base: '[&[data-change=added]>td]:bg-success-muted data-[change=added]:bg-success-muted' }
  }}
/>
\`\`\`

## Row activation

\`onRowActivate(payload)\` receives the row payload plus the native \`event\`, for modifier keys.
It fires on a click anywhere in the row except on a control (link, button, input, label, focusable
element), the selection or actions column, a group row, or a click that ends a text selection.
In grid mode Enter activates a cell that has no editor and no control. Rows show a pointer while it
is set. Table-mode rows are not focusable, so keep a link or row action for keyboard users.

## Row reordering

\`sortableRows\` adds a grip column: a row drags by its grip (a line shows where it lands), or,
with the grip focused, moves with ArrowUp / ArrowDown (Home / End to the first and last place on the
page), each keyboard move announced. The table shows the new order first, writes it to a bound
\`items\`, then calls \`onRowMove({ row, from, to, rows, after, before })\` once per move: \`from\` /
\`to\` index \`items\`, \`rows\` is the new order, and \`after\` / \`before\` are the row's new
neighbours in the whole order (null at an end), ready for a "place after / before" save.

\`\`\`svelte
<script lang="ts">
  import { DataTable } from 'entasis/data-table';

  type Task = { id: string; title: string };
  let tasks = $state<Task[]>([
    { id: 't1', title: 'Draft the brief' },
    { id: 't2', title: 'Review pricing' }
  ]);
</script>

<DataTable
  bind:items={tasks}
  columns={[{ id: 'title', accessor: 'title', header: 'Task' }]}
  getRowId={(task) => task.id}
  virtualize={false}
  sortableRows
  canDragRow={(task) => task.id !== 't1'}
  onRowMove={({ row, after }) => console.log(row.id, 'after', after?.id)}
/>
\`\`\`

Rows follow the order of \`items\`, so reordering pauses (grips disabled, the reason in their cell's
title) while a sort, a column filter, a search or a grouping is active, and for hierarchical rows
(\`getSubRows\`). \`canDragRow\` keeps a row in place; others still move past it. Paged tables move
within the page and keep every other page as it was. A move slides rows to their places unless the
reader prefers reduced motion. The dragged row carries \`data-dnd-dragging\`; theme parts
\`rowDragCell\` and \`rowDragHandle\`.

## Accessibility and virtualization

Table mode preserves native table semantics. Grid mode uses one roving cell tab stop with arrows,
Tab/Shift+Tab, Home/End, Ctrl+Home/Ctrl+End, and PageUp/PageDown. Focus is reconciled by row and
column identity after data, pagination, filtering, grouping, and visibility changes. State rows use
complete column spans and keep recovery controls keyboard reachable. Logical row indices derive
from the final grouped/expanded row model.

Rows are virtualized by default; \`virtualize={false}\` renders all of them in normal flow at
their natural height, keeping the same selection, keyboard navigation, and editing paths. Use it for
small datasets that belong in document flow, not for large ones. Semantic table mode keeps all
columns mounted; grid mode additionally virtualizes center columns while pinned columns stay
mounted. Resize handles support pointer and
keyboard resizing. Reorder handles support left/right keyboard movement and pointer movement within
their current pin region. Logical inset positioning preserves RTL pinning.

## AI agents

Under \`<Theme webmcp>\`, AI agents get \`query_table\`, which reads the rows of the page by column and, on screen too, searches, sorts, pages and applies text, select and boolean filters. A field no column shows stays out, and a column with a \`cell\` renderer reads as its drawn text, so a masked value stays masked. While rows can be reordered they also get \`move_row\`, which the browser may confirm. \`tool={false}\` keeps them from agents. See \`entasis/webmcp\`.
`;
