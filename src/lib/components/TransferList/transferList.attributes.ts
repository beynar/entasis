export const transferListDataAttributes = {
	'data-side': 'Source or target list.',
	'data-selected': 'Checked row, including a selection retained through a filter.',
	'data-disabled': 'Disabled row or control.',
	'data-readonly': 'Read-only control.',
	'data-highlighted': 'Drop destination under the pointer.',
	'data-dragging': 'Rows taking part in a drag.'
} as const;
export type TransferListDataAttribute = keyof typeof transferListDataAttributes;
export const transferListCssVariables = {
	'--transfer-list-height': 'Height of each scrollable list.'
} as const;
export type TransferListCssVariable = keyof typeof transferListCssVariables;
