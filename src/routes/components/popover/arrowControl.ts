import type { PopoverArrow } from 'entasis/popover';

export const arrowControl = {
	name: 'arrow',
	type: 'segmented',
	label: 'Arrow',
	value: 'auto',
	options: ['auto', 'none', 'triangle', 'rounded', 'tail']
} as const;

export type ArrowChoice = PopoverArrow | 'auto' | 'none';

export const arrowProp = (choice: ArrowChoice) =>
	choice === 'auto' ? undefined : choice === 'none' ? false : choice;

export const arrowCode = (choice: ArrowChoice, prefix = '\n\t') =>
	choice === 'auto'
		? ''
		: prefix + (choice === 'none' ? 'arrow={false}' : 'arrow="' + choice + '"');
