import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	booleanValues,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card variant every item shares.'
};

const family = (layout: unknown) => String(layout).split('-')[0];

export const processSteps: SectionType = {
	id: 'process-steps',
	category: 'process',
	title: 'Process steps',
	description:
		'How it works in three to five steps: along a rail, down a timeline beside a held heading, as linked cards, or as stacked colour bands.',
	file: 'process/ProcessSteps.svelte',
	dims: {
		// The layout carries its connector: a solid, dashed or open rail, a solid or dashed
		// timeline, plain or chevron-linked cards, and bands that need none.
		layout: [
			'rail',
			'rail-dashed',
			'rail-open',
			'timeline',
			'timeline-dashed',
			'cards',
			'cards-linked',
			'bands'
		],
		count: [3, 4, 5],
		marker: ['number', 'icon'],
		visual: [true, false],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				rail: 'Rail',
				'rail-dashed': 'Rail · dashed',
				'rail-open': 'Rail · open',
				timeline: 'Timeline',
				'timeline-dashed': 'Timeline · dashed',
				cards: 'Cards',
				'cards-linked': 'Cards · linked',
				bands: 'Colour bands'
			},
			hint: 'Rail: steps side by side on one rule (open drops the rule). Timeline: steps down a line beside a held heading. Bands: one full-width band per step, deepening as they go.'
		},
		count: { label: 'Steps' },
		marker: {
			label: 'Marker',
			values: { number: 'Number', icon: 'Icon' },
			hint: 'What sits on the line, or tops each card.'
		},
		visual: {
			label: 'Vignette',
			values: booleanValues,
			hint: 'A small product picture with each step.'
		},
		cards: {
			...cardsMeta,
			hint: 'The Card each step sits in; a rail draws none, and soft bands deepen in colour.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	aliases: {
		'feature-steps': (p: Params) => ({
			...p,
			density: p.density === 'comfortable' ? 'comfortable' : 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart, and primary ink fails on it: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'rail-bare',
			text: 'A rail is drawn by its rule: the steps sit bare on the band (canonical: none)',
			test: (p) => family(p.layout) !== 'rail' || p.cards === 'ghost'
		},
		{
			id: 'cards-chrome',
			text: 'Card steps need a card: outline, soft, or solid',
			test: (p) => family(p.layout) !== 'cards' || p.cards !== 'ghost'
		},
		{
			id: 'held-start',
			text: 'A timeline hangs from a heading held at the start, and bands run full width: both read flush start',
			test: (p) => (family(p.layout) !== 'timeline' && p.layout !== 'bands') || p.align === 'start'
		},
		{
			id: 'rail-room',
			text: 'Four or five steps on one rail leave each too narrow for a vignette',
			test: (p) => family(p.layout) !== 'rail' || p.count === 3 || p.visual === false
		},
		{
			id: 'cards-room',
			text: 'Five cards across are too narrow for a vignette',
			test: (p) => family(p.layout) !== 'cards' || p.count !== 5 || p.visual === false
		},
		{
			id: 'timeline-cards',
			text: 'Down a timeline, a card around each step only holds a vignette; plain steps sit bare',
			test: (p) => family(p.layout) !== 'timeline' || p.cards === 'ghost' || p.visual === true
		},
		{
			id: 'bands-number',
			text: 'Bands lead with a large numeral of their own (canonical marker: number)',
			test: (p) => p.layout !== 'bands' || p.marker === 'number'
		},
		{
			id: 'tint-cards',
			text: 'Outlines, soft fills and band rules match a tint band and vanish: bare or solid steps on tint, and solid bands',
			test: (p) =>
				p.tone !== 'tint' || p.cards === 'solid' || (p.cards === 'ghost' && p.layout !== 'bands')
		},
		...backdropRules
	]
};

export const processSticky: SectionType = {
	id: 'process-sticky',
	category: 'process',
	title: 'Process walkthrough',
	description:
		'A step-by-step walkthrough: steps scrolling past a picture that holds still, tabs that show one step at a time, or a row of steps that opens wide on hover.',
	file: 'process/ProcessSticky.svelte',
	dims: {
		layout: ['sticky', 'tabs', 'hover'],
		media: ['photo', 'product', 'none'],
		count: [3, 4],
		progress: [false, true],
		mediaSide: ['end', 'start'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { sticky: 'Sticky picture', tabs: 'Tabs', hover: 'Hover cards' },
			hint: 'Sticky: the picture follows the step in view; without media the heading holds still instead. Hover: the step under the pointer or focus opens wide.'
		},
		media: {
			label: 'Media',
			values: { photo: 'Photo', product: 'Product', none: 'None' },
			hint: 'One picture per step: a photograph or a product vignette.'
		},
		count: { label: 'Steps' },
		progress: {
			label: 'Progress',
			values: booleanValues,
			hint: 'A bar or rail that fills up to the current step.'
		},
		mediaSide: { label: 'Media side', values: { start: 'Start', end: 'End' } },
		cards: { ...cardsMeta, hint: 'The Card around each step, or around the open tab.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		sideLever: p.mediaSide,
		mediaSide: p.media === 'none' || p.layout === 'hover' ? 'none' : p.mediaSide
	}),
	rules: [
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart, and primary ink fails on it: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'side-applies',
			text: 'Hover cards and pictureless steps have no media side (canonical: End)',
			test: (p) => (p.media !== 'none' && p.layout !== 'hover') || p.sideLever === 'end'
		},
		{
			id: 'hover-cards',
			text: 'Hover steps are cards that open: they need a card variant',
			test: (p) => p.layout !== 'hover' || p.cards !== 'ghost'
		},
		{
			id: 'hover-room',
			text: 'An opened hover card holds its picture in a third of the row: product vignettes need the room of three steps',
			test: (p) => p.layout !== 'hover' || p.media !== 'product' || p.count === 3
		},
		{
			id: 'tint-cards',
			text: 'Outlines, soft fills and step rules match a tint band and vanish: solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'compact-sticky',
			text: 'A sticky walkthrough needs room to scroll: never at compact density',
			test: (p) => p.layout !== 'sticky' || p.density !== 'compact'
		},
		...backdropRules
	]
};

export const sectionTypes = [processSteps, processSticky];
