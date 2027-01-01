import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

// Its own stacking context: the drawing goes under the content without going under the page. It
// follows the corners itself, so that nothing the content shows past them is cut.
const LIGHT = '[--_warm:var(--color-danger)] [--_last:var(--color-warning)]';
const DARK = '[--_warm:var(--color-warning)] [--_last:var(--color-danger)]';

const defaultRoot = cva({
	base: 'relative isolate',
	variants: {
		// The last two colors of the theme change places on a dark base, which only the page can tell
		// for one that follows its color scheme.
		ground: {
			light: LIGHT,
			dark: DARK,
			page: [LIGHT, 'dark:[--_warm:var(--color-warning)] dark:[--_last:var(--color-danger)]'].join(
				' '
			),
			inverse: [
				DARK,
				'dark:[--_warm:var(--color-danger)] dark:[--_last:var(--color-warning)]'
			].join(' ')
		}
	},
	defaultVariants: { ground: 'page' }
});

// What the server drew, until the canvas has the same picture. It is laid out in shares of its box,
// which is why that is a size container. `--_0` is the base as its colors blend into it: that lies
// under them already, so where it lets something through it does not count a second time.
const defaultStill = cva({
	base: [
		'pointer-events-none absolute inset-0 -z-10 overflow-clip rounded-[inherit] [container-type:size]',
		'[--_0:var(--_base)] supports-[color:oklab(from_red_l_a_b/round(down,alpha,1))]:[--_0:oklab(from_var(--_base)_l_a_b/round(down,alpha,1))]'
	].join(' ')
});

// A picture as it is, where it cannot be drawn or has to be there at once.
const defaultImage = cva({ base: 'size-full object-cover' });

const defaultCanvas = cva({
	base: 'pointer-events-none absolute inset-0 -z-10 block size-full rounded-[inherit] transition-opacity duration-slow ease-standard',
	variants: {
		painted: {
			true: 'opacity-100',
			false: 'opacity-0'
		},
		// Nothing to fade over: it takes the place of the same picture, or it is translucent and what
		// is under it would show through. Nor where nothing should move.
		instant: {
			true: 'transition-none',
			false: ''
		}
	},
	defaultVariants: {
		painted: false,
		instant: false
	}
});

export const backgroundTheme = {
	root: defaultRoot,
	still: defaultStill,
	image: defaultImage,
	canvas: defaultCanvas
};

export type BackgroundTheme = typeof backgroundTheme;
export type BackgroundThemeProps = InferComponentTheme<BackgroundTheme>;
export const setBackgroundTheme = setComponentTheme<BackgroundTheme>('background');
export const useBackgroundTheme = useComponentTheme<BackgroundTheme>('background', backgroundTheme);
