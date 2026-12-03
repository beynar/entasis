/**
 * The styling hooks a Kanban exposes. Attributes are presence attributes (`''` while the state
 * holds, omitted otherwise) unless the description says they carry a value.
 */
export const kanbanDataAttributes = {
	'data-kanban': 'On the root: the board’s id.',
	'data-density': 'On the root: the resolved `density`.',
	'data-kanban-column':
		'On a column shell (with `lanes`: the header shell and every lane cell): the column id.',
	'data-color': 'On a column shell: the column `color` (`primary` when unset).',
	'data-kanban-lane': 'With `lanes`, on a lane row and on each of its card lists: the lane id.',
	'data-kanban-lane-header': 'With `lanes`, on a lane’s header row: the lane id.',
	'data-open':
		'With `lanes`, on a lane header row and its lane row: present while the lane is expanded.',
	'data-closed':
		'With `lanes`, on a lane header row and its lane row: present while the lane is collapsed.',
	'data-kanban-card':
		'With `keyboard` or a `selectionMode`, on a card row (the focusable option): the card id.',
	'data-selected': 'On a card row: present while the card is in `selection`.',
	'data-kanban-preview':
		'On the card row standing in for the dragged card at its prospective slot (live preview).',
	'data-dnd-list': 'On a card list (and, without lanes, the root): its drag-and-drop list id.',
	'data-dnd-item': 'On a card row or a column row: the card or column id.',
	'data-dnd-over': 'On a card list: `true` while a drag (pointer or keyboard) aims at it.',
	'data-dnd-dragging': 'On the row being dragged (pointer or keyboard): `true`.',
	'data-dnd-handle':
		'On a column header with `sortableColumns`, and on the card grip with `cardHandle`.'
} as const;

/** The name of a Kanban data attribute. */
export type KanbanDataAttribute = keyof typeof kanbanDataAttributes;

export const kanbanCssVariables = {
	'--kanban-column-min':
		'With `lanes`, on the board or an ancestor: the narrowest a column track gets (default `15rem`).',
	'--kanban-column-max':
		'With `lanes`, on the board or an ancestor: the widest a column track gets (default `20rem`).'
} as const;

/** The name of a Kanban CSS variable. */
export type KanbanCssVariable = keyof typeof kanbanCssVariables;
