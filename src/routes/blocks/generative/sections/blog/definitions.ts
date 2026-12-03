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

export const blogGrid: SectionType = {
	id: 'blog-grid',
	category: 'blog',
	title: 'Blog cards',
	description:
		'The latest posts as cards: an even grid of two to four, a lead post beside a list, a bento, or a carousel, with an optional desk filter.',
	file: 'blog/BlogGrid.svelte',
	dims: {
		layout: ['grid-3', 'grid-2', 'grid-4', 'featured', 'bento', 'carousel'],
		cover: ['photo', 'overlay', 'none'],
		header: ['link', 'tabs', 'select'],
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
			values: {
				'grid-2': 'Grid · 2',
				'grid-3': 'Grid · 3',
				'grid-4': 'Grid · 4',
				featured: 'Featured',
				bento: 'Bento',
				carousel: 'Carousel'
			},
			hint: 'Featured: a lead post on 7 columns beside three compact ones. Bento: a lead post holding two rows.'
		},
		cover: {
			label: 'Cover',
			values: { photo: 'Photo', overlay: 'Text on photo', none: 'None' },
			hint: 'Text on photo sets the post over its picture, on a veil of the section surface.'
		},
		header: {
			label: 'Heading control',
			values: { link: 'View all', tabs: 'Desk tabs', select: 'Desk menu' },
			hint: 'A link to the journal, or a filter by desk; every desk has enough posts to fill the layout.'
		},
		cards: {
			...cardsMeta,
			hint: 'The Card each post sits in; none sets the picture and text bare.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p) => ({
		columns: String(p.layout).startsWith('grid-') ? Number(String(p.layout).slice(5)) : 0
	}),
	rules: [
		...backdropRules,
		{
			id: 'overlay-own-tile',
			text: 'Text on a photo paints its own tile: no card around it (canonical: none)',
			test: (p) => p.cover !== 'overlay' || p.cards === 'ghost'
		},
		{
			id: 'bento-pictures',
			text: 'A bento is a mosaic of pictures: it needs covers',
			test: (p) => p.layout !== 'bento' || p.cover !== 'none'
		},
		{
			id: 'menu-start',
			text: 'A desk menu sits at the end of the heading row, so the heading reads flush start',
			test: (p) => p.header !== 'select' || p.align === 'start'
		},
		{
			id: 'narrow-overlay',
			text: 'Four columns are too narrow for text over a photo',
			test: (p) => p.layout !== 'grid-4' || p.cover !== 'overlay'
		},
		{
			id: 'bare-text-only',
			text: 'Without covers or cards a post is only text: keep it to an even grid or the featured list',
			test: (p) =>
				!(p.cover === 'none' && p.cards === 'ghost') ||
				p.layout === 'featured' ||
				String(p.layout).startsWith('grid-')
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: solid cards or none on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.cards === 'ghost'
		}
	]
};

export const blogList: SectionType = {
	id: 'blog-list',
	category: 'blog',
	title: 'Blog list',
	description:
		'Posts one per row — text rows on a date rail, rows with thumbnails, large alternating pictures, or an archive by year — with an optional desk or newsletter aside.',
	file: 'blog/BlogList.svelte',
	dims: {
		layout: ['rows', 'thumbs', 'media', 'archive'],
		count: [3, 4],
		excerpt: [true, false],
		alternate: [false, true],
		aside: ['none', 'topics', 'newsletter'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { rows: 'Rows', thumbs: 'Thumbnails', media: 'Pictures', archive: 'Archive' },
			hint: 'Rows put the date on a start rail; pictures give each post half the row; the archive groups titles by year.'
		},
		count: { label: 'Posts', hint: 'In an archive, the posts shown per year.' },
		excerpt: { label: 'Excerpt', values: booleanValues },
		alternate: {
			label: 'Alternate',
			values: booleanValues,
			hint: 'Pictures switch sides from one post to the next.'
		},
		aside: {
			label: 'Aside',
			values: { none: 'None', topics: 'Desks and tags', newsletter: 'Newsletter' },
			hint: 'A sticky panel on the last 4 columns.'
		},
		cards: { ...cardsMeta, hint: 'Each post in a Card, or bare rows ruled by hairlines.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'alternate-pictures',
			text: 'Only pictures alternate sides (canonical: off)',
			test: (p) => p.layout === 'media' || p.alternate === false
		},
		{
			id: 'archive-titles',
			text: 'An archive lists titles only (canonical: no excerpt)',
			test: (p) => p.layout !== 'archive' || p.excerpt === false
		},
		{
			id: 'pictures-excerpt',
			text: 'A picture beside a bare title leaves the row empty: pictures keep their excerpt',
			test: (p) => p.layout !== 'media' || p.excerpt === true
		},
		{
			id: 'pictures-room',
			text: 'Half-row pictures beside an aside get cramped: three posts at most',
			test: (p) => p.layout !== 'media' || p.aside === 'none' || p.count === 3
		},
		{
			id: 'tint-cards',
			text: 'Hairlines, outlines and soft fills vanish on a tint band: solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		}
	]
};

export const sectionTypes = [blogGrid, blogList];
