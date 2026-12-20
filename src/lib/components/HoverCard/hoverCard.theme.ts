import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import { motion, useComponentMotion } from '$lib/utils/motion/index.js';

const defaultHoverCardTrigger = cva({
	base: 'max-w-full outline-none',
	variants: {
		disabled: {
			true: 'pointer-events-none opacity-55',
			false: null
		},
		// A wrapping trigger flows like text, so a link in a paragraph breaks across lines and each
		// line keeps its own box; its box-decoration (rings, rounding) repeats on every line.
		wrap: {
			true: 'box-decoration-clone inline',
			false: 'inline-flex w-fit'
		}
	},
	defaultVariants: {
		disabled: false,
		wrap: false
	}
});

// With a pointer the Popover owns the surface, so its border runs continuously around
// the arrow. A second border on the inner Card would draw a line across the join.
const defaultHoverCardPopover = cva({
	base: 'p-0 ring-0',
	variants: {
		arrow: { true: '', false: 'bg-transparent shadow-none' }
	},
	defaultVariants: { arrow: false }
});

const defaultHoverCardCard = cva({
	base: 'w-full ring-0',
	variants: {
		arrow: { true: 'bg-transparent shadow-none', false: 'raised-3 bg-surface-floating' },
		size: {
			small: null,
			normal: null,
			large: null
		}
	},
	defaultVariants: {
		arrow: false,
		size: 'normal'
	}
});

// The card lifts in and settles back, on the `enter` role in and the `exit` role out. The
// resolved preset is handed to the underlying Popover as its `transition`, replacing the
// popover preset.
export const defaultHoverCardMotion = motion({
	base: {
		in: { x: 0, y: 4, scale: 'surface', opacity: 0 },
		out: { x: 0, y: 4, scale: 'surface', opacity: 0 },
		duration: 'normal',
		easing: 'enter'
	}
});

export const hoverCardTheme = {
	motion: defaultHoverCardMotion,
	trigger: defaultHoverCardTrigger,
	popover: defaultHoverCardPopover,
	card: defaultHoverCardCard
};

export type HoverCardTheme = typeof hoverCardTheme;
export type HoverCardThemeProps = InferComponentTheme<HoverCardTheme>;
export const setHoverCardTheme = setComponentTheme<HoverCardTheme>('hover-card');
export const useHoverCardTheme = useComponentTheme<HoverCardTheme>('hover-card', hoverCardTheme);
export const useHoverCardMotion = () => useComponentMotion('hover-card', defaultHoverCardMotion);
