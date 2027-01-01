// `#color-names` on the server, which has no canvas to ask.
import { isValidColor, parseCSS } from 'colorizr';
import type { Rgb } from './parseColor.js';

export const parseColorName = (name: string): Rgb | null =>
	isValidColor(name) ? parseCSS(name, 'rgb') : null;
