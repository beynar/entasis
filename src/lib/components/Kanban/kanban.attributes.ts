export const kanbanDataAttributes = {
	'data-kanban': 'Root: board id.',
	'data-density': 'Root: density.',
	'data-kanban-column': 'Column shell (lanes: header and cells): column id.',
	'data-color': 'Column shell: color (`primary` default).',
	'data-kanban-lane': 'Lane row and its card lists: lane id.',
	'data-kanban-lane-header': 'Lane header row: lane id.',
	'data-open': 'Lane header and row while expanded.',
	'data-closed': 'Lane header and row while collapsed.',
	'data-kanban-card': 'Focusable card row: card id.',
	'data-selected': 'Selected card row.',
	'data-kanban-preview': 'Live-preview placeholder card row.',
	'data-dnd-list': 'Card list (and root without lanes): dnd list id.',
	'data-dnd-item': 'Card or column row: item id.',
	'data-dnd-over': 'Card list: `true` while a drag aims at it.',
	'data-dnd-dragging': 'Dragged row: `true`.',
	'data-dnd-handle': 'Sortable column header and cardHandle grip.'
} as const;

export type KanbanDataAttribute = keyof typeof kanbanDataAttributes;

export const kanbanCssVariables = {
	'--kanban-column-min': 'Min lane column track width (`15rem`).',
	'--kanban-column-max': 'Max lane column track width (`20rem`).'
} as const;

export type KanbanCssVariable = keyof typeof kanbanCssVariables;
