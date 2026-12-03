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

const captionMeta = {
	label: 'Captions',
	values: { none: 'None', below: 'Below', overlay: 'On the photo', hover: 'On hover' },
	hint: 'Over the photo, the caption sits on a panel of the section surface.'
};

export const galleryGrid: SectionType = {
	id: 'gallery-grid',
	category: 'gallery',
	title: 'Gallery grid',
	description:
		'Photographs laid out still: an even grid, a masonry wall, a bento, a collage of prints, or an editorial stack. Every photo opens in a viewer.',
	file: 'gallery/GalleryGrid.svelte',
	dims: {
		layout: ['grid', 'masonry', 'bento', 'collage', 'editorial'],
		columns: [3, 2, 4],
		ratio: ['square', 'landscape', 'portrait'],
		caption: ['none', 'below', 'overlay', 'hover'],
		filter: ['none', 'tabs'],
		align: ['start', 'center'],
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
				masonry: 'Masonry',
				bento: 'Bento',
				collage: 'Collage',
				editorial: 'Editorial'
			},
			hint: 'Collage: tilted prints laid over each other. Editorial: a wide opener, then large and small photos in mirrored rows.'
		},
		columns: { label: 'Columns', hint: 'Grid and masonry only.' },
		ratio: {
			label: 'Ratio',
			values: { square: 'Square', landscape: 'Landscape', portrait: 'Portrait' },
			hint: 'The frame every grid photo shares.'
		},
		caption: captionMeta,
		filter: {
			label: 'Filter',
			values: { none: 'None', tabs: 'Tabs' },
			hint: 'Tabs narrow the photos to places, studios or texture.'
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
			text: 'Only a grid or masonry picks its columns; the fixed compositions keep theirs (canonical: 3)',
			test: (p) => p.layout === 'grid' || p.layout === 'masonry' || p.columns === 3
		},
		{
			id: 'ratio-grid',
			text: 'Only an even grid shares one frame; the other layouts mix their own (canonical: Square)',
			test: (p) => p.layout === 'grid' || p.ratio === 'square'
		},
		{
			id: 'filter-flow',
			text: 'Filtering reflows the photos: a grid or masonry can, a fixed composition cannot',
			test: (p) => p.filter === 'none' || p.layout === 'grid' || p.layout === 'masonry'
		},
		{
			id: 'filter-full-rows',
			text: 'Each tab holds six photos: a grid of four columns would leave a short row, so it filters in two or three',
			test: (p) => p.filter === 'none' || p.layout !== 'grid' || p.columns !== 4
		},
		{
			id: 'small-tiles-caption',
			text: 'Four narrow columns leave no room for a caption bar over the photo: below, on hover, or none',
			test: (p) => p.columns !== 4 || p.caption !== 'overlay'
		},
		{
			id: 'bento-caption',
			text: 'Bento tiles fill fixed cells: a caption below would squeeze the photo, so it sits on it or appears on hover',
			test: (p) => p.layout !== 'bento' || p.caption === 'overlay' || p.caption === 'hover'
		},
		{
			id: 'collage-prints',
			text: 'Collage prints overlap each other’s lower edge, where a caption would sit half hidden, and a panel over a tilted print reads crooked: a collage goes uncaptioned (canonical: None)',
			test: (p) => p.layout !== 'collage' || p.caption === 'none'
		},
		{
			id: 'collage-center',
			text: 'A collage is symmetric about its middle print: its heading is centred',
			test: (p) => p.layout !== 'collage' || p.align === 'center'
		},
		{
			id: 'backdrop-behind-photos',
			text: 'A pattern behind a wall of photos shows only in the gutters: lines fade from the top, glows stay soft',
			test: (p) =>
				p.backdrop === 'none' ||
				p.backdrop === 'glow' ||
				p.backdrop === 'mesh' ||
				p.fade === 'top' ||
				p.fade === 'corner'
		}
	]
};

export const galleryMotion: SectionType = {
	id: 'gallery-motion',
	category: 'gallery',
	title: 'Gallery in motion',
	description:
		'Photographs that move: a carousel, a drifting marquee, a 3D coverflow, a widening accordion, a slider with the next photo waiting, or a viewer with thumbnails.',
	file: 'gallery/GalleryMotion.svelte',
	dims: {
		layout: ['carousel', 'marquee', 'coverflow', 'accordion', 'slider', 'thumbnails'],
		per: [1, 2, 3],
		navigation: ['arrows', 'dots', 'progress'],
		caption: ['below', 'overlay', 'none'],
		intro: ['start', 'center', 'side'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				carousel: 'Carousel',
				marquee: 'Marquee',
				coverflow: 'Coverflow',
				accordion: 'Accordion',
				slider: 'Slider',
				thumbnails: 'Thumbnails'
			},
			hint: 'Coverflow turns its side photos in 3D and lies flat for reduced motion; marquees stop still.'
		},
		per: {
			label: 'Per view',
			hint: 'Carousel: photos in view. Marquee: one or two rows, or three rising columns.'
		},
		navigation: {
			label: 'Navigation',
			values: { arrows: 'Arrows', dots: 'Dots', progress: 'Progress' },
			hint: 'How a carousel, coverflow or slider is paged.'
		},
		caption: {
			label: 'Captions',
			values: { below: 'Below', overlay: 'On the photo', none: 'None' }
		},
		intro: {
			label: 'Intro',
			values: { start: 'Above, start', center: 'Above, centred', side: 'Beside' },
			hint: 'Beside: the heading holds four columns at the start.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'per-applies',
			text: 'Only a carousel or a marquee sets how many photos share the view (canonical: 1)',
			test: (p) => p.layout === 'carousel' || p.layout === 'marquee' || p.per === 1
		},
		{
			id: 'navigation-applies',
			text: 'A marquee runs by itself, an accordion opens on hover and thumbnails are their own pager: no navigation lever (canonical: Arrows)',
			test: (p) =>
				!(p.layout === 'marquee' || p.layout === 'accordion' || p.layout === 'thumbnails') ||
				p.navigation === 'arrows'
		},
		{
			id: 'accordion-caption',
			text: 'Accordion panels fill their height: the open one carries its caption on the photo, or none',
			test: (p) => p.layout !== 'accordion' || p.caption !== 'below'
		},
		{
			id: 'side-room',
			text: 'Beside a heading the stage has eight columns: no marquee or coverflow, and at most two photos in a carousel',
			test: (p) =>
				p.intro !== 'side' ||
				(p.layout !== 'marquee' && p.layout !== 'coverflow' && Number(p.per) <= 2)
		},
		{
			id: 'coverflow-center',
			text: 'A coverflow is symmetric about its front photo: its heading is centred',
			test: (p) => p.layout !== 'coverflow' || p.intro === 'center'
		}
	]
};

export const sectionTypes = [galleryGrid, galleryMotion];
