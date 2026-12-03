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

export const careersOpenings: SectionType = {
	id: 'careers-openings',
	category: 'careers',
	title: 'Open roles',
	description:
		'Open roles as a ruled list, cards, groups by team, or one featured opening over the rest, with a team filter and photos of where the work happens.',
	file: 'careers/CareersOpenings.svelte',
	dims: {
		layout: ['rows', 'cards', 'grouped', 'featured'],
		header: ['above', 'beside'],
		filter: ['none', 'tabs', 'select'],
		meta: ['full', 'brief'],
		photos: ['off', 'on'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { rows: 'Ruled list', cards: 'Cards', grouped: 'By team', featured: 'Featured' },
			hint: 'One role per line, a card per role, roles under their team, or one opening raised over the rest.'
		},
		header: {
			label: 'Header',
			values: { above: 'Above', beside: 'Beside' },
			hint: 'The heading over the roles, or in a column held beside them with a way to apply openly.'
		},
		filter: {
			label: 'Team filter',
			values: { none: 'None', tabs: 'Tabs', select: 'Select' },
			hint: 'Narrows the roles to one team.'
		},
		meta: {
			label: 'Details',
			values: { full: 'Full', brief: 'Brief' },
			hint: 'Brief: the location. Full: a line about the work, the location and the contract.'
		},
		photos: {
			label: 'Photos',
			values: { off: 'Off', on: 'On' },
			hint: 'A picture of where the work happens on each role.'
		},
		cards: {
			...cardsMeta,
			hint: 'The Card of each role, of the list holding them, or of the featured opening.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		// Beside the roles the header holds 5 columns; above, it reads across 8.
		headerCols: p.header === 'beside' ? 5 : 8,
		rolesCols: p.header === 'beside' ? 7 : 12
	}),
	aliases: {
		'team-careers': (p) => ({
			layout: p.roles === 'cards' ? 'cards' : 'rows',
			header: p.layout === 'split' ? 'beside' : 'above',
			filter: p.filter ? 'tabs' : 'none',
			meta: 'full',
			photos: p.panel === 'photo' ? 'on' : 'off',
			cards: p.cards,
			headline: p.headline,
			tone: p.tone,
			density: p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'cards-chrome',
			text: 'Role cards and a featured opening need a surface: outline, soft or solid',
			test: (p) => (p.layout !== 'cards' && p.layout !== 'featured') || p.cards !== 'ghost'
		},
		{
			id: 'ruled-soft',
			text: 'A ruled list divides its roles with hairlines, which vanish on a soft fill: lists take none, outline or solid',
			test: (p) => p.layout === 'cards' || p.cards !== 'soft'
		},
		{
			id: 'tint-cards',
			text: 'On a tint, hairlines, outline rings and soft fills match the surface: roles take solid cards',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'photo-cards-density',
			text: 'Photo cards in a compact band crowd the picture against the title: photos on cards need normal or comfortable density',
			test: (p) => p.layout !== 'cards' || p.photos === 'off' || p.density !== 'compact'
		},
		...backdropRules
	]
};

export const careersIntro: SectionType = {
	id: 'careers-intro',
	category: 'careers',
	title: 'Careers intro',
	description:
		'What working at Meridian is like: its values, perks, the scores people give it, or photos of where the work happens, across the grid, beside the heading, under a photo, or in a slider.',
	file: 'careers/CareersIntro.svelte',
	dims: {
		layout: ['reasons', 'beside', 'photo', 'slider'],
		panel: ['values', 'perks', 'scores', 'photos'],
		count: [3, 4],
		cta: ['button', 'link', 'none'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { reasons: 'Across', beside: 'Beside', photo: 'Under a photo', slider: 'Slider' },
			hint: 'The items in a row under the heading, in a column beside it, under a wide photo the heading is cut into, or in a slider.'
		},
		panel: {
			label: 'Content',
			values: { values: 'Values', perks: 'Perks', scores: 'Scores', photos: 'Photos' },
			hint: 'What working here is like: how the team works, what it gives, the numbers people give it, or the rooms it works in.'
		},
		count: { label: 'Items', hint: 'In a slider, the items in view at the widest.' },
		cta: {
			label: 'Action',
			values: { button: 'Button', link: 'Link', none: 'None' }
		},
		cards: {
			...cardsMeta,
			hint: 'The Card of each value, perk or score; photos carry no card.'
		},
		align: { ...alignMeta, hint: 'The heading above the items.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		// Beside the items the heading holds 5 columns and the items take the other 7.
		headerCols: p.layout === 'beside' ? 5 : p.align === 'center' ? 8 : 7,
		panelCols: p.layout === 'beside' ? 7 : 12
	}),
	rules: [
		{
			id: 'start-layouts',
			text: 'A heading beside the items, or cut into a photo, reads from the start edge (canonical: start)',
			test: (p) => (p.layout !== 'beside' && p.layout !== 'photo') || p.align === 'start'
		},
		{
			id: 'photo-backdrop',
			text: 'A wide photo already fills the section: no backdrop behind it',
			test: (p) => p.layout !== 'photo' || p.backdrop === 'none'
		},
		{
			id: 'one-photo-story',
			text: 'Under a wide photo, a second row of photos repeats it: the items there are values, perks or scores',
			test: (p) => p.layout !== 'photo' || p.panel !== 'photos'
		},
		{
			id: 'photos-bare',
			text: 'Photos carry their own edge: they take no card (canonical: none)',
			test: (p) => p.panel !== 'photos' || p.cards === 'ghost'
		},
		{
			id: 'slider-chrome',
			text: 'Slides of copy need a surface to page between: a slider of values, perks or scores takes cards',
			test: (p) => p.layout !== 'slider' || p.panel === 'photos' || p.cards !== 'ghost'
		},
		{
			id: 'scores-grid',
			text: 'Beside the heading, scores sit two by two: four of them',
			test: (p) => p.layout !== 'beside' || p.panel !== 'scores' || p.count === 4
		},
		{
			id: 'h2-room',
			text: 'Beside the items an H2 has 5 columns: room enough, but under a photo the notch keeps an H2 only when the band is comfortable',
			test: (p) => p.layout !== 'photo' || p.headline !== 'h2' || p.density === 'comfortable'
		},
		{
			id: 'tint-cards',
			text: 'On a tint, hairlines, outline rings and soft fills match the surface: items take solid cards, photos none',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.panel === 'photos'
		},
		{
			id: 'muted-soft',
			text: 'A soft card is the muted rung: on a muted band it disappears',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		...backdropRules
	]
};

export const sectionTypes = [careersIntro, careersOpenings];
