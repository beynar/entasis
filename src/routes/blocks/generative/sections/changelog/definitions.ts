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

const tagsMeta = {
	label: 'Change kinds',
	values: { chips: 'Chips', dots: 'Dots' },
	hint: 'New, improved and fixed as coloured chips, or a dot beside each label.'
};

export const changelogFeed: SectionType = {
	id: 'changelog-feed',
	category: 'changelog',
	title: 'Release feed',
	description:
		'Release notes in full, newest first: on a sticky version rail, down a timeline, beside an on-this-page index, or in one narrow column.',
	file: 'changelog/ChangelogFeed.svelte',
	dims: {
		layout: ['rail', 'timeline', 'aside', 'simple'],
		entries: [2, 3],
		media: ['shot', 'photo', 'none'],
		tags: ['chips', 'dots'],
		author: [true, false],
		capture: ['none', 'email'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				rail: 'Version rail',
				timeline: 'Timeline',
				aside: 'Index aside',
				simple: 'Column'
			},
			hint: 'Rail: the version holds a sticky start column. Index aside: links to each release on the end side.'
		},
		entries: { label: 'Releases' },
		media: {
			label: 'Media',
			values: { shot: 'Product', photo: 'Photo', none: 'None' },
			hint: 'A product moment built from components, or a photograph, under each summary.'
		},
		tags: tagsMeta,
		author: { label: 'Author', values: booleanValues, hint: 'Who shipped the release.' },
		capture: {
			label: 'Subscribe',
			values: { none: 'Link', email: 'Email capture' },
			hint: 'A link to the full changelog, or an email field (in the aside when there is one).'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'column-pictures',
			text: 'A photo band in the narrow column crops to a sliver: the column takes product moments or nothing',
			test: (p) => p.layout !== 'simple' || p.media !== 'photo'
		},
		{
			id: 'three-quiet',
			text: 'Three releases with pictures and authors make a very long band: three releases drop the author',
			test: (p) => p.entries === 2 || p.media === 'none' || p.author === false
		}
	]
};

export const changelogCards: SectionType = {
	id: 'changelog-cards',
	category: 'changelog',
	title: 'Release cards',
	description:
		'Recent releases as cards: a grid of two or three, the latest beside earlier ones, or one row per release.',
	file: 'changelog/ChangelogCards.svelte',
	dims: {
		layout: ['grid', 'featured', 'list'],
		columns: [3, 2],
		category: ['dots', 'chips'],
		media: ['none', 'shot'],
		stamp: ['version', 'date'],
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
			hint: 'Featured: the latest release on 7 columns beside three earlier ones.'
		},
		columns: { label: 'Columns', hint: 'Two columns show four releases; three show three.' },
		category: { ...tagsMeta, label: 'Categories' },
		media: {
			label: 'Media',
			values: { none: 'None', shot: 'Product' },
			hint: 'A product moment at the top of each card, or of the featured one.'
		},
		stamp: {
			label: 'Stamp',
			values: { version: 'Version', date: 'Date tile' },
			hint: 'What leads each card: the version chip, or a calendar tile.'
		},
		cards: {
			label: 'Cards',
			values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card each release sits in; only rows can go bare.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'columns-grid',
			text: 'Columns only apply to the grid (canonical: 3)',
			test: (p) => p.layout === 'grid' || p.columns === 3
		},
		{
			id: 'rows-no-media',
			text: 'A row lays its parts side by side: no room for a product moment (canonical: none)',
			test: (p) => p.layout !== 'list' || p.media === 'none'
		},
		{
			id: 'bare-rows',
			text: 'Only rows can go bare, ruled by hairlines; cards need a frame',
			test: (p) => p.cards !== 'ghost' || p.layout === 'list'
		},
		{
			id: 'tint-cards',
			text: 'Hairlines, outlines and soft fills vanish on a tint band: solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		}
	]
};

export const sectionTypes = [changelogFeed, changelogCards];
