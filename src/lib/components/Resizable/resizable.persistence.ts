import { readStoredState, writeStoredState } from '$lib/utils/storedState.js';

export type ResizableStoredLayout = {
	panelIds: string[];
	sizes: number[];
	collapsedPanels: string[];
};

const isStringArray = (value: unknown): value is string[] =>
	Array.isArray(value) && value.every((item) => typeof item === 'string');

const isFiniteNumberArray = (value: unknown): value is number[] =>
	Array.isArray(value) && value.every(Number.isFinite);

export const readResizableStoredLayout = (storageKey: string): ResizableStoredLayout | null => {
	const { panelIds, sizes, collapsedPanels } = readStoredState(storageKey) ?? {};
	return isStringArray(panelIds) && isFiniteNumberArray(sizes) && isStringArray(collapsedPanels)
		? { panelIds, sizes, collapsedPanels }
		: null;
};

export const writeResizableStoredLayout = (
	storageKey: string,
	layout: ResizableStoredLayout
): boolean => writeStoredState(storageKey, layout);
