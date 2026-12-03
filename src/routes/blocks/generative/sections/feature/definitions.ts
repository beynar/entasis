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

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card variant every item shares; a list or rows sit in one card.'
};

const sideLayouts = ['grid-side', 'list-side'];
const ruledLayouts = ['list', 'list-side', 'rows'];

export const featureGrid: SectionType = {
	id: 'feature-grid',
	category: 'feature',
	title: 'Feature grid',
	description:
		'Features as a grid of cards, a ruled list, wide rows, or a carousel — with icons, numbers, photos or links, under or beside the heading.',
	file: 'feature/FeatureGrid.svelte',
	dims: {
		// The layout fixes the item count and the heading's place, so the grid never leaves a hole.
		layout: [
			'grid',
			'grid-3',
			'grid-4',
			'grid-8',
			'grid-side',
			'list',
			'list-side',
			'rows',
			'carousel'
		],
		item: ['tile', 'ring', 'plain', 'number', 'image', 'overlay', 'text'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['compact', 'normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				grid: 'Grid · 3 × 2',
				'grid-3': 'Grid · 3',
				'grid-4': 'Grid · 4',
				'grid-8': 'Grid · 4 × 2',
				'grid-side': 'Grid beside heading',
				list: 'List · 2 columns',
				'list-side': 'List beside heading',
				rows: 'Rows',
				carousel: 'Carousel'
			},
			hint: 'Beside-heading layouts hold the heading still on one side; rows spread title and copy across the width.'
		},
		item: {
			label: 'Item',
			values: {
				tile: 'Icon tile',
				ring: 'Icon ring',
				plain: 'Icon',
				number: 'Number',
				image: 'Photo + link',
				overlay: 'Photo overlay',
				text: 'Text + link'
			},
			hint: 'What leads each feature: an icon, a numeral, a photo, or copy with a learn-more link.'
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
			id: 'overlay-grid',
			text: 'A photo overlay is a picture tile: it sits in a grid or a carousel, never in a ruled list',
			test: (p) => p.item !== 'overlay' || !ruledLayouts.includes(String(p.layout))
		},
		{
			id: 'photo-count',
			text: 'Eight photos crowd one band: a photo grid holds six at most (a carousel shows three at a time)',
			test: (p) => (p.item !== 'image' && p.item !== 'overlay') || p.layout !== 'grid-8'
		},
		{
			id: 'side-start',
			text: 'Beside a heading, in a list, or in rows, features read flush start (canonical)',
			test: (p) =>
				p.align === 'start' ||
				(!sideLayouts.includes(String(p.layout)) && !ruledLayouts.includes(String(p.layout)))
		},
		{
			id: 'centered-anchor',
			text: 'Centred features need a marker or a picture to anchor them, not text alone',
			test: (p) => p.align !== 'center' || p.item !== 'text'
		},
		{
			id: 'tint-contrast',
			text: 'On a tint, soft fills, outline rings and row rules vanish: solid cards or none, and lists or rows sit in a solid card',
			test: (p) =>
				p.tone !== 'tint' ||
				p.cards === 'solid' ||
				(p.cards === 'ghost' && !ruledLayouts.includes(String(p.layout)))
		},
		{
			id: 'four-across-tile',
			text: 'Four across is tight: a tile or ring marker and a card double the chrome, so four-across tiles sit bare',
			test: (p) =>
				!(p.layout === 'grid-4' || p.layout === 'grid-8') ||
				(p.item !== 'tile' && p.item !== 'ring') ||
				p.cards === 'ghost'
		},
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart, and primary ink fails on it: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'carousel-slides',
			text: 'A slide needs an edge to read as one: bare carousel slides are photos, never icons or text alone',
			test: (p) =>
				p.layout !== 'carousel' || p.cards !== 'ghost' || p.item === 'image' || p.item === 'overlay'
		},
		{
			id: 'compact-photos',
			text: 'Photo overlays need air around them: never at compact density',
			test: (p) => p.item !== 'overlay' || p.density !== 'compact'
		},
		...backdropRules
	]
};

export const featureSplit: SectionType = {
	id: 'feature-split',
	category: 'feature',
	title: 'Feature spotlight',
	description:
		'Media beside features — a list, tabs or an accordion that swap the picture — alternating rows, two photos, or a tour video over columns.',
	file: 'feature/FeatureSplit.svelte',
	dims: {
		layout: ['split', 'tabs', 'accordion', 'rows', 'dual', 'video'],
		textCols: [5, 6, 7],
		mediaSide: ['start', 'end'],
		media: ['product', 'photo', 'pattern'],
		list: ['checks', 'numbered', 'none'],
		headline: ['h2', 'h3'],
		eyebrow: [true, false],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				split: 'List beside media',
				tabs: 'Tabs swap media',
				accordion: 'Accordion swaps media',
				rows: 'Alternating rows',
				dual: 'Two photos',
				video: 'Tour video'
			},
			hint: 'Rows give each feature its own picture, alternating sides; the video sets a playable tour over feature columns.'
		},
		textCols: { label: 'Text columns', hint: 'Media takes the remaining columns of 12.' },
		mediaSide: {
			label: 'Media side',
			values: { start: 'Start', end: 'End' },
			hint: 'In rows, the side of the first picture.'
		},
		media: {
			label: 'Media',
			values: { product: 'Product', photo: 'Photo', pattern: 'Pattern' }
		},
		list: {
			label: 'List',
			values: { checks: 'Checks', numbered: 'Numbered', none: 'None' },
			hint: 'How the features are marked; none leaves the copy and two actions.'
		},
		headline: headlineMeta,
		eyebrow: { label: 'Eyebrow', values: booleanValues },
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => {
		const full = p.layout === 'video';
		return {
			mediaCols: full ? 12 : 12 - Number(p.textCols),
			// The lever as set; the page reads `mediaSide`, which a video or rows layout has none of.
			sideLever: p.mediaSide,
			mediaSide: full || p.layout === 'rows' ? 'none' : p.mediaSide
		};
	},
	rules: [
		{
			id: 'product-room',
			text: 'A product mock beside a list needs at least 6 media columns',
			test: (p) => p.layout !== 'split' || p.media !== 'product' || Number(p.mediaCols) >= 6
		},
		{
			id: 'h2-room',
			text: 'An H2 beside media needs a text column of at least 6 of 12 (rows and the video set the heading full width)',
			test: (p) =>
				p.headline !== 'h2' ||
				p.layout === 'rows' ||
				p.layout === 'video' ||
				Number(p.textCols) >= 6
		},
		{
			id: 'tint-rules',
			text: 'Accordion rules vanish on a tint: a list, tabs or rows there',
			test: (p) => p.tone !== 'tint' || p.layout !== 'accordion'
		},
		{
			id: 'swap-media',
			text: 'Tabs and alternating rows show one picture per feature: photos or product vignettes, never the one pattern',
			test: (p) => (p.layout !== 'tabs' && p.layout !== 'rows') || p.media !== 'pattern'
		},
		{
			id: 'list-replaced',
			text: 'Tabs and the accordion are the list (canonical: none)',
			test: (p) => (p.layout !== 'tabs' && p.layout !== 'accordion') || p.list === 'none'
		},
		{
			id: 'photo-layouts',
			text: 'Two photos and the tour video are photographs (canonical: photo)',
			test: (p) => (p.layout !== 'dual' && p.layout !== 'video') || p.media === 'photo'
		},
		{
			id: 'dual-room',
			text: 'Two photos side by side need at least 6 media columns',
			test: (p) => p.layout !== 'dual' || Number(p.mediaCols) >= 6
		},
		{
			id: 'video-canonical',
			text: 'The video spans the full width: text columns and media side do not apply (canonical: 6, end)',
			test: (p) => p.layout !== 'video' || (p.textCols === 6 && p.sideLever === 'end')
		},
		{
			id: 'video-columns',
			text: 'Under the video, four bare actions would compete with the play button: the columns list features',
			test: (p) => p.layout !== 'video' || p.list !== 'none'
		},
		...backdropRules
	]
};

export const sectionTypes = [featureGrid, featureSplit];
