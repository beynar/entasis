import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	headlineFitsColumn,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';
import { splitSpans } from './spans.js';

export const heroSplit: SectionType = {
	id: 'hero-split',
	category: 'hero',
	title: 'Split hero',
	description:
		'Headline and actions beside media, over it in a raised panel, above it, or sharing one inset panel. Media runs from a product board, a browser window, a dashboard or a phone to photographs, a collage of loose cards, the integration hub, or the sign-up form.',
	file: 'hero/HeroSplit.svelte',
	dims: {
		layout: ['split', 'overlap', 'stacked', 'inset'],
		mediaSide: ['end', 'start'],
		media: [
			'product',
			'window',
			'photo',
			'scenery',
			'abstract',
			'collage',
			'phone',
			'data-viz',
			'form',
			'integrations'
		],
		eyebrow: ['chip', 'link', 'none'],
		proof: ['none', 'social', 'logos'],
		headline: ['h1', 'h2'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { split: 'Split', overlap: 'Overlap', stacked: 'Stacked', inset: 'Inset panel' },
			hint: 'Text beside the media, in a panel overlapping a picture, above wide media, or both inside one panel.'
		},
		mediaSide: { label: 'Media side', values: { start: 'Start', end: 'End' } },
		media: {
			label: 'Media',
			values: {
				product: 'Product board',
				window: 'Browser window',
				photo: 'Photo',
				scenery: 'Landscape',
				abstract: 'Artwork + product',
				collage: 'Collage',
				phone: 'Phone',
				'data-viz': 'Dashboard',
				form: 'Sign-up form',
				integrations: 'Integration hub'
			},
			hint: 'Collage: loose cards stacked beside the copy, or fanned under it when stacked.'
		},
		eyebrow: {
			label: 'Eyebrow',
			values: { chip: 'Chip', link: 'Announcement', none: 'None' },
			hint: 'Announcement: a pill linking to the release notes.'
		},
		proof: {
			label: 'Proof',
			values: { none: 'None', social: 'Avatars + rating', logos: 'Logos' }
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		...splitSpans(p),
		// Stacked media has no side, so the alternate-media page rule skips it. Only the canonical
		// lever position resolves to none; `stacked-no-side` rejects the other one.
		...(p.layout === 'stacked' && p.mediaSide === 'end' ? { mediaSide: 'none' } : {})
	}),
	rules: [
		headlineFitsColumn('textCols', 6),
		{
			id: 'stacked-no-side',
			text: 'Stacked media sits under the text and has no side (canonical: End)',
			test: (p) => p.layout !== 'stacked' || p.mediaSide === 'none'
		},
		{
			id: 'overlap-picture',
			text: 'An overlapping panel covers part of the media: it lies over a photograph, never a product, a form or a hub',
			test: (p) => p.layout !== 'overlap' || p.media === 'photo' || p.media === 'scenery'
		},
		{
			id: 'stacked-wide',
			text: 'Stacked media runs the full width: a phone, a form or the hub would float in it',
			test: (p) =>
				p.layout !== 'stacked' ||
				(p.media !== 'phone' && p.media !== 'form' && p.media !== 'integrations')
		},
		{
			id: 'inset-own-surface',
			text: 'The inset panel is its own surface: no backdrop behind it',
			test: (p) => p.layout !== 'inset' || p.backdrop === 'none'
		},
		{
			id: 'form-proof',
			text: 'Beside a sign-up form the copy keeps one call to action: the form, with proof under it rather than an announcement above',
			test: (p) => p.media !== 'form' || p.eyebrow !== 'link'
		},
		...backdropRules
	],
	aliases: {
		'hero-collage': (p: Params): Params => ({
			layout: p.arrangement === 'fan' ? 'stacked' : 'split',
			mediaSide: 'end',
			media: 'collage',
			eyebrow: p.eyebrow === false ? 'none' : 'chip',
			proof: 'none',
			headline: p.headline === 'h2' ? 'h2' : 'h1',
			tone: p.tone ?? 'plain',
			density: p.density ?? 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	}
};

export const heroCentered: SectionType = {
	id: 'hero-centered',
	category: 'hero',
	title: 'Stacked hero',
	description:
		'The headline as the statement: a heading column or display type set line by line, with a product, a photograph, a strip of prints or a moving reel beneath it, or a photograph behind it, framed or across the whole section.',
	file: 'hero/HeroCentered.svelte',
	dims: {
		layout: ['stacked', 'background', 'fullscreen'],
		type: ['standard', 'impact', 'fade', 'beats', 'kinetic', 'inline'],
		media: ['none', 'product', 'photo', 'strip', 'reel'],
		align: ['center', 'start'],
		action: ['buttons', 'email'],
		meta: ['none', 'stats', 'avatars', 'logos'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				stacked: 'Media below',
				background: 'Framed photo behind',
				fullscreen: 'Full-bleed photo'
			},
			hint: 'Behind the text, a photograph sits under a veil of the section tone.'
		},
		type: {
			label: 'Type',
			values: {
				standard: 'Heading',
				impact: 'Display, accent line',
				fade: 'Display, receding line',
				beats: 'Three beats',
				kinetic: 'Changing word',
				inline: 'Pictures in the words'
			},
			hint: 'Display type spans the whole grid, set line by line at the theme’s largest steps.'
		},
		media: {
			label: 'Media',
			values: {
				none: 'None',
				product: 'Product window',
				photo: 'Photo',
				strip: 'Photo strip',
				reel: 'Moving reel'
			},
			hint: 'Below the copy. Behind it, the media is the photograph.'
		},
		align: alignMeta,
		action: { label: 'Action', values: { buttons: 'Buttons', email: 'Email capture' } },
		meta: {
			label: 'Proof',
			values: { none: 'None', stats: 'Stats', avatars: 'Avatars', logos: 'Logos' }
		},
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// The hero renders the page's h1, whatever its type.
	derive: () => ({ headline: 'h1' }),
	rules: [
		{
			id: 'behind-photo',
			text: 'Text laid over media needs a quiet picture: behind the copy the media is a photograph (canonical: Photo)',
			test: (p) => p.layout === 'stacked' || p.media === 'photo'
		},
		{
			id: 'behind-no-backdrop',
			text: 'A photograph behind the copy is the backdrop: no pattern on top of it',
			test: (p) => p.layout === 'stacked' || p.backdrop === 'none'
		},
		{
			id: 'inline-stacked',
			text: 'Pictures set in the words need a plain surface: over a photograph they blur into it',
			test: (p) => p.type !== 'inline' || p.layout === 'stacked'
		},
		{
			id: 'reel-still-type',
			text: 'A moving reel is already motion: the headline keeps its words still',
			test: (p) => p.media !== 'reel' || p.type !== 'kinetic'
		},
		{
			id: 'bare-needs-proof',
			text: 'Display type with nothing under it lets the proof carry the weight: stats, avatars or logos',
			test: (p) =>
				p.type === 'standard' || p.layout !== 'stacked' || p.media !== 'none' || p.meta !== 'none'
		},
		...backdropRules
	],
	aliases: {
		'hero-impact': (p: Params): Params => ({
			layout: 'stacked',
			type: p.lines === 3 ? 'beats' : p.emphasis === 'fade' ? 'fade' : 'impact',
			media: p.media === 'strip' || p.media === 'product' || p.media === 'reel' ? p.media : 'none',
			align: p.align === 'center' ? 'center' : 'start',
			action: 'buttons',
			meta: p.meta === 'stats' || p.meta === 'avatars' ? p.meta : 'none',
			tone: p.tone ?? 'plain',
			density: p.density ?? 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	}
};

export const sectionTypes = [heroSplit, heroCentered];
