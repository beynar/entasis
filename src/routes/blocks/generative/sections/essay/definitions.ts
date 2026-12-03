import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	booleanValues,
	densityMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

const headlineSteps = {
	label: 'Headline',
	values: { h2: 'H2', h3: 'H3' },
	hint: 'The essay heading’s step of the type scale; row titles sit two steps below (one in a display serif).'
};

export const essayRows: SectionType = {
	id: 'essay-rows',
	category: 'essay',
	title: 'Photo essay rows',
	description:
		'Photographs in rows, each beside a numbered kicker, a title and a short paragraph: alternating sides or keeping one, as halves, as offset spreads, or bleeding to the section’s edge.',
	file: 'essay/EssayRows.svelte',
	dims: {
		layout: ['halves', 'offset', 'bleed'],
		count: [3, 2, 4],
		flow: ['zigzag', 'start', 'end'],
		ratio: ['landscape', 'portrait', 'square'],
		caption: ['none', 'credit', 'folio'],
		rules: [false, true],
		intro: ['top', 'side'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { halves: 'Halves', offset: 'Offset spread', bleed: 'Bleed to edge' },
			hint: 'Offset: the photograph takes most of the row and the text drops to its foot.'
		},
		count: { label: 'Rows' },
		flow: {
			label: 'Photo side',
			values: { zigzag: 'Alternate', start: 'Always start', end: 'Always end' }
		},
		ratio: {
			label: 'Photo ratio',
			values: { landscape: 'Landscape', portrait: 'Portrait', square: 'Square' }
		},
		caption: {
			label: 'Caption',
			values: { none: 'None', credit: 'Figure credit', folio: 'Folio (01 / 04)' }
		},
		rules: { label: 'Rules between rows', values: booleanValues },
		intro: {
			label: 'Heading',
			values: { top: 'Above', side: 'Side column' }
		},
		headline: headlineSteps,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// Rows that alternate have no single media side; a one-sided essay reports its side.
	derive: (p: Params) => ({ mediaSide: p.flow === 'zigzag' ? 'none' : p.flow }),
	rules: [
		{
			id: 'bleed-no-backdrop',
			text: 'Bleed rows are full-bleed photographs: no pattern behind them',
			test: (p) => p.layout !== 'bleed' || p.backdrop === 'none'
		},
		{
			id: 'bleed-heading-above',
			text: 'Bleed rows run edge to edge, so the heading sits above them, not in a side column',
			test: (p) => p.layout !== 'bleed' || p.intro === 'top'
		},
		{
			id: 'bleed-no-rules',
			text: 'Bleed rows meet edge to edge: there is no gap for a rule (canonical: Off)',
			test: (p) => p.layout !== 'bleed' || p.rules === false
		},
		{
			id: 'tall-rows',
			text: 'Portrait photographs make tall rows: at most three of them, and not at the full half of a bleed',
			test: (p) => p.ratio !== 'portrait' || (Number(p.count) <= 3 && p.layout !== 'bleed')
		},
		{
			id: 'side-narrow-offset',
			text: 'Beside a side heading the rows have eight columns: an offset spread needs the full measure',
			test: (p) => p.intro !== 'side' || p.layout !== 'offset'
		},
		...backdropRules
	]
};

export const essayMosaic: SectionType = {
	id: 'essay-mosaic',
	category: 'essay',
	title: 'Photo essay mosaic',
	description:
		'A captioned mosaic: a heading block above the photographs or beside them, the photographs placed as a lookbook, a feature spread, staggered columns, a contact strip or diptychs, with captions, a numbered legend, credits and a folio.',
	file: 'essay/EssayMosaic.svelte',
	dims: {
		arrangement: ['gallery', 'feature', 'columns', 'strip', 'pairs'],
		count: [5, 4, 6],
		caption: ['below', 'index', 'overlay'],
		intro: ['top', 'side'],
		headline: ['h2', 'h3'],
		align: ['start', 'center'],
		credits: [true, false],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'comfortable', 'compact'],
		...backdropDims
	},
	meta: {
		arrangement: {
			label: 'Arrangement',
			values: {
				gallery: 'Lookbook',
				feature: 'Feature spread',
				columns: 'Staggered columns',
				strip: 'Contact strip',
				pairs: 'Diptychs'
			}
		},
		count: { label: 'Photos' },
		caption: {
			label: 'Captions',
			values: { below: 'Below', index: 'Numbered legend', overlay: 'Over the photo' }
		},
		intro: { label: 'Heading', values: { top: 'Above', side: 'Side column' } },
		headline: { ...headlineSteps, hint: 'The essay heading’s step of the type scale.' },
		align: alignMeta,
		credits: { label: 'Credits', values: booleanValues },
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'side-start',
			text: 'A side heading reads from its edge (canonical: Start)',
			test: (p) => p.intro !== 'side' || p.align === 'start'
		},
		{
			id: 'strip-full-width',
			text: 'A contact strip needs the full measure: its heading sits above it',
			test: (p) => p.arrangement !== 'strip' || p.intro === 'top'
		},
		{
			id: 'overlay-room',
			text: 'Captions over a photograph need wide frames: not on a contact strip, nor on six frames beside a side heading',
			test: (p) =>
				p.caption !== 'overlay' ||
				(p.arrangement !== 'strip' && (p.intro === 'top' || Number(p.count) < 6))
		},
		{
			id: 'side-feature-captions',
			text: 'Beside a side heading the feature spread’s small frames are short: captions go in the legend or over the photo',
			test: (p) => p.intro !== 'side' || p.arrangement !== 'feature' || p.caption !== 'below'
		},
		{
			id: 'compact-mosaic',
			text: 'A compact band holds a short mosaic: four or five photographs',
			test: (p) => p.density !== 'compact' || Number(p.count) <= 5
		},
		...backdropRules
	]
};

export const sectionTypes = [essayRows, essayMosaic];
