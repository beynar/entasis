import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

const photoLayouts = new Set(['portrait', 'accordion']);

export const testimonialQuote: SectionType = {
	id: 'testimonial-quote',
	category: 'testimonial',
	title: 'Featured quote',
	description:
		'One customer quote set large: alone, beside its speaker’s portrait, paged in a carousel, or in a rotating accordion of speakers.',
	file: 'testimonial/TestimonialQuote.svelte',
	dims: {
		layout: ['solo', 'portrait', 'carousel', 'accordion'],
		navigation: ['arrows', 'dots', 'people'],
		attribution: ['avatar', 'inline', 'card'],
		ornament: ['mark', 'rating', 'logo', 'none'],
		mediaSide: ['end', 'start'],
		align: ['center', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				solo: 'Quote alone',
				portrait: 'Portrait',
				carousel: 'Carousel',
				accordion: 'Accordion'
			},
			hint: 'Portrait: a photo of the speaker beside the quote. Carousel: one quote at a time. Accordion: a list of speakers that rotates on its own.'
		},
		navigation: {
			label: 'Navigation',
			values: { arrows: 'Arrows', dots: 'Dots', people: 'People' },
			hint: 'How the carousel pages; people is a row of faces, one per quote.'
		},
		attribution: {
			label: 'Attribution',
			values: { avatar: 'Avatar', inline: 'Inline', card: 'Card' }
		},
		ornament: {
			label: 'Ornament',
			values: { mark: 'Quote mark', rating: 'Rating', logo: 'Company logo', none: 'None' },
			hint: 'What heads the quote.'
		},
		mediaSide: { label: 'Photo side', values: { start: 'Start', end: 'End' } },
		align: alignMeta,
		headline: { ...headlineMeta, label: 'Quote size' },
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// The quote span follows its size, so a larger quote always gets the wider measure; only the
	// photo layouts offer a side for page rules to alternate.
	derive: (p: Params) => {
		const large = p.headline === 'h2';
		const width = p.layout === 'portrait' ? (large ? 8 : 7) : large ? 10 : 8;
		return {
			width,
			offset: p.layout === 'solo' && p.align === 'center' ? (12 - width) / 2 : 0,
			photoCols: p.layout === 'portrait' ? 12 - width : 0,
			media: photoLayouts.has(String(p.layout)) ? 'photo' : 'none'
		};
	},
	aliases: {
		'testimonial-carousel': (p) => ({
			layout: 'carousel',
			navigation: p.navigation,
			attribution: p.navigation === 'people' ? 'inline' : 'avatar',
			ornament: p.logo ? 'logo' : 'mark',
			mediaSide: 'end',
			align: p.portrait ? 'start' : p.align,
			headline: p.headline,
			tone: p.tone,
			density: p.density === 'compact' ? 'normal' : p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'navigation-carousel',
			text: 'Only a carousel pages: elsewhere navigation does not apply (canonical: Arrows)',
			test: (p) => p.layout === 'carousel' || p.navigation === 'arrows'
		},
		{
			id: 'side-photo',
			text: 'Only the portrait and the accordion have a photo to place (canonical: End)',
			test: (p) => photoLayouts.has(String(p.layout)) || p.mediaSide === 'end'
		},
		{
			id: 'photo-start',
			text: 'A quote beside a photo reads flush start (canonical)',
			test: (p) => !photoLayouts.has(String(p.layout)) || p.align === 'start'
		},
		{
			id: 'photo-caption',
			text: 'Beside a photo the speaker is captioned with their avatar: on the photo, or in the list of speakers',
			test: (p) => !photoLayouts.has(String(p.layout)) || p.attribution === 'avatar'
		},
		{
			id: 'accordion-size',
			text: 'An accordion shares the row with its photo: the smaller quote size',
			test: (p) => p.layout !== 'accordion' || p.headline === 'h3'
		},
		{
			id: 'people-faces',
			text: 'People navigation already shows every face: the attribution drops its avatar',
			test: (p) => p.navigation !== 'people' || p.attribution !== 'avatar'
		},
		{
			id: 'brand-chrome',
			text: 'On a brand band the stars and the carousel controls lose their contrast: no rating, no carousel',
			test: (p) => p.tone !== 'brand' || (p.ornament !== 'rating' && p.layout !== 'carousel')
		},
		{
			id: 'card-surface',
			text: 'The attribution card is a neutral outline: brand colour swallows it and a tint matches its line',
			test: (p) => (p.tone !== 'brand' && p.tone !== 'tint') || p.attribution !== 'card'
		},
		{
			id: 'photo-backdrop',
			text: 'A photo brings its own texture: beside one the backdrop is a glow at most',
			test: (p) =>
				!photoLayouts.has(String(p.layout)) || p.backdrop === 'none' || p.backdrop === 'glow'
		},
		...backdropRules
	]
};

export const testimonialWall: SectionType = {
	id: 'testimonial-wall',
	category: 'testimonial',
	title: 'Quote wall',
	description:
		'A heading over a wall of customer quotes: an even grid, a masonry, a bento with one featured voice, marquee rows, or scrolling columns.',
	file: 'testimonial/TestimonialWall.svelte',
	dims: {
		layout: ['grid', 'masonry', 'bento', 'marquee', 'columns'],
		columns: [3, 2],
		depth: ['short', 'tall', 'fade'],
		source: ['none', 'rating', 'icons', 'logos'],
		cards: ['outline', 'soft', 'solid'],
		align: ['start', 'center', 'side'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				grid: 'Grid',
				masonry: 'Masonry',
				bento: 'Bento',
				marquee: 'Marquee',
				columns: 'Scrolling columns'
			},
			hint: 'Bento: one featured voice two cells wide. Marquee: rows looping sideways. Scrolling columns: columns drifting up past a fade.'
		},
		columns: {
			label: 'Columns',
			hint: 'Across the wall; in a marquee, how many cards are in view at once.'
		},
		depth: {
			label: 'Depth',
			values: { short: 'One row', tall: 'Two rows', fade: 'Long, faded' },
			hint: 'How far the wall runs. Long: a third row fades out under a link to every story.'
		},
		source: {
			label: 'Card header',
			values: { none: 'None', rating: 'Rating', icons: 'Network', logos: 'Logo' },
			hint: 'Network: a post-style card with the handle and the network it came from.'
		},
		cards: {
			label: 'Cards',
			values: { outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card variant every quote shares.'
		},
		align: {
			...alignMeta,
			label: 'Heading',
			values: { start: 'Above, start', center: 'Above, centred', side: 'Beside' },
			hint: 'Beside: the heading takes 4 columns, the wall the other 8.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'masonry-depth',
			text: 'Masonry staggers only with at least two quotes in every column',
			test: (p) => p.layout !== 'masonry' || p.depth !== 'short'
		},
		{
			id: 'moving-fade',
			text: 'A moving wall already fades at its edges: one or two rows, never the faded long wall',
			test: (p) => (p.layout !== 'marquee' && p.layout !== 'columns') || p.depth !== 'fade'
		},
		{
			id: 'side-room',
			text: 'A side heading leaves the wall 8 columns: two quote columns at most',
			test: (p) => p.align !== 'side' || Number(p.columns) === 2
		},
		{
			id: 'pair-depth',
			text: 'Two quotes alone do not make a wall: a two-column grid runs at least two rows',
			test: (p) => p.layout !== 'grid' || Number(p.columns) === 3 || p.depth !== 'short'
		},
		...backdropRules
	]
};

export const sectionTypes = [testimonialQuote, testimonialWall];
