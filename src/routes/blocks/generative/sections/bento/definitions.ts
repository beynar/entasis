import {
	alignMeta,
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
	hint: 'The Card variant every item shares.'
};

export const bentoProduct: SectionType = {
	id: 'bento-product',
	category: 'bento',
	title: 'Product bento',
	description:
		'A bento of living product vignettes — a trend, an integrations orbit, presence, a command bar, milestones, a digest — with photo and number tiles mixed in, and one tile inverted.',
	file: 'bento/BentoProduct.svelte',
	dims: {
		arrangement: ['mosaic', 'spotlight', 'pairs', 'wide-narrow', 'six'],
		tiles: ['ui', 'mixed'],
		captions: ['bottom', 'top', 'inverted'],
		header: ['top', 'split', 'none'],
		cards: ['outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		arrangement: {
			label: 'Arrangement',
			values: {
				mosaic: 'Mosaic',
				spotlight: 'Spotlight',
				pairs: 'Pairs',
				'wide-narrow': 'Wide and narrow',
				six: 'Six even'
			},
			hint: 'Mosaic: a wide tile over three. Spotlight: a 2 × 2 lead among five. Pairs: wide and narrow rows, crossed. Wide and narrow: a tall lead beside two, over a full-width strip.'
		},
		tiles: {
			label: 'Tiles',
			values: { ui: 'Product only', mixed: 'Mixed' },
			hint: 'Mixed trades two vignettes for a photograph and a headline number.'
		},
		captions: {
			label: 'Captions',
			values: { bottom: 'Below', top: 'Above', inverted: 'Inverted lead' },
			hint: 'Where each tile’s title sits; inverted sets them below and flips the first tile to the opposite scheme.'
		},
		header: {
			label: 'Heading',
			values: { top: 'Above', split: 'Split', none: 'None' },
			hint: 'Split: the heading on the start side, its copy flush with the bento’s end edge. None: the bento follows a section that already introduced it.'
		},
		cards: { ...cardsMeta, hint: 'The Card variant every tile shares.' },
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	aliases: {
		'feature-showcase': (p) => ({
			arrangement: p.arrangement,
			tiles: 'ui',
			captions: p.captions,
			header: p.header,
			cards: p.cards,
			align: p.align,
			headline: p.headline,
			tone: p.tone,
			density: p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'heading-start',
			text: 'A split heading, or none, reads flush start (canonical)',
			test: (p) => p.header === 'top' || p.align === 'start'
		},
		{
			id: 'no-heading-canonical',
			text: 'Without a heading the headline step does not apply (canonical: H2)',
			test: (p) => p.header !== 'none' || p.headline === 'h2'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: solid tiles on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'muted-soft',
			text: 'A soft tile on a muted band is two greys apart: outline or solid tiles on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'inverse-inverted',
			text: 'An inverted tile on an inverse band flips back to the page’s own scheme and reads as a hole: never on inverse',
			test: (p) => p.tone !== 'inverse' || p.captions !== 'inverted'
		},
		...backdropRules
	]
};

export const bentoMedia: SectionType = {
	id: 'bento-media',
	category: 'bento',
	title: 'Photo bento',
	description:
		'A photo-led bento — collage, asymmetric, staggered, four across, a panorama or a mosaic — with captions or hover stories, and a number or a quote among the pictures.',
	file: 'bento/BentoMedia.svelte',
	dims: {
		arrangement: ['collage', 'asymmetric', 'staggered', 'four', 'panorama', 'mosaic'],
		tiles: ['photo', 'photo-stat', 'photo-quote'],
		overlay: ['none', 'caption', 'hover'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		arrangement: {
			label: 'Arrangement',
			values: {
				collage: 'Collage',
				asymmetric: 'Asymmetric',
				staggered: 'Staggered',
				four: 'Four across',
				panorama: 'Panorama',
				mosaic: 'Mosaic'
			},
			hint: 'Collage: one large picture beside four. Staggered: three columns of offset heights. Panorama: a wide picture over three.'
		},
		tiles: {
			label: 'Tiles',
			values: { photo: 'Photos', 'photo-stat': 'Photos + number', 'photo-quote': 'Photos + quote' },
			hint: 'One cell can trade its picture for a headline number or a short quote.'
		},
		overlay: {
			label: 'Overlay',
			values: { none: 'None', caption: 'Caption', hover: 'Hover story' },
			hint: 'A caption on each picture, or one that rises on hover or focus over a link.'
		},
		cards: {
			...cardsMeta,
			hint: 'The mat around each picture: none, a ring, a soft fill, or a raised print.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'tint-mats',
			text: 'Outline rings and soft mats match a tint band and vanish: bare or solid mats on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'stat-on-tint',
			text: 'A primary number tile on a tint band is the same hue twice: photos or a quote on tint',
			test: (p) => p.tone !== 'tint' || p.tiles !== 'photo-stat'
		},
		{
			id: 'four-compact',
			text: 'Four tall pictures need air around them: never at compact density',
			test: (p) => p.arrangement !== 'four' || p.density !== 'compact'
		},
		...backdropRules
	]
};

export const sectionTypes = [bentoProduct, bentoMedia];
