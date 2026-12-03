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
import type { SectionType } from '../../engine/types.js';

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card variant the comparison sits in.'
};

const tintCards = {
	id: 'tint-cards',
	text: 'Outlines, soft fills and hairlines vanish on a tint band: the comparison sits in solid cards there',
	test: (p: Record<string, unknown>) => p.tone !== 'tint' || p.cards === 'solid'
};

const mutedSoft = {
	id: 'muted-soft',
	text: 'A soft card on a muted band is two greys apart: outline or solid cards on muted',
	test: (p: Record<string, unknown>) => p.tone !== 'muted' || p.cards !== 'soft'
};

export const compareTable: SectionType = {
	id: 'compare-table',
	category: 'compare',
	title: 'Comparison table',
	description:
		'Meridian against one or two alternatives: a feature table, a checklist card per contender, or measured metrics as bars, with an optional highlighted column, marks and actions.',
	file: 'compare/CompareTable.svelte',
	dims: {
		layout: ['table', 'checklist', 'metrics'],
		columns: [3, 2],
		highlight: ['us', 'none'],
		logos: [true, false],
		cta: [false, true],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { table: 'Table', checklist: 'Checklists', metrics: 'Metrics' },
			hint: 'Table: features down, contenders across. Checklists: one card per contender. Metrics: measured outcomes as bars.'
		},
		columns: { label: 'Contenders', hint: 'Meridian and one or two alternatives.' },
		highlight: {
			label: 'Highlight',
			values: { us: 'Meridian', none: 'None' },
			hint: 'Washes, rings or colours the Meridian column so the eye lands there first.'
		},
		logos: { label: 'Marks', values: booleanValues },
		cta: { label: 'Actions', values: booleanValues },
		cards: cardsMeta,
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		tintCards,
		mutedSoft,
		{
			id: 'checklist-ghost-highlight',
			text: 'Bare checklists only stand apart when one is washed: they keep the highlight',
			test: (p) => p.layout !== 'checklist' || p.cards !== 'ghost' || p.highlight === 'us'
		},
		...backdropRules
	]
};

export const compareVersus: SectionType = {
	id: 'compare-versus',
	category: 'compare',
	title: 'Before and after',
	description:
		'Life without Meridian against life with it: two halves split by a rule, two cards with an OR pill, pains mapped row by row to gains, or a draggable before/after picture.',
	file: 'compare/CompareVersus.svelte',
	dims: {
		layout: ['split', 'cards', 'pain-gain', 'before-after'],
		pill: ['off', 'or'],
		media: ['none', 'product', 'photo'],
		list: ['checks', 'narrative'],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				split: 'Split',
				cards: 'Cards',
				'pain-gain': 'Pains to gains',
				'before-after': 'Before/after slider'
			},
			hint: 'Split: two halves of one panel. Cards: two cards, the after one raised. Pains to gains: row by row. Slider: drag between the old sheet and the Meridian board.'
		},
		pill: {
			label: 'OR pill',
			values: { off: 'Off', or: 'On' },
			hint: 'A round marker on the seam between the two sides.'
		},
		media: {
			label: 'Media',
			values: { none: 'None', product: 'Product', photo: 'Photo' },
			hint: 'A picture at the top of each side.'
		},
		list: {
			label: 'List',
			values: { checks: 'Checks', narrative: 'Narrative' },
			hint: 'One line per point, or a title and a sentence.'
		},
		cards: cardsMeta,
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'rows-bare',
			text: 'Pains and gains pair up row by row: no picture above them, no pill between them (canonical)',
			test: (p) => p.layout !== 'pain-gain' || (p.media === 'none' && p.pill === 'off')
		},
		{
			id: 'slider-media',
			text: 'The slider is the picture: its sides are the product views, with no pill (canonical)',
			test: (p) => p.layout !== 'before-after' || (p.media === 'product' && p.pill === 'off')
		},
		{
			id: 'cards-chrome',
			text: 'Two cards need a card: outline, soft or solid',
			test: (p) => p.layout !== 'cards' || p.cards !== 'ghost'
		},
		{
			id: 'photo-narrative',
			text: 'A photo above each side earns its height with a story: photos come with the narrative list',
			test: (p) => p.media !== 'photo' || p.list === 'narrative'
		},
		tintCards,
		mutedSoft,
		...backdropRules
	]
};

export const sectionTypes = [compareTable, compareVersus];
