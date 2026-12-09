import type { Placement } from '@floating-ui/dom';

export type Presence = '' | undefined;
export const presence = (on: unknown): Presence => (on ? '' : undefined);

export type OpenTransitionStatus = 'closed' | 'entering' | 'open' | 'exiting';
export type OpenStateAttributes = { 'data-open': Presence; 'data-closed': Presence };
export const openStateAttributes = (open: boolean): OpenStateAttributes => ({
	'data-open': presence(open),
	'data-closed': presence(!open)
});

export type TransitionStatusAttributes = { 'data-entering': Presence; 'data-exiting': Presence };
export const transitionStatusAttributes = (
	status: OpenTransitionStatus | undefined
): TransitionStatusAttributes => ({
	'data-entering': presence(status === 'entering'),
	'data-exiting': presence(status === 'exiting')
});

export type PopupSide = 'top' | 'right' | 'bottom' | 'left' | 'inline-start' | 'inline-end';
export type PopupPlacementSide = PopupSide | 'none';
export type PopupAlign = 'start' | 'center' | 'end';

export const parsePlacement = (placement: Placement): { side: PopupSide; align: PopupAlign } => {
	const [side, align] = placement.split('-') as [PopupSide, 'start' | 'end' | undefined];
	return { side, align: align ?? 'center' };
};

export type PlacementAttributes = {
	'data-side': PopupPlacementSide | undefined;
	'data-align': PopupAlign | undefined;
	'data-anchor-hidden': Presence;
};

export const placementAttributes = (
	placement: Placement | { side: PopupPlacementSide; align?: PopupAlign } | undefined,
	{ anchorHidden = false }: { anchorHidden?: boolean } = {}
): PlacementAttributes => {
	const r =
		placement === undefined
			? undefined
			: typeof placement === 'string'
				? parsePlacement(placement)
				: { side: placement.side, align: placement.align ?? 'center' };
	return {
		'data-side': r?.side,
		'data-align': r?.side === 'none' ? undefined : r?.align,
		'data-anchor-hidden': presence(anchorHidden)
	};
};

export type PopupTriggerAttributes = { 'data-popup-open': Presence };
export const popupTriggerAttributes = (open: boolean): PopupTriggerAttributes => ({
	'data-popup-open': presence(open)
});

export type PopupSideAttributes = { 'data-popup-side': PopupPlacementSide | undefined };
export const popupSideAttributes = (
	side: PopupPlacementSide | null | undefined
): PopupSideAttributes => ({ 'data-popup-side': side ?? undefined });

export type ItemState = { highlighted?: boolean; disabled?: boolean; selected?: boolean };
export type ItemStateAttributes = {
	'data-highlighted': Presence;
	'data-disabled': Presence;
	'data-selected': Presence;
};
export const itemStateAttributes = ({
	highlighted,
	disabled,
	selected
}: ItemState): ItemStateAttributes => ({
	'data-highlighted': presence(highlighted),
	'data-disabled': presence(disabled),
	'data-selected': presence(selected)
});

export const applyStateAttributes = (
	element: Element,
	attributes: Readonly<Record<string, string | null | undefined>>
): void => {
	for (const [name, value] of Object.entries(attributes)) {
		if (value == null) element.removeAttribute(name);
		else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
	}
};

export const stateDataAttributes = {
	'data-open': 'Present while open.',
	'data-closed': 'Present while closed, including during the exit transition.',
	'data-entering': 'Present while the enter transition plays.',
	'data-exiting': 'Present while the exit transition plays.',
	'data-side':
		'The side of the anchor the popup sits on: top, right, bottom or left; inline-start or inline-end when a logical side was requested; none when the popup is not placed beside its anchor.',
	'data-align': 'The alignment with the anchor: start, center or end.',
	'data-anchor-hidden': 'Present while the anchor is scrolled out of view.',
	'data-popup-open': 'Present on a trigger while its popup is open.',
	'data-popup-side': 'On a trigger, the side its placed popup sits on (the values of data-side).',
	'data-highlighted': 'Present on the item the keyboard or pointer highlights.',
	'data-disabled': 'Present while disabled.',
	'data-selected': 'Present while selected or checked.'
} as const;

export type StateDataAttribute = keyof typeof stateDataAttributes;
