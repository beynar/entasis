import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { MotionDurationToken, MotionEasingToken } from '$lib/tailwind/scales.js';
import type { Easing } from '$lib/transitions/easingFunctions.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { Colors } from '$lib/types/theme.js';
import type { BackgroundThemeProps } from './background.theme.js';

/**
 * The line the colors follow:
 * - `wave`: a swell from one side to the other.
 * - `arch`: a hill; a negative `amplitude` makes it a valley.
 * - `slope`: a diagonal; an `amplitude` of 0 lays it flat.
 * - `ring`: a loop round `x` and `y`.
 * - `orb`: a filled glow round `x` and `y`.
 * - `spiral`: a band that winds out from `x` and `y`.
 * - `flow`: free forms all over the box.
 *
 * It is laid out from the box: a composition made in a card holds in a wide header. `spiral` and
 * `flow` are measured on its shorter side, and grow in a box longer than three to one.
 */
export type BackgroundShape = 'wave' | 'arch' | 'slope' | 'ring' | 'orb' | 'spiral' | 'flow';

/**
 * What the colors are made of:
 * - `grain`: sprayed specks.
 * - `dither`: the squares of an early screen.
 * - `halftone`: the dots of a printed page.
 * - `thread`: fine lines woven along the shape.
 * - `pixel`: large squares of one color each.
 * - `ribbed-glass`: seen through fluted glass.
 * - `smoke`: torn and carried like a cloud.
 * - `silk`: laid on folded satin.
 * - `liquid-metal`: poured, and reflected again and again.
 * - `hatching`: pen strokes that cross where it gets darker.
 * - `chalk`: rubbed over the tooth of the paper.
 * - `linocut`: cut with a gouge and printed.
 * - `pointillism`: dabs of pure color side by side.
 * - `mosaic`: small stones, each cut to fit.
 * - `low-poly`: folded into facets that catch the light.
 * - `wireframe`: a net of fine lines.
 */
export type BackgroundTexture =
	| 'grain'
	| 'dither'
	| 'halftone'
	| 'thread'
	| 'pixel'
	| 'ribbed-glass'
	| 'smoke'
	| 'silk'
	| 'liquid-metal'
	| 'hatching'
	| 'chalk'
	| 'linocut'
	| 'pointillism'
	| 'mosaic'
	| 'low-poly'
	| 'wireframe';

/** A picture that takes the place of the shape, and its settings. */
export interface BackgroundImageOptions {
	/** Its address. One from another site can only be drawn if that site allows it (CORS). */
	src: string;
	/** Whether it covers the box, or all of it is shown on the base. Default `cover`. */
	fit?: 'cover' | 'contain';
	/** Keeps the colors of the picture instead of those of the background. Default `false`. */
	ownColors?: boolean;
}

/** A texture and its own settings. */
export interface BackgroundTextureLayer {
	type: BackgroundTexture;
	/** How large its pattern is, from its natural size. Default 1. */
	scale?: number;
	/** How present it is, from 0 (nothing changes) to 1. Default 0.5. */
	strength?: number;
	/**
	 * Turns the pattern, in degrees, for those that have a direction: `ribbed-glass`, `silk`,
	 * `halftone`, `hatching`, `chalk` and `linocut`. Default 0.
	 */
	angle?: number;
}

/**
 * How the background comes in:
 * - `draw`: a stroke that runs along the shape. A band unrolls across the box, a ring closes, a
 *   spiral winds out from its heart; an orb opens like a fan and free forms rise one after another.
 * - `grow`: everywhere at once. A band opens from a line and takes its curve, a ring and an orb
 *   spread from their center, a spiral does so turning, free forms swell out of the base.
 * - `fade`: out of the base, in place.
 *
 * An `image` develops as a print does, its strongest tones first: from one side to the other with
 * `draw`, everywhere at once with `grow`.
 */
export type BackgroundEntrance = 'draw' | 'grow' | 'fade';

/** How a background follows the pointer. */
export interface BackgroundInteractiveOptions {
	/** How far around the pointer it is felt, relative to its usual reach. Default 1. */
	scale?: number;
	/** How strongly it pulls, from 0 to 1. Default 0.5. */
	strength?: number;
}

/** An entrance and its own settings. */
export interface BackgroundEntranceOptions {
	/**
	 * Default: the one that suits the shape. `draw` for `wave`, `slope`, `ring` and `spiral`, `grow`
	 * for `arch`, `orb`, `flow` and an `image`.
	 */
	type?: BackgroundEntrance;
	/** A Theme duration token (`fast`, `slow`…) or milliseconds. Default 2000. */
	duration?: MotionDurationToken | number;
	/** How long it waits once it is in view, in milliseconds. Default 0. */
	delay?: number;
	/**
	 * A Theme easing role (`standard`, `enter`, `exit`, `emphasized`) or an easing name
	 * (`linear`, `quintOut`, `backOut`…). Default `enter`.
	 */
	easing?: MotionEasingToken | Easing;
	/**
	 * Where a `draw` starts: at one end of the shape, at the other, or in its middle, both ways at
	 * once. A ring and an orb start from the top, clockwise. Default `start`.
	 */
	from?: 'start' | 'center' | 'end';
}

/** A color role of the theme, `surface`, or any CSS color, custom properties included. */
export type BackgroundColor = Colors | 'surface' | (string & {});

export type BackgroundProps = WithAttachments<
	{
		/**
		 * The colors of the band, from its leading edge to its trailing one, up to ten. By default
		 * the theme's: `primary`, `neutral`, then `danger` and `warning`, ordered so that they reach
		 * the base smoothly in light and in dark: a `base` written as a hex, `rgb()`, `oklab()`,
		 * `oklch()`, black or white says which it is, the color scheme does over any other. A
		 * translucent color lies on the base.
		 */
		colors?: BackgroundColor[];
		/** The color around the band. `transparent` shows what is behind. Default `surface`. */
		base?: BackgroundColor;
		/** The line the colors follow. Default `wave`. */
		shape?: BackgroundShape;
		/**
		 * A picture in place of the shape: its address, or one with its settings. Its tones say where
		 * the colors go, from the base for those as light (or as dark) as it is to the last color at
		 * the other end, and the textures print it. By default the theme's colors are put in order of
		 * lightness. `scale` is its size, `x` and `y` place it as `object-position` does, `amplitude`
		 * is its contrast (below 0, its negative), `breadth` how much of it is colored; `tail` does
		 * nothing. Where it cannot be drawn, the picture itself is shown.
		 */
		image?: string | BackgroundImageOptions;
		/** How large the shape is: the length of a wave, the size of a ring. Default 1. */
		scale?: number;
		/**
		 * How far the shape swings, -1 to 1: the height of a wave, the lobes of a ring. Below 0 it
		 * swings the other way. At 0 only `warp` still bends it. Default 0.5.
		 */
		amplitude?: number;
		/**
		 * How much room the band takes: at 1 a wave goes from one side of the box to the other, and
		 * the arms of a spiral touch. More is possible, except for a spiral. Default 0.6.
		 */
		breadth?: number;
		/** How much the colors melt into each other, from 0 (flat bands) to 1. Default 1. */
		softness?: number;
		/** How much longer the trailing side of the band is than its leading one, 0 to 1. Default 0.5. */
		tail?: number;
		/** Bends the shape at random, 0 to 1. Default 0.2. */
		warp?: number;
		/** Turns the shape, in degrees. Default 0. */
		angle?: number;
		/** Where the shape is centered across the box, 0 to 1. Default 0.5. */
		x?: number;
		/** Where the shape is centered down the box, 0 to 1. Default 0.5. */
		y?: number;
		/** Another number, another background: the same settings always start from the same one. Default 1. */
		seed?: number;
		/**
		 * What the colors are made of. One texture, one with its settings, or several: each goes
		 * over the one before it, and all of them show. A net is cast over pixels, the silk over a
		 * halftone creases its dots, chalk over strokes leaves what both cover.
		 */
		texture?:
			| BackgroundTexture
			| BackgroundTextureLayer
			| Array<BackgroundTexture | BackgroundTextureLayer>;
		/**
		 * How it comes in, once, when it is first in view: `true` for the entrance that suits its
		 * shape, a kind of entrance, or one with its settings. Until then only the base shows. There
		 * is none under reduced motion, nor while `paused`. Wrap it in `{#key}` to play it again.
		 * With `false` it is there at once: the server sends a picture of it, without its textures (of
		 * an `image`, only if it keeps its own colors).
		 * Default `true`.
		 */
		entrance?: boolean | BackgroundEntrance | BackgroundEntranceOptions;
		/**
		 * Follows the pointer: the colors around it are pulled along and swing back, like a liquid.
		 * A finger does it too, also while it scrolls the page. Not under reduced motion, nor while
		 * `paused`. Default `false`.
		 */
		interactive?: boolean | BackgroundInteractiveOptions;
		/** How fast it moves once it is in; 0 holds it still. It never moves under reduced motion. Default 1. */
		speed?: number;
		/** Holds it as it is. */
		paused?: boolean;
		/** What sits on the background. Without it, give the background a size with `class`. */
		children?: Snippet;
		/** The root element, once mounted. */
		ref?: HTMLElement | null;
		/** Classes for the root: this is where it gets its size and its corners. */
		class?: string;
		/** Theme overrides for the root and the canvas. */
		theme?: BackgroundThemeProps;
	} & Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'class' | 'children'>
>;
