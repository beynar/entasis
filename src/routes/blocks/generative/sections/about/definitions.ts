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

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' }
};

const sided = new Set(['split', 'sticky']);

export const aboutStory: SectionType = {
	id: 'about-story',
	category: 'about',
	title: 'Our story',
	description:
		'The company’s story in chapters, beside or above its pictures: a split, story columns, a sticky intro, or ruled numbered rows, signed by a founder.',
	file: 'about/AboutStory.svelte',
	dims: {
		layout: ['split', 'columns', 'sticky', 'ruled'],
		media: ['photo', 'pair', 'mosaic', 'slider', 'none'],
		story: [3, 2],
		voice: ['signature', 'quote', 'none'],
		mediaSide: ['end', 'start'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { split: 'Split', columns: 'Columns', sticky: 'Sticky intro', ruled: 'Ruled rows' },
			hint: 'Split: story beside the pictures. Columns: chapters side by side under them. Sticky: the intro holds still while the chapters pass. Ruled: one numbered row per chapter.'
		},
		media: {
			label: 'Media',
			values: {
				photo: 'Photo',
				pair: 'Pair',
				mosaic: 'Mosaic',
				slider: 'Slider',
				none: 'None'
			},
			hint: 'Studio and building photographs: one, an offset pair, a mosaic, or a slider.'
		},
		story: { label: 'Chapters' },
		voice: {
			label: 'Founder',
			values: { signature: 'Signature', quote: 'Pull quote', none: 'None' },
			hint: 'The founder signs the story, or a line of theirs closes it.'
		},
		mediaSide: { label: 'Media side', values: { start: 'Start', end: 'End' } },
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// Only the split and sticky layouts place pictures on a side for page rules to alternate; the
	// other layouts resolve the canonical position to none, and `side-applies` rejects the other.
	derive: (p: Params): Params =>
		!(sided.has(String(p.layout)) && p.media !== 'none') && p.mediaSide === 'end'
			? { mediaSide: 'none' }
			: {},
	rules: [
		{
			id: 'side-applies',
			text: 'Only a split or a sticky intro sets pictures on a side (canonical: End)',
			test: (p) => (sided.has(String(p.layout)) && p.media !== 'none') || p.mediaSide === 'none'
		},
		{
			id: 'sided-start',
			text: 'A story beside its pictures or intro reads flush start (canonical)',
			test: (p) => !sided.has(String(p.layout)) || p.align === 'start'
		},
		{
			id: 'split-measure',
			text: 'Beside pictures the story keeps two chapters, so the column never outruns them',
			test: (p) => p.layout !== 'split' || p.media === 'none' || Number(p.story) === 2
		},
		{
			id: 'photo-backdrop',
			text: 'Photos carry their own texture: with them the backdrop is a glow at most',
			test: (p) => p.media === 'none' || p.backdrop === 'none' || p.backdrop === 'glow'
		},
		...backdropRules
	]
};

export const aboutProfile: SectionType = {
	id: 'about-profile',
	category: 'about',
	title: 'Profile',
	description:
		'Who is behind the product — a company, a studio, or one person — with a strip of photos and its proof: numbers, services, clients, or awards.',
	file: 'about/AboutProfile.svelte',
	dims: {
		subject: ['company', 'studio', 'person'],
		layout: ['stats', 'services', 'clients', 'awards'],
		photos: ['row', 'staggered', 'tilted', 'none'],
		items: [4, 3],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		subject: {
			label: 'Subject',
			values: { company: 'Company', studio: 'Studio', person: 'Person' },
			hint: 'A person introduces themselves with a portrait and their name.'
		},
		layout: {
			label: 'Proof',
			values: { stats: 'Numbers', services: 'Services', clients: 'Clients', awards: 'Awards' },
			hint: 'What backs the introduction up.'
		},
		photos: {
			label: 'Photos',
			values: { row: 'Row', staggered: 'Staggered', tilted: 'Tilted prints', none: 'None' },
			hint: 'A strip of four photographs between the introduction and its proof.'
		},
		items: {
			label: 'Items',
			hint: 'Numbers, services or awards shown; clients show twice as many marks.'
		},
		cards: { ...cardsMeta, hint: 'The Card each item sits in; bare items are ruled.' },
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: bare or solid items on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'tilted-centre',
			text: 'Tilted prints gather in the middle of the band: the introduction is centred above them',
			test: (p) => p.photos !== 'tilted' || p.align === 'center'
		},
		{
			id: 'photo-backdrop',
			text: 'Photos carry their own texture: with them the backdrop is a glow at most',
			test: (p) => p.photos === 'none' || p.backdrop === 'none' || p.backdrop === 'glow'
		},
		...backdropRules
	]
};

export const sectionTypes = [aboutStory, aboutProfile];
