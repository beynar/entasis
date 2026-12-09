import { cva, setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';

const layer = cva({ base: 'absolute inset-0 rounded-[inherit]' });

export const borderBeamTheme = {
	beam: cva({ base: 'pointer-events-none absolute overflow-hidden forced-colors:hidden' }),
	inner: layer,
	stroke: layer,
	bloom: layer
};

export type BorderBeamTheme = typeof borderBeamTheme;
export const setBorderBeamTheme = setComponentTheme<BorderBeamTheme>('borderBeam');
export const useBorderBeamTheme = useComponentTheme<BorderBeamTheme>('borderBeam', borderBeamTheme);
