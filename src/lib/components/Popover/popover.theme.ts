import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';
import { motion, useComponentMotion } from '$lib/utils/motion/index.js';

// The positioning wrapper: portaled and fixed when floating (placed by floating-ui), left in
// normal flow when `inline`. Resets <dialog> defaults either way so it's an invisible box hugging
// the panel; the panel inside carries the visuals + transition.
const defaultPopoverContainer = cva({
	base: 'fixed m-0 border-none bg-transparent p-0 outline-none',
	variants: {
		mode: {
			floating: 'top-0 left-0 h-fit w-fit',
			// `inline` keeps the panel in normal flow where the component sits: no portal, no
			// fixed positioning, no floating-ui placement.
			inline: 'static h-fit w-fit',
			mobileSheet:
				'inset-0 flex h-dvh w-dvw max-w-none items-end justify-center overflow-hidden bg-black/40 backdrop-blur-xs dark:bg-black/60'
		}
	},
	defaultVariants: {
		mode: 'floating'
	}
});

// The visible, animated panel. The radius lives on the base and the padding on `size`, and both
// publish to the panel's children, so everything a popover hosts that sits flush against the
// padding box — menu rows, select options, a Command palette's items — takes
// `rounded-<step>-concentric` and stays concentric with the panel at every size and every radius
// preset.
const defaultPopover = cva({
	// `--popover-fill` and `--popover-radius` are the theme's `components.popover` tokens. A themed
	// radius is an arbitrary value, which publishes nothing, so the panel publishes it to its rows.
	base: 'raised-3 bg-[color:var(--popover-fill,var(--color-surface-floating))] text-neutral isolate h-fit w-fit rounded-[var(--popover-radius,var(--radius-lg))] [&>*]:[--radius-parent:var(--popover-radius,var(--radius-lg))] text-sm',
	variants: {
		size: {
			small: 'max-w-3xs w-full p-xs',
			normal: 'max-w-xs w-full p-md',
			large: 'max-w-sm w-full p-xl'
		},
		mode: {
			floating: '',
			// Same visuals as `floating` — only the positioning of the wrapper differs.
			inline: '',
			mobileSheet:
				'max-h-[85dvh] w-full max-w-none overflow-auto rounded-b-none rounded-t-xl pb-[calc(env(safe-area-inset-bottom)+1rem)]'
		},
		// The arrow is placed against the panel's box.
		arrow: {
			true: 'relative',
			false: ''
		}
	},
	defaultVariants: {
		mode: 'floating',
		arrow: false
	}
});

// The curves face up. Rotate to the final physical side, even for logical
// placements. The tail additionally mirrors along its own x axis during placement.
const curvedArrow = [
	'size-6 fill-current text-[color:var(--popover-fill,var(--color-surface-floating))] stroke-[var(--current-border,var(--color-neutral-muted))]',
	// Keep three of the 24 SVG units inside the panel to cover the entire
	// border after scaling and pixel rounding. Clip the shadow at both ends.
	'[clip-path:inset(-50%_0_37.5%_0)]',
	// Blend the two tangents into the ring when a join falls between device pixels.
	'[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]',
	'data-[side=top]:rotate-180 data-[side=right]:-rotate-90 data-[side=left]:rotate-90'
].join(' ');

const defaultPopoverArrow = cva({
	base: 'pointer-events-none absolute -z-10 [filter:drop-shadow(var(--elevation-3-contact,0_0_2px_rgb(0_0_0/0.1)))]',
	variants: {
		shape: {
			// The same corner always points out. Clip along the square's diagonal.
			triangle: [
				'bg-[color:var(--popover-fill,var(--color-surface-floating))] size-2.5 rounded-xs border border-transparent bg-clip-padding shadow-[inset_0_0_0_9999px_var(--elevation-tint-3)]',
				'border-t-neutral-muted border-l-neutral-muted [clip-path:polygon(-100%_-100%,200%_-100%,-100%_200%)]',
				'data-[side=bottom]:rotate-45 data-[side=top]:-rotate-135 data-[side=right]:-rotate-45 data-[side=left]:rotate-135'
			].join(' '),
			rounded: curvedArrow,
			tail: curvedArrow
		}
	},
	defaultVariants: { shape: 'triangle' }
});

// A floating panel scales in place; the mobile sheet slides up from the bottom edge.
// `duration` / `easing` stay tokens, so `<Theme motion>` and reduced motion reach both.
export const defaultPopoverMotion = motion({
	base: {
		in: { x: 0, y: 0, scale: 'surface', opacity: 0 },
		out: { x: 0, y: 0, scale: 'surface', opacity: 0 },
		duration: 'normal'
	},
	variants: {
		mode: {
			floating: {},
			// Inline panels scale in place like floating ones.
			inline: {},
			mobileSheet: {
				in: { y: '100%', scale: 1, opacity: 1 },
				out: { y: '100%', scale: 1, opacity: 1 },
				duration: 'slow'
			}
		},
		// `morph`: the contents fade and slide while the surface travels, a longer way than a panel
		// that appears in place. It moves on its own curves; see `popover.morph.ts`.
		morph: {
			true: { in: { scale: 1 }, out: { scale: 1 }, duration: 'slow' },
			false: {}
		}
	},
	defaultVariants: {
		mode: 'floating'
	}
});

export const popoverTheme = {
	motion: defaultPopoverMotion,
	root: defaultPopoverContainer,
	popover: defaultPopover,
	arrow: defaultPopoverArrow
};

export type PopoverTheme = typeof popoverTheme;
export type PopoverThemeProps = InferComponentTheme<PopoverTheme>;
export const setPopoverTheme = setComponentTheme<PopoverTheme>('popover');
export const usePopoverTheme = useComponentTheme<PopoverTheme>('popover', popoverTheme);
export const usePopoverMotion = () => useComponentMotion('popover', defaultPopoverMotion);
