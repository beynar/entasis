// What the class-merge engine is told on top of Tailwind's own groups. Read at build time only:
// `tooling/class-merge/generate.mjs` writes it as the text of `merge.tables.ts`.
import { validators, type CreateCnInput } from 'cn/config';

/** Semantic spacing values usable wherever Tailwind accepts a spacing value. */
const SEMANTIC_SPACING = [
	'micro',
	'xs',
	'sm',
	'md',
	'lg',
	'xl',
	'layout-sm',
	'layout-md',
	'layout-lg',
	'layout-xl'
];
const CONCENTRIC_RADIUS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'].map(
	(step) => `${step}-concentric`
);
const CONCENTRIC_SPACING = SEMANTIC_SPACING.map((step) => `${step}-concentric`);

export const mergeConfig = {
	extend: {
		theme: {
			spacing: SEMANTIC_SPACING
		},
		classGroups: {
			raised: [
				'raised',
				{ raised: ['none', '0', '1', '2', '3', '4', '5', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] }
			],
			lift: [
				'lift',
				{ lift: ['none', '0', '1', '2', '3', '4', '5', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] }
			],
			'h-control': [{ 'h-control': ['sm', 'md', 'lg'] }],
			'h-row': [{ 'h-row': ['sm', 'md', 'lg'] }],
			'min-h-row': [{ 'min-h-row': ['sm', 'md', 'lg'] }],
			'min-h-control': [{ 'min-h-control': ['sm', 'md', 'lg'] }],
			'size-icon': [{ 'size-icon': ['xs', 'sm', 'md', 'lg', 'xl'] }],
			'min-size-hit': [{ 'min-size-hit': ['sm', 'md', 'lg'] }],
			'ps-indent': [{ 'ps-indent': ['sm', 'md', 'lg', 'xl'] }],
			duration: [{ duration: ['instant', 'fast', 'normal', 'moderate', 'slow', 'slower'] }],
			ease: [{ ease: ['standard', 'enter', 'exit', 'emphasized'] }],
			h: [{ h: ['window'] }],
			w: [{ w: ['window'] }],
			'scroll-fade': ['scroll-fade', { 'scroll-fade': ['x', 'y', 'none'] }],
			'scroll-fade-t': ['scroll-fade-t'],
			'scroll-fade-b': ['scroll-fade-b'],
			'scroll-fade-start': [{ 'scroll-fade': ['s', 'l'] }],
			'scroll-fade-end': [{ 'scroll-fade': ['e', 'r'] }],
			shimmer: ['shimmer', 'shimmer-none'],
			// The overlay is a ::before, so only its own off switch can remove it.
			'state-layer': ['state-layer', 'state-layer-none'],
			'shimmer-color': [{ 'shimmer-color': [validators.isAny] }],
			'shimmer-duration': [{ 'shimmer-duration': [validators.isAny] }],
			'shimmer-spread': [{ 'shimmer-spread': [validators.isAny] }],
			'shimmer-angle': [{ 'shimmer-angle': [validators.isAny] }],
			// `rounded-md-concentric` is a radius like any other, so it joins the core corner groups
			// and last-wins against `rounded-lg`.
			rounded: [{ rounded: CONCENTRIC_RADIUS }],
			'rounded-t': [{ 'rounded-t': CONCENTRIC_RADIUS }],
			'rounded-b': [{ 'rounded-b': CONCENTRIC_RADIUS }],
			// `px-md-concentric` is a padding like any other, so it joins the core `px` / `py` groups.
			px: [{ px: CONCENTRIC_SPACING }],
			py: [{ py: CONCENTRIC_SPACING }]
		},
		conflictingClassGroups: {
			// `raised-*`, `lift-*` and `shadow-*` all own the `--tw-shadow` slot.
			raised: ['shadow', 'lift'],
			lift: ['shadow', 'raised'],
			shadow: ['raised', 'lift'],
			// `h-control-*` and `h-row-*` set `height`, `size-icon-*` sets both axes.
			'h-control': ['h', 'size', 'h-row'],
			'h-row': ['h', 'size', 'h-control'],
			h: ['h-control', 'h-row', 'size-icon'],
			'size-icon': ['w', 'h', 'size'],
			w: ['size-icon'],
			size: ['h-control', 'h-row', 'size-icon'],
			// `min-size-hit-*` sets `min-width` + `min-height`, `min-h-row-*` only the height.
			'min-size-hit': ['min-w', 'min-h', 'min-h-row', 'min-h-control'],
			'min-h-row': ['min-h', 'min-size-hit', 'min-h-control'],
			'min-h-control': ['min-h', 'min-size-hit', 'min-h-row'],
			'min-w': ['min-size-hit'],
			'min-h': ['min-size-hit', 'min-h-row', 'min-h-control'],
			// `ps-indent-*` sets `padding-inline-start`.
			'ps-indent': ['ps', 'px', 'p'],
			ps: ['ps-indent'],
			px: ['ps-indent'],
			p: ['ps-indent'],
			// An axis form or `none` after an edge form replaces the whole mask.
			'scroll-fade': ['scroll-fade-t', 'scroll-fade-b', 'scroll-fade-start', 'scroll-fade-end']
		}
	}
} satisfies CreateCnInput;
