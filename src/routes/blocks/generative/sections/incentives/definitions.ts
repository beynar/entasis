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
	hint: 'The Card each item sits in.'
};

export const incentivesRow: SectionType = {
	id: 'incentives-row',
	category: 'incentives',
	title: 'Incentive row',
	description:
		'The promises that lower the risk of trying: a row or grid of perks with plain, tiled or ringed icons, ruled or carded, or a slow marquee of them.',
	file: 'incentives/IncentivesRow.svelte',
	dims: {
		layout: ['row', 'grid', 'marquee'],
		count: [4, 3, 6],
		icon: ['tile', 'plain', 'ring'],
		body: [true, false],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		divider: [false, true],
		align: ['start', 'center'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['compact', 'normal'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { row: 'Row', grid: 'Grid', marquee: 'Marquee' },
			hint: 'Row: every perk on one line. Grid: two or three across with room for a sentence. Marquee: titles drifting past.'
		},
		count: { label: 'Perks' },
		icon: {
			label: 'Icon',
			values: { tile: 'Tile', plain: 'Plain', ring: 'Ring' },
			hint: 'A glyph on a tinted tile, bare in primary ink, or inside a hairline ring.'
		},
		body: { label: 'Description', values: booleanValues },
		cards: cardsMeta,
		divider: {
			label: 'Dividers',
			values: booleanValues,
			hint: 'Hairlines between bare perks: rules between a row, one frame around a grid.'
		},
		align: { ...alignMeta, hint: 'Start sets the icon beside the text; centre stacks it above.' },
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'grid-body',
			text: 'A grid gives each perk room for a sentence: it always carries one',
			test: (p) => p.layout !== 'grid' || p.body === true
		},
		{
			id: 'row-six',
			text: 'Six perks on one row leave a sixth of the line each: titles only, stacked over their icon',
			test: (p) => p.layout !== 'row' || p.count !== 6 || (p.body === false && p.align === 'center')
		},
		{
			id: 'marquee-loop',
			text: 'A marquee runs six titles past, centred, without sentences or rules (canonical)',
			test: (p) =>
				p.layout !== 'marquee' ||
				(p.count === 6 && p.body === false && p.divider === false && p.align === 'center')
		},
		{
			id: 'marquee-ring',
			text: 'A ring is drawn for a perk that stands still: drifting titles use a tile or a plain glyph',
			test: (p) => p.layout !== 'marquee' || p.icon !== 'ring'
		},
		{
			id: 'divider-bare',
			text: 'Rules divide bare perks; cards are already divided (canonical: off)',
			test: (p) => p.cards === 'ghost' || p.divider === false
		},
		{
			id: 'tint-lines',
			text: 'Hairlines and soft fills match a tint band and vanish: no rules or rings, bare or solid cards on tint',
			test: (p) =>
				p.tone !== 'tint' ||
				(p.divider === false && p.icon !== 'ring' && (p.cards === 'ghost' || p.cards === 'solid'))
		},
		{
			id: 'brand-cards',
			text: 'Outlines and soft fills read as neutral ink on brand colour: bare or solid perks there',
			test: (p) => p.tone !== 'brand' || p.cards === 'ghost' || p.cards === 'solid'
		},
		...backdropRules
	]
};

export const incentivesTrust: SectionType = {
	id: 'incentives-trust',
	category: 'incentives',
	title: 'Trust band',
	description:
		'Reasons to believe: review scores, press lines and certifications as a thin strip, a band under a heading, or beside copy with its actions.',
	file: 'incentives/IncentivesTrust.svelte',
	dims: {
		layout: ['band', 'strip', 'split'],
		content: ['ratings', 'press', 'certifications', 'mixed'],
		rating: [true, false],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['center', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { band: 'Band', strip: 'Strip', split: 'Split' },
			hint: 'Strip: one quiet line, no heading. Band: a heading over four signals. Split: copy and actions beside a two-by-two grid.'
		},
		content: {
			label: 'Signals',
			values: {
				ratings: 'Review scores',
				press: 'Press',
				certifications: 'Certifications',
				mixed: 'Mixed'
			}
		},
		rating: {
			label: 'Overall rating',
			values: booleanValues,
			hint: 'The aggregate score with its stars, leading the signals.'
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
			id: 'strip-plain',
			text: 'A strip is one line with no heading and no cards (canonical: H3, none)',
			test: (p) => p.layout !== 'strip' || (p.headline === 'h3' && p.cards === 'ghost')
		},
		{
			id: 'strip-density',
			text: 'A strip is a thin band: compact or normal',
			test: (p) => p.layout !== 'strip' || p.density !== 'comfortable'
		},
		{
			id: 'split-start',
			text: 'Copy beside a grid reads flush start (canonical)',
			test: (p) => p.layout !== 'split' || p.align === 'start'
		},
		{
			id: 'strip-press-rating',
			text: 'Mastheads speak for the press: a press strip carries no score beside them',
			test: (p) => p.layout !== 'strip' || p.content !== 'press' || p.rating === false
		},
		{
			id: 'ratings-summary',
			text: 'A grid of review scores is led by the overall rating',
			test: (p) => p.content !== 'ratings' || p.layout === 'strip' || p.rating === true
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: bare or solid signals on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'brand-cards',
			text: 'Outlines and soft fills read as neutral ink on brand colour: bare or solid signals there',
			test: (p) => p.tone !== 'brand' || p.cards === 'ghost' || p.cards === 'solid'
		},
		...backdropRules
	]
};

export const sectionTypes = [incentivesRow, incentivesTrust];
