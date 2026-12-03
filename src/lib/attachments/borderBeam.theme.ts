import { cva, setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';

// The beam is a layer laid over its host's border box, clipped to its rounded corners. Its insets
// and corner radii are written inline, from the host's own border and radius, and so are the
// layers' gradients and masks, which depend on the light's colours and the surface.
const defaultBorderBeam = cva({
	base: 'pointer-events-none absolute overflow-hidden forced-colors:hidden'
});

// A soft glow along the inside of the border, under the light.
const defaultBorderBeamInner = cva({
	base: 'absolute inset-0 rounded-[inherit]'
});

// The light on the border: a ring as wide as the stroke.
const defaultBorderBeamStroke = cva({
	base: 'absolute inset-0 rounded-[inherit]'
});

// A blurred white streak at the head of the light.
const defaultBorderBeamBloom = cva({
	base: 'absolute inset-0 rounded-[inherit]'
});

export const borderBeamTheme = {
	beam: defaultBorderBeam,
	inner: defaultBorderBeamInner,
	stroke: defaultBorderBeamStroke,
	bloom: defaultBorderBeamBloom
};

export type BorderBeamTheme = typeof borderBeamTheme;
export const setBorderBeamTheme = setComponentTheme<BorderBeamTheme>('borderBeam');
export const useBorderBeamTheme = useComponentTheme<BorderBeamTheme>('borderBeam', borderBeamTheme);
