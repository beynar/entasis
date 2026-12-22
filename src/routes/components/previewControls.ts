import { colors, densities, sizes } from '$lib/utils/tokens.js';

/** Shared by interactive examples that expose the complete Entasis chrome. */
export const appearanceControls = [
	{ name: 'size', type: 'segmented', label: 'Size', value: 'normal', options: sizes },
	{ name: 'density', type: 'segmented', label: 'Density', value: 'normal', options: densities },
	{ name: 'color', type: 'segmented', label: 'Color', value: 'primary', options: colors }
] as const;
export const editControls = [
	{ name: 'readOnly', type: 'switch', label: 'Read only', value: false },
	{ name: 'disabled', type: 'switch', label: 'Disabled', value: false }
] as const;
