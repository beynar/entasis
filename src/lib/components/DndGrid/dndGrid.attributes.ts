/** DndGrid styling hooks (presence attributes unless a value is noted). */
export const dndGridDataAttributes = {
	'data-dnd-grid': 'On the root.',
	'data-dnd-grid-canvas': 'Inner positioned canvas (holds responsive container-query geometry).',
	'data-density': 'Root: resolved `density`.',
	'data-color': 'Root: resolved semantic color role (drives drop placeholder and grabbed ring).',
	'data-columns': 'Root: active column count.',
	'data-list-mode': 'Root: active when `columns === 1` (vertical list reorder mode).',
	'data-interacting': 'Root: active drag, resize, keyboard grab, or drop.',
	'data-dnd-grid-item': 'Item: its id.',
	'data-static': 'Item: fixed (`static`).',
	'data-dragging': 'Item: pointer dragging.',
	'data-resizing': 'Item: pointer resizing.',
	'data-grabbed': 'Item: keyboard grabbed.',
	'data-dnd-grid-placeholder': 'Drop/resize placeholder.',
	'data-dnd-grid-resize-handle': 'Resize handle: edge or corner name.',
	'data-dnd-grid-handle': 'Drag grip element.',
	'data-dnd-grid-cancel': 'Descendant excluded from starting a drag.'
} as const;

export type DndGridDataAttribute = keyof typeof dndGridDataAttributes;

export const dndGridCssVariables = {
	'--dnd-grid-columns': 'Root: active column count.',
	'--dnd-grid-gap': 'Root: cell gap.',
	'--dnd-grid-row-height': 'Root: row height.'
} as const;

export type DndGridCssVariable = keyof typeof dndGridCssVariables;
