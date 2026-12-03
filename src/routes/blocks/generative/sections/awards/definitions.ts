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
	hint: 'The Card each award sits in; laurels stand bare.'
};

export const awardsList: SectionType = {
	id: 'awards-list',
	category: 'awards',
	title: 'Awards index',
	description:
		'Every honour in one ruled index: a table, a two-line list or a Swiss index with large titles, optionally grouped by year, with issuer marks and a photo preview on hover or beside.',
	file: 'awards/AwardsList.svelte',
	dims: {
		layout: ['list', 'table', 'index'],
		columns: [3, 4],
		logo: [true, false],
		preview: ['none', 'hover', 'side'],
		header: ['top', 'sticky'],
		group: ['none', 'year'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { list: 'List', table: 'Table', index: 'Index' },
			hint: 'List: a title over its issuer. Table: one column per fact. Index: numbered rows with the title set large.'
		},
		columns: {
			label: 'Columns',
			values: { 3: 'Award, issuer, year', 4: 'With project' },
			hint: 'Four adds the release or team each award recognised.'
		},
		logo: { label: 'Issuer marks', values: booleanValues },
		preview: {
			label: 'Preview',
			values: { none: 'None', hover: 'On hover', side: 'Beside' },
			hint: 'On hover: a photo rises beside the row. Beside: a panel follows the row you point at or tab to.'
		},
		header: {
			label: 'Header',
			values: { top: 'Above', sticky: 'Beside, sticky' },
			hint: 'Beside: the heading keeps four columns and holds still while the index scrolls.'
		},
		group: {
			label: 'Group',
			values: { none: 'None', year: 'By year' },
			hint: 'By year: an accordion per year, the latest open.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'side-room',
			text: 'A preview panel needs the width a sticky header takes: beside the index only under a heading above',
			test: (p) => p.preview !== 'side' || p.header === 'top'
		},
		{
			id: 'index-preview',
			text: 'An index sets titles too large to share the row with a preview panel: index previews rise on hover',
			test: (p) => p.layout !== 'index' || p.preview !== 'side'
		},
		{
			id: 'sticky-room',
			text: 'Beside a sticky heading, eight columns hold award, issuer and year: no project column',
			test: (p) => p.header !== 'sticky' || p.columns === 3 || p.layout === 'list'
		},
		{
			id: 'brand-accordion',
			text: 'Accordion chrome is drawn in neutral ink: grouping by year stays off brand colour',
			test: (p) => p.tone !== 'brand' || p.group === 'none'
		},
		{
			id: 'brand-marks',
			text: 'On brand colour the issuer tiles turn into flat blocks: brand indexes list names alone',
			test: (p) => p.tone !== 'brand' || p.logo === false
		},
		{
			id: 'index-headline',
			text: 'An index sets every title large: its heading steps down to H3 so the rows lead',
			test: (p) => p.layout !== 'index' || p.headline === 'h3'
		},
		...backdropRules
	]
};

export const awardsShowcase: SectionType = {
	id: 'awards-showcase',
	category: 'awards',
	title: 'Awards showcase',
	description:
		'Awards on display: cards with laurels or issuer marks, a bento led by a featured award, a shelf of laurel wreaths, or a slow marquee.',
	file: 'awards/AwardsShowcase.svelte',
	dims: {
		layout: ['cards', 'bento', 'laurels', 'marquee'],
		count: [3, 4, 6],
		mark: ['laurel', 'logo'],
		featured: [false, true],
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
			values: { cards: 'Cards', bento: 'Bento', laurels: 'Laurel shelf', marquee: 'Marquee' },
			hint: 'Bento: the lead award takes a 2 × 2 tile with its photo. Laurel shelf: wreaths around each award, no cards.'
		},
		count: { label: 'Awards' },
		mark: {
			label: 'Mark',
			values: { laurel: 'Laurel', logo: 'Issuer mark' },
			hint: 'A laurel wreath around the year, or the issuer’s glyph and name.'
		},
		featured: {
			label: 'Featured award',
			values: booleanValues,
			hint: 'The lead award opens the section on its own card or as a large laurel.'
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
			id: 'laurel-shelf',
			text: 'A laurel shelf is wreaths standing bare (canonical: laurel mark, no cards)',
			test: (p) => p.layout !== 'laurels' || (p.mark === 'laurel' && p.cards === 'ghost')
		},
		{
			id: 'laurel-centre',
			text: 'A laurel shelf is a centred display: its wreaths stand under a centred heading',
			test: (p) => p.layout !== 'laurels' || p.align === 'center'
		},
		{
			id: 'bento-lead',
			text: 'A bento is led by its featured tile (canonical: on)',
			test: (p) => p.layout !== 'bento' || p.featured === true
		},
		{
			id: 'marquee-loop',
			text: 'A marquee loops six awards and features none (canonical)',
			test: (p) => p.layout !== 'marquee' || (p.count === 6 && p.featured === false)
		},
		{
			id: 'featured-rows',
			text: 'Under a featured award the rest fill one even row: three or four awards in all',
			test: (p) =>
				!(p.layout === 'cards' || p.layout === 'laurels') || p.featured === false || p.count !== 6
		},
		{
			id: 'bento-cells',
			text: 'Bento tiles line up only when they have edges: no bare tiles around the lead',
			test: (p) => p.layout !== 'bento' || p.cards !== 'ghost'
		},
		{
			id: 'cards-bare-logo',
			text: 'Bare awards need the laurel to hold them together; issuer marks sit on cards',
			test: (p) => p.layout !== 'cards' || p.cards !== 'ghost' || p.mark === 'laurel'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: bare or solid awards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'brand-cards',
			text: 'Outlines and soft fills read as neutral ink on brand colour: bare or solid awards there',
			test: (p) => p.tone !== 'brand' || p.cards === 'ghost' || p.cards === 'solid'
		},
		...backdropRules
	]
};

export const sectionTypes = [awardsList, awardsShowcase];
