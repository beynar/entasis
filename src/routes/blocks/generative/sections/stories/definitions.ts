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
import type { Rule, SectionType } from '../../engine/types.js';

/** Hairline rows and grid or dot lines fight each other: ruled editorial work sits on a glow, a mesh or nothing. */
const ruledBackdrop = (applies: (p: Record<string, unknown>) => boolean): Rule => ({
	id: 'ruled-backdrop',
	text: 'Hairline rules over grid or dot lines read as noise: ruled stories sit over a glow, a mesh or no backdrop',
	test: (p) => !applies(p) || (p.backdrop !== 'grid' && p.backdrop !== 'dots')
});

export const storiesPicks: SectionType = {
	id: 'stories-picks',
	category: 'stories',
	title: 'Editor’s picks',
	description:
		'A journal front page: a lead story with a large photo, kicker, serif title, standfirst and byline beside a numbered list, over a row of tiles, or flanked by newspaper columns; or a plain row of picks. An issue line heads it.',
	file: 'stories/StoriesPicks.svelte',
	dims: {
		layout: ['lead-list', 'lead-grid', 'row', 'columns'],
		count: [3, 4],
		marker: ['thumb', 'number', 'none'],
		byline: [true, false],
		rules: [true, false],
		header: ['ruled', 'stacked'],
		align: ['start', 'center'],
		headline: ['h1', 'h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				'lead-list': 'Lead + list',
				'lead-grid': 'Lead + tiles',
				row: 'Row',
				columns: 'Columns'
			},
			hint: 'Lead + list: the lead story beside a list. Lead + tiles: the lead spread wide over a row. Columns: the lead between two newspaper columns.'
		},
		count: {
			label: 'Picks',
			hint: 'Stories besides the lead; a row holds this many in all.'
		},
		marker: {
			label: 'Marker',
			values: { thumb: 'Thumbnail', number: 'Number', none: 'None' },
			hint: 'What leads each pick: a photo, a large serif numeral, or the kicker alone.'
		},
		byline: {
			label: 'Byline',
			values: booleanValues,
			hint: 'On: the author’s portrait and name. Off: reading time and date in mono.'
		},
		rules: {
			label: 'Rules',
			values: booleanValues,
			hint: 'Hairlines between list rows, above tiles and between columns.'
		},
		header: {
			label: 'Header',
			values: { ruled: 'Ruled bar', stacked: 'Stacked' },
			hint: 'Ruled bar: issue line, title and link over a hairline. Stacked: with a standfirst.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'bare-picks-ruled',
			text: 'Picks with neither a thumbnail nor a number are held together by hairlines',
			test: (p) => p.marker !== 'none' || p.rules === true
		},
		{
			id: 'columns-start',
			text: 'Columns read like a front page: their header stays flush left',
			test: (p) => p.layout !== 'columns' || p.align === 'start'
		},
		{
			id: 'lead-headline',
			text: 'A lead story is the dominant element: over it the section heading steps down to H2 or H3',
			test: (p) => p.layout === 'row' || p.headline !== 'h1' || p.header === 'ruled'
		},
		{
			id: 'row-headline',
			text: 'Without a lead the heading carries the section: a row of picks opens on H1 or H2',
			test: (p) => p.layout !== 'row' || p.headline !== 'h3'
		},
		{
			id: 'row-photos',
			text: 'A row of four text-only picks reads as an empty band: four picks in a row need thumbnails',
			test: (p) => p.layout !== 'row' || p.count === 3 || p.marker === 'thumb'
		},
		ruledBackdrop((p) => p.rules === true || p.header === 'ruled'),
		...backdropRules
	]
};

export const storiesIndex: SectionType = {
	id: 'stories-index',
	category: 'stories',
	title: 'Story index',
	description:
		'A ruled index: topics set large with superscript counts and their recent titles, an honours table with mono years, or the archive of issues grouped by year. A photo can rise on hover or follow the row in a panel.',
	file: 'stories/StoriesIndex.svelte',
	dims: {
		kind: ['topics', 'honours', 'archive'],
		rows: [4, 5, 6],
		columns: [3, 2],
		preview: ['none', 'hover', 'side'],
		header: ['top', 'side'],
		summary: [true, false],
		align: ['start', 'center'],
		headline: ['h1', 'h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		kind: {
			label: 'Kind',
			values: { topics: 'Topics', honours: 'Honours', archive: 'Archive' },
			hint: 'Topics with counts and recent titles, an honours table by year, or past issues grouped by year.'
		},
		rows: { label: 'Rows' },
		columns: {
			label: 'Columns',
			values: { 3: 'Full', 2: 'Short' },
			hint: 'Full adds the third column: recent titles, the issuer, or the editor.'
		},
		preview: {
			label: 'Preview',
			values: { none: 'None', hover: 'On hover', side: 'Beside' },
			hint: 'On hover: a photo rises in the row. Beside: a panel follows the row you point at or tab to.'
		},
		header: {
			label: 'Header',
			values: { top: 'Above', side: 'Beside, sticky' },
			hint: 'Beside: the heading keeps four columns and holds still while the index scrolls.'
		},
		summary: {
			label: 'Summary',
			values: booleanValues,
			hint: 'Totals set as large numerals in the header.'
		},
		align: alignMeta,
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
			id: 'panel-columns',
			text: 'Beside a preview panel the index keeps two columns',
			test: (p) => p.preview !== 'side' || p.columns === 2
		},
		{
			id: 'side-start',
			text: 'A heading beside the index stays flush left',
			test: (p) => p.header !== 'side' || p.align === 'start'
		},
		{
			id: 'side-headline',
			text: 'Beside the index the heading keeps four columns: H2 or H3',
			test: (p) => p.header !== 'side' || p.headline !== 'h1'
		},
		{
			id: 'topics-headline',
			text: 'Topic names are set large already: over them the heading steps down to H2 or H3',
			test: (p) => p.kind !== 'topics' || p.headline !== 'h1'
		},
		{
			id: 'hover-room',
			text: 'A photo rising in the row needs the row’s full width: a sticky header leaves too little',
			test: (p) => p.preview !== 'hover' || p.header === 'top' || p.columns === 2
		},
		{
			id: 'ruled-backdrop',
			text: 'Grid or dot lines must stay clear of the hairline rows: behind an index they fade out from the top corner, over a heading above',
			test: (p) =>
				(p.backdrop !== 'grid' && p.backdrop !== 'dots') ||
				(p.fade === 'corner' && p.header === 'top')
		},
		...backdropRules
	]
};

export const sectionTypes = [storiesPicks, storiesIndex];
