// The palette generator without the Tailwind plugin around it, so runtime theming does not need
// `tailwindcss` installed.
import { parseColor } from '../components/Form/ColorPicker/parseColor.js';
import { generateColorPalette as generate, type ColorPaletteOptions } from './colors.js';

/**
 * The palette the theme plugin writes for one theme, computed at runtime: every semantic role with
 * its generated variants, the surface ladder, and the state-layer opacities. `cssVariables` maps
 * `--color-*` and `--state-*` custom properties to values, ready to set on an element to theme its
 * subtree (a brand colour chosen at runtime, a preview of a palette).
 */
export const generateColorPalette = (options: ColorPaletteOptions) => generate(options, parseColor);
export type { ColorPaletteOptions, ColorTheme } from './colors.js';

/** What {@link generateColorPalette} returns. */
export type ColorPalette = ReturnType<typeof generateColorPalette>;
