import {
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { SectionType } from '../../engine/types.js';

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card each project sits in when its caption runs below the cover.'
};

export const projectsGrid: SectionType = {
	id: 'projects-grid',
	category: 'projects',
	title: 'Projects grid',
	description:
		'Selected work as covers with their story: an even grid, a staggered pair of columns, a masonry wall, or a carousel, filterable by kind.',
	file: 'projects/ProjectsGrid.svelte',
	dims: {
		layout: ['grid', 'staggered', 'masonry', 'carousel'],
		columns: [3, 2],
		caption: ['below', 'overlay', 'hover'],
		meta: ['year', 'kind', 'tags'],
		filter: ['none', 'pills'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				grid: 'Grid',
				staggered: 'Staggered',
				masonry: 'Masonry',
				carousel: 'Carousel'
			},
			hint: 'Staggered: two columns, the second set lower. Carousel: the columns lever sets the covers in view.'
		},
		columns: { label: 'Columns' },
		caption: {
			label: 'Caption',
			values: { below: 'Below', overlay: 'On the cover', hover: 'On hover' },
			hint: 'Over the cover, the caption sits on a panel of the section surface.'
		},
		meta: {
			label: 'Details',
			values: { year: 'Year', kind: 'Kind', tags: 'Tags' },
			hint: 'What follows the client name: the year or the kind of project; tags add chips.'
		},
		filter: {
			label: 'Filter',
			values: { none: 'None', pills: 'Pills' },
			hint: 'Pills narrow the work to launches, rollouts, programmes or redesigns.'
		},
		cards: cardsMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'staggered-pair',
			text: 'A stagger offsets the second of two columns (canonical: 2)',
			test: (p) => p.layout !== 'staggered' || p.columns === 2
		},
		{
			id: 'cards-caption-below',
			text: 'A card holds a cover with its story below; a caption on the cover sits bare (canonical: none)',
			test: (p) => p.caption === 'below' || p.cards === 'ghost'
		},
		{
			id: 'carousel-no-filter',
			text: 'A carousel already pages through the work: it is not filtered',
			test: (p) => p.layout !== 'carousel' || p.filter === 'none'
		},
		{
			id: 'tags-room',
			text: 'Tags need the room of a caption below the cover',
			test: (p) => p.meta !== 'tags' || p.caption === 'below'
		},
		{
			id: 'masonry-caption',
			text: 'Masonry covers change height every row: a caption bar on each would ripple, so masonry captions sit below or on hover',
			test: (p) => p.layout !== 'masonry' || p.caption !== 'overlay'
		},
		{
			id: 'backdrop-behind-covers',
			text: 'A pattern behind a wall of covers shows only in the gutters: lines fade from the top, glows stay soft',
			test: (p) =>
				p.backdrop === 'none' ||
				p.backdrop === 'glow' ||
				p.backdrop === 'mesh' ||
				p.fade === 'top' ||
				p.fade === 'corner'
		}
	]
};

export const projectsIndex: SectionType = {
	id: 'projects-index',
	category: 'projects',
	title: 'Projects index',
	description:
		'Selected work as a typographic index: ruled rows, numbered rows, rows that open into the story, or an editorial list of large titles, with covers that appear on hover.',
	file: 'projects/ProjectsIndex.svelte',
	dims: {
		layout: ['rows', 'numbered', 'expandable', 'editorial'],
		preview: ['hover', 'thumb', 'none'],
		columns: [3, 2, 4],
		count: [6, 4],
		intro: ['top', 'side'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				rows: 'Rows',
				numbered: 'Numbered',
				expandable: 'Expandable',
				editorial: 'Editorial'
			},
			hint: 'Expandable rows open into the summary, result and tags; editorial sets each title large.'
		},
		preview: {
			label: 'Preview',
			values: { hover: 'On hover', thumb: 'Thumbnail', none: 'None' },
			hint: 'On hover: the cover follows the pointer. Thumbnail: a small cover in the row, or a large one when it opens.'
		},
		columns: {
			label: 'Columns',
			hint: 'Data columns beside the title: year; client and year; client, kind and year.'
		},
		count: { label: 'Projects' },
		intro: {
			label: 'Intro',
			values: { top: 'Above', side: 'Beside' },
			hint: 'Beside: the heading holds still at the start while the index scrolls.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'expandable-no-hover',
			text: 'An opening row shows its cover inside it: a thumbnail or none, never a floating preview',
			test: (p) => p.layout !== 'expandable' || p.preview !== 'hover'
		},
		{
			id: 'editorial-hover',
			text: 'Editorial titles run large: covers float on hover or stay away, never squeezed into the row',
			test: (p) => p.layout !== 'editorial' || p.preview !== 'thumb'
		},
		{
			id: 'side-columns',
			text: 'Beside a held heading the index has eight columns: at most client and year',
			test: (p) => p.intro !== 'side' || Number(p.columns) <= 3
		},
		{
			id: 'editorial-columns',
			text: 'Large editorial titles leave room for two data columns at most',
			test: (p) => p.layout !== 'editorial' || Number(p.columns) <= 3
		},
		{
			id: 'side-headline',
			text: 'A heading held in four columns stays at H3',
			test: (p) => p.intro !== 'side' || p.headline === 'h3'
		}
	]
};

export const sectionTypes = [projectsGrid, projectsIndex];
