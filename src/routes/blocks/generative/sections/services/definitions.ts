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

const subjectMeta = {
	label: 'Subject',
	values: { services: 'Services', industries: 'Industries' },
	hint: 'What the studio offers, or the industries it is shaped for.'
};

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card variant every offer shares.'
};

export const servicesGrid: SectionType = {
	id: 'services-grid',
	category: 'services',
	title: 'Services grid',
	description:
		'Six services or industries as cards, ruled rows, a table, or an accordion beside the heading, each closing on checks, tags, a price or its deliverables.',
	file: 'services/ServicesGrid.svelte',
	dims: {
		subject: ['services', 'industries'],
		layout: ['grid', 'rows', 'table', 'accordion'],
		detail: ['checks', 'tags', 'price', 'deliverables'],
		icon: [true, false],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		subject: subjectMeta,
		layout: {
			label: 'Layout',
			values: { grid: 'Grid', rows: 'Rows', table: 'Table', accordion: 'Accordion' },
			hint: 'Rows: the title on the start half, the story on the end half. Accordion: offers open beside the heading.'
		},
		detail: {
			label: 'Detail',
			values: { checks: 'Checks', tags: 'Tags', price: 'Price', deliverables: 'Deliverables' },
			hint: 'What closes each offer. For industries, the figure is how many teams plan there.'
		},
		icon: { label: 'Icons', values: booleanValues },
		cards: cardsMeta,
		align: { ...alignMeta, hint: 'Only a grid centres its cards.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'ruled-bare',
			text: 'Rows and a table are drawn by their rules: no cards (canonical: none)',
			test: (p) => (p.layout !== 'rows' && p.layout !== 'table') || p.cards === 'ghost'
		},
		{
			id: 'accordion-surfaces',
			text: 'An accordion is classic, outlined or raised: a soft fill has no accordion surface',
			test: (p) => p.layout !== 'accordion' || p.cards !== 'soft'
		},
		{
			id: 'center-grid',
			text: 'Only a grid of cards centres; rows, tables and an accordion read from the start',
			test: (p) => p.align === 'start' || p.layout === 'grid'
		},
		{
			id: 'tint-ruled',
			text: 'Hairlines vanish on a tint band: a tint holds a grid of bare or solid cards',
			test: (p) =>
				p.tone !== 'tint' || (p.layout === 'grid' && (p.cards === 'ghost' || p.cards === 'solid'))
		},
		{
			id: 'center-price',
			text: 'A ruled price footer anchors to the card edge: centred cards close on checks, tags or deliverables',
			test: (p) => p.align !== 'center' || p.detail !== 'price'
		},
		{
			id: 'accordion-headline',
			text: 'A heading held in five columns beside the accordion stays at H3',
			test: (p) => p.layout !== 'accordion' || p.headline === 'h3'
		}
	]
};

export const servicesMedia: SectionType = {
	id: 'services-media',
	category: 'services',
	title: 'Services with media',
	description:
		'Services or industries led by pictures: a list beside one large image, image cards, a list that swaps a held image, or panels that widen to tell their story.',
	file: 'services/ServicesMedia.svelte',
	dims: {
		subject: ['services', 'industries'],
		layout: ['split', 'cards', 'sticky', 'expand'],
		media: ['photo', 'pattern'],
		count: [4, 3, 5],
		mediaSide: ['end', 'start'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		subject: subjectMeta,
		layout: {
			label: 'Layout',
			values: {
				split: 'Split',
				cards: 'Image cards',
				sticky: 'Held image',
				expand: 'Expanding panels'
			},
			hint: 'Held image: hovering or choosing an offer swaps the image beside the list. Expanding: the open panel widens.'
		},
		media: {
			label: 'Media',
			values: { photo: 'Photo', pattern: 'Pattern' },
			hint: 'A photograph, or the offer’s icon on a token pattern.'
		},
		count: { label: 'Offers' },
		mediaSide: { label: 'Media side', values: { start: 'Start', end: 'End' } },
		cards: {
			...cardsMeta,
			hint: 'Image cards: the Card each sits in. Held image: the chosen offer’s surface.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params): Params =>
		p.layout === 'cards' || p.layout === 'expand'
			? { mediaSide: p.mediaSide === 'end' ? 'none' : 'start' }
			: {},
	rules: [
		...backdropRules,
		{
			id: 'no-side',
			text: 'Image cards and expanding panels run the full width and have no media side (canonical: End)',
			test: (p) => (p.layout !== 'cards' && p.layout !== 'expand') || p.mediaSide === 'none'
		},
		{
			id: 'cards-count',
			text: 'Image cards fill one row: three or four of them',
			test: (p) => p.layout !== 'cards' || p.count !== 5
		},
		{
			id: 'split-cards',
			text: 'A split list is ruled, not carded (canonical: none)',
			test: (p) => p.layout !== 'split' || p.cards === 'ghost'
		},
		{
			id: 'expand-photo',
			text: 'Expanding panels are photographs with their story on a panel; a pattern has nothing to reveal',
			test: (p) => p.layout !== 'expand' || (p.media === 'photo' && p.cards === 'ghost')
		},
		{
			id: 'expand-no-backdrop',
			text: 'Full-height photo panels cover the section: no backdrop behind them',
			test: (p) => p.layout !== 'expand' || p.backdrop === 'none'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: bare or solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'tint-ruled',
			text: 'The split list is ruled by hairlines that vanish on a tint band',
			test: (p) => p.tone !== 'tint' || p.layout !== 'split'
		},
		{
			id: 'sticky-count',
			text: 'The list beside a held image keeps three or four offers so the image covers it',
			test: (p) => p.layout !== 'sticky' || p.count !== 5
		}
	]
};

export const sectionTypes = [servicesGrid, servicesMedia];
