import { dialogCssVariables, dialogDataAttributes } from '../Dialog/dialog.attributes.js';
import { popoverCssVariables, popoverDataAttributes } from '../Popover/popover.attributes.js';
export const commentPinDataAttributes = {
	...dialogDataAttributes,
	...popoverDataAttributes,
	'data-cluster-size': 'On a grouped marker, the number of threads it opens.',
	'data-pin-id': 'Thread id on each marker.',
	'data-resolved': 'Present on a resolved marker.',
	'data-unread': 'Present on a marker with unread comments.',
	'data-disabled': 'Present on a disabled marker.',
	'data-dragging': 'Present on a marker while it is being dragged.',
	'data-selected': 'Present on the marker of the active thread.'
} as const;
export type CommentPinDataAttribute = keyof typeof commentPinDataAttributes;
export const commentPinCssVariables = { ...dialogCssVariables, ...popoverCssVariables } as const;
export type CommentPinCssVariable = keyof typeof commentPinCssVariables;
