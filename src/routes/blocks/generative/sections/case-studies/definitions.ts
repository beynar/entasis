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
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' }
};

export const caseStudiesGrid: SectionType = {
	id: 'case-studies-grid',
	category: 'case-studies',
	title: 'Case studies',
	description:
		'Customer stories led by the number each team measured: an even grid, one featured beside the rest, ruled rows, or metric cards.',
	file: 'case-studies/CaseStudiesGrid.svelte',
	dims: {
		layout: ['grid', 'featured', 'rows', 'metrics'],
		count: [3, 2, 4, 6],
		media: ['none', 'photo', 'cover'],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		align: ['start', 'center', 'split'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Grid', featured: 'Featured', rows: 'Rows', metrics: 'Metrics' },
			hint: 'Featured: the first story takes 7 columns beside the rest. Rows: number, quote and link side by side. Metrics: the measured number leads each card.'
		},
		count: { label: 'Stories', hint: 'Six stories sit three by two.' },
		media: {
			label: 'Media',
			values: { none: 'None', photo: 'Photo', cover: 'Cover' },
			hint: 'Photo: inset at the top of each card. Cover: bleeding to the card edges, with a co-branded badge.'
		},
		cards: { ...cardsMeta, hint: 'The Card each story sits in; rows and metrics can go bare.' },
		align: {
			...alignMeta,
			label: 'Heading',
			values: { start: 'Start', center: 'Centred', split: 'Split' },
			hint: 'Split: the heading on the start side, its copy and a link flush with the end edge.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	aliases: {
		'testimonial-cases': (p) => {
			const { header, ...rest } = p;
			return {
				...rest,
				align: header === 'split' ? 'split' : p.align,
				density: p.density === 'compact' ? 'normal' : p.density,
				backdrop: 'none',
				fade: 'center'
			};
		}
	},
	rules: [
		{
			id: 'featured-count',
			text: 'A featured story stands beside two or three others',
			test: (p) => p.layout !== 'featured' || p.count === 3 || p.count === 4
		},
		{
			id: 'featured-picture',
			text: 'A lead story beside three others runs tall: its picture fills the height',
			test: (p) => p.layout !== 'featured' || p.count === 3 || p.media !== 'none'
		},
		{
			id: 'rows-count',
			text: 'Rows read as a short list: two to four stories',
			test: (p) => p.layout !== 'rows' || p.count !== 6
		},
		{
			id: 'metrics-count',
			text: 'Metric cards need company: three, four or six numbers',
			test: (p) => p.layout !== 'metrics' || p.count !== 2
		},
		{
			id: 'bare-items',
			text: 'Only rows and metrics go bare, ruled by hairlines; story cards need a card',
			test: (p) => p.cards !== 'ghost' || p.layout === 'rows' || p.layout === 'metrics'
		},
		{
			id: 'rows-no-media',
			text: 'A row lays its parts side by side: no room for a picture (canonical: none)',
			test: (p) => p.layout !== 'rows' || p.media === 'none'
		},
		{
			id: 'metrics-media',
			text: 'A metric card is led by its number: a cover at most, and only inside a card',
			test: (p) =>
				p.layout !== 'metrics' || p.media === 'none' || (p.media === 'cover' && p.cards !== 'ghost')
		},
		{
			id: 'four-across-media',
			text: 'Four stories across leave each a narrow card: a cover, not an inset photo',
			test: (p) => p.layout !== 'grid' || p.count !== 4 || p.media !== 'photo'
		},
		{
			id: 'tint-cards',
			text: 'Hairlines, outlines and soft fills match a tint band and vanish: solid stories on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'cover-backdrop',
			text: 'Photos carry their own texture: with pictures the backdrop is a glow at most',
			test: (p) => p.media === 'none' || p.backdrop === 'none' || p.backdrop === 'glow'
		},
		...backdropRules
	]
};

export const caseStudiesCarousel: SectionType = {
	id: 'case-studies-carousel',
	category: 'case-studies',
	title: 'Case study carousel',
	description:
		'Customer stories paged one, two or three at a time: photo cards, logo panels, or quotes, with their numbers.',
	file: 'case-studies/CaseStudiesCarousel.svelte',
	dims: {
		per: [2, 3, 1],
		mask: [false, true],
		card: ['landscape', 'logo', 'testimonial'],
		navigation: ['arrows', 'dots'],
		stats: [true, false],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		per: { label: 'In view', hint: 'Stories in view on a wide screen; a phone shows one.' },
		mask: {
			label: 'Peek',
			values: booleanValues,
			hint: 'The next story peeks in at the trailing edge and fades into the band.'
		},
		card: {
			label: 'Card',
			values: { landscape: 'Photo', logo: 'Logo panel', testimonial: 'Quote' },
			hint: 'One story at a time lays its photo or logo panel beside its text.'
		},
		navigation: { label: 'Navigation', values: { arrows: 'Arrows', dots: 'Dots' } },
		stats: { label: 'Numbers', values: booleanValues, hint: 'Two measured numbers per story.' },
		cards: { ...cardsMeta, hint: 'The Card each story sits in.' },
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'peek-start',
			text: 'A peek fades the next story in at the trailing edge, so the stories in view sit off the centre line: a peeking carousel reads flush start',
			test: (p) => p.mask !== true || p.align === 'start'
		},
		{
			id: 'bare-photo',
			text: 'A bare story is framed by its photo: no card only around photo stories',
			test: (p) => p.cards !== 'ghost' || p.card === 'landscape'
		},
		{
			id: 'quote-alone-numbers',
			text: 'A quote card one at a time is a spotlight: it shows its numbers',
			test: (p) => p.card !== 'testimonial' || p.per !== 1 || p.stats === true
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: solid or bare stories on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.cards === 'ghost'
		},
		{
			id: 'photo-backdrop',
			text: 'Photos carry their own texture: beside them the backdrop is a glow at most',
			test: (p) => p.card !== 'landscape' || p.backdrop === 'none' || p.backdrop === 'glow'
		},
		...backdropRules
	]
};

export const sectionTypes = [caseStudiesGrid, caseStudiesCarousel];
