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

export const resourcesGrid: SectionType = {
	id: 'resources-grid',
	category: 'resources',
	title: 'Resource library',
	description:
		'Guides, courses, or reports as a grid of three, a lead resource beside a list, or rows, with tabs across the shelves or an email capture.',
	file: 'resources/ResourcesGrid.svelte',
	dims: {
		layout: ['grid', 'featured', 'list'],
		kind: ['guides', 'courses', 'reports'],
		cover: ['photo', 'icon'],
		header: ['plain', 'tabs', 'email'],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Grid', featured: 'Featured', list: 'List' },
			hint: 'Featured: the lead resource on 7 columns beside three compact rows.'
		},
		kind: {
			label: 'Shelf',
			values: { guides: 'Guides', courses: 'Courses', reports: 'Reports' },
			hint: 'What the library shows; with tabs, the shelf open first.'
		},
		cover: {
			label: 'Cover',
			values: { photo: 'Photo', icon: 'Icon panel' },
			hint: 'A photograph, or the shelf’s icon on a dotted token panel.'
		},
		header: {
			label: 'Heading control',
			values: { plain: 'None', tabs: 'Shelf tabs', email: 'Email capture' }
		},
		cards: { ...cardsMeta, hint: 'The Card each resource sits in; none sets them bare.' },
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'list-plain-start',
			text: 'Full-width rows read down their start edge: a list keeps its heading flush start',
			test: (p) => p.layout !== 'list' || p.align === 'start'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: solid cards or none on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.cards === 'ghost'
		}
	]
};

export const resourcesReport: SectionType = {
	id: 'resources-report',
	category: 'resources',
	title: 'Report',
	description:
		'A white paper as a printed cover beside what is inside, an annual report with its key numbers, or a shelf of reports, downloadable or behind an email gate.',
	file: 'resources/ResourcesReport.svelte',
	dims: {
		layout: ['cover', 'stats', 'library'],
		cover: ['pattern', 'photo', 'type'],
		gated: ['none', 'form'],
		pages: [false, true],
		side: ['end', 'start'],
		cards: ['solid', 'outline', 'soft', 'ghost'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { cover: 'White paper', stats: 'Annual report', library: 'Library' },
			hint: 'The cover beside what is inside, beside four key numbers, or four covers on a shelf.'
		},
		cover: {
			label: 'Cover',
			values: { pattern: 'Pattern', photo: 'Photo', type: 'Type' },
			hint: 'Token shapes, a photograph under a veil, or set type on the primary colour.'
		},
		gated: {
			label: 'Download',
			values: { none: 'Direct', form: 'Email gate' },
			hint: 'A download button, or an email field that sends the link.'
		},
		pages: {
			label: 'Printed pages',
			values: booleanValues,
			hint: 'Sheets fanned behind each cover.'
		},
		side: { label: 'Cover side', values: { end: 'End', start: 'Start' } },
		cards: {
			...cardsMeta,
			hint: 'The Card the cover stands in, and the key numbers and email gate; none stands the covers on the surface.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'library-shelf',
			text: 'A shelf downloads each report from its cover and has no side (canonical: direct, end)',
			test: (p) => p.layout !== 'library' || (p.gated === 'none' && p.side === 'end')
		},
		{
			id: 'tint-cards',
			text: 'Hairlines, outlines and soft fills vanish on a tint band: solid cards on tint, or a bare email gate',
			test: (p) =>
				p.tone !== 'tint' || p.cards === 'solid' || (p.cards === 'ghost' && p.layout !== 'stats')
		}
	]
};

export const sectionTypes = [resourcesGrid, resourcesReport];
