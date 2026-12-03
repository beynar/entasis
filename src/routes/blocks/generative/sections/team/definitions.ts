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
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' }
};

export const teamGrid: SectionType = {
	id: 'team-grid',
	category: 'team',
	title: 'Team grid',
	description:
		'The people behind the product: initials on an even grid, portrait cards, a sliding row of portraits, or a staggered wall of them, with an optional hiring card closing the set.',
	file: 'team/TeamGrid.svelte',
	dims: {
		layout: ['grid', 'portraits', 'carousel', 'masonry'],
		columns: [4, 3],
		details: ['role', 'bio', 'socials', 'hover'],
		hiring: ['off', 'card'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['center', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				grid: 'Initials grid',
				portraits: 'Portraits',
				carousel: 'Carousel',
				masonry: 'Staggered'
			},
			hint: 'Avatars on an even grid, photo cards on a grid, photo cards in a sliding row, or photos in staggered columns.'
		},
		columns: {
			label: 'Columns',
			hint: 'People per row; in a carousel, the people in view at once. Initials fill two rows; four portraits across keep to one.'
		},
		details: {
			label: 'Details',
			values: { role: 'Role', bio: 'Role and bio', socials: 'Social links', hover: 'Bio on hover' },
			hint: 'What each person shows under their name. On hover, a portrait lifts a veil with a line about them and their links.'
		},
		hiring: {
			label: 'Hiring card',
			values: { off: 'Off', card: 'Card' },
			hint: 'The last cell invites the reader to join, pointing to the open roles.'
		},
		cards: { ...cardsMeta, hint: 'The Card variant every person shares.' },
		align: {
			...alignMeta,
			hint: 'Centred profiles stack the avatar over the name; start-aligned ones sit beside it.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => {
		// Initials fill two rows; a portrait grid or wall of four across keeps to one row, since the
		// photo set holds six faces; a carousel always slides six cards.
		const columns = Number(p.columns);
		const rows = p.layout === 'grid' || columns === 3 ? 2 : 1;
		const cells = p.layout === 'carousel' ? 6 : columns * rows;
		return { rows, cells, people: cells - (p.hiring === 'card' ? 1 : 0) };
	},
	rules: [
		{
			id: 'hover-photo',
			text: 'A bio on hover lifts a veil over a portrait: initials have nothing to lift it from',
			test: (p) => p.details !== 'hover' || p.layout !== 'grid'
		},
		{
			id: 'bio-room',
			text: 'Four portraits across leave a bio three words a line: inline bios take three columns',
			test: (p) => p.details !== 'bio' || p.layout === 'grid' || p.columns === 3
		},
		{
			id: 'masonry-bare',
			text: 'A staggered wall is made of the pictures themselves: no card around each (canonical: none)',
			test: (p) => p.layout !== 'masonry' || p.cards === 'ghost'
		},
		{
			id: 'masonry-hover',
			text: 'A staggered wall keeps captions off the pictures beside it: details lift on hover there, or show only the role',
			test: (p) => p.layout !== 'masonry' || p.details === 'hover' || p.details === 'role'
		},
		{
			id: 'tint-cards',
			text: 'On a tint, outline rings and soft fills match the surface: solid cards or no chrome',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.cards === 'ghost'
		},
		...backdropRules
	]
};

export const teamDirectory: SectionType = {
	id: 'team-directory',
	category: 'team',
	title: 'Team directory',
	description:
		'The whole company: labelled department groups, a ruled directory, tabs that filter one grid, a hiring intro beside a roster, or the founder in the spotlight with everyone else beside.',
	file: 'team/TeamDirectory.svelte',
	dims: {
		layout: ['groups', 'list', 'tabs', 'split', 'featured'],
		departments: [4, 3],
		roster: ['tiles', 'avatars', 'mosaic'],
		location: [true, false],
		founder: ['off', 'quote'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				groups: 'Labelled groups',
				list: 'Directory',
				tabs: 'Tabs',
				split: 'Hiring intro',
				featured: 'Founder spotlight'
			},
			hint: 'Departments beside their people, a ruled table, tabs over one grid, the mission beside a roster, or the founder’s portrait beside the rest of the team.'
		},
		departments: { label: 'Departments', hint: 'How many teams the directory lists.' },
		roster: {
			label: 'Roster',
			values: { tiles: 'People', avatars: 'Avatar stacks', mosaic: 'Photo mosaic' },
			hint: 'In the hiring intro and the spotlight: people with their roles, avatar stacks with a count, or a mosaic of portraits.'
		},
		location: { label: 'Location', values: booleanValues, hint: 'Each person’s city.' },
		founder: {
			label: 'Founder',
			values: { off: 'Off', quote: 'Quote' },
			hint: 'A line from the founder: above the directory, in the roster, or as the spotlight’s pull quote.'
		},
		cards: {
			...cardsMeta,
			hint: 'The Card variant of each person, of each directory table, or of the roster.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		// The hiring intro keeps its text beside the roster; the roster takes the rest of 12.
		textCols: p.layout === 'split' ? (p.roster === 'mosaic' ? 5 : 6) : 12,
		// Only the hiring intro has side media, which the alternate-media page rule reads.
		mediaSide: p.layout === 'split' ? 'end' : 'none'
	}),
	aliases: {
		// The team intro became the directory's hiring-intro layout: its panel or mosaic is the roster.
		'team-spotlight': (p) => ({
			layout: 'split',
			departments: 3,
			roster: p.layout === 'mosaic' ? 'mosaic' : p.roster === 'avatars' ? 'avatars' : 'tiles',
			location: false,
			founder: p.layout === 'mosaic' && p.roster === 'list' ? 'quote' : 'off',
			cards: p.cards === 'soft' && p.roster === 'avatars' ? 'outline' : (p.cards ?? 'solid'),
			headline: p.headline ?? 'h2',
			tone: p.tone ?? 'plain',
			density: p.density ?? 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'roster-scope',
			text: 'Only the hiring intro and the spotlight hold a roster; the directory layouts list people (canonical: people)',
			test: (p) => p.layout === 'split' || p.layout === 'featured' || p.roster === 'tiles'
		},
		{
			id: 'intro-departments',
			text: 'The hiring intro counts the whole company, not a number of teams (canonical: 3)',
			test: (p) => p.layout !== 'split' || p.departments === 3
		},
		{
			id: 'spotlight-portraits',
			text: 'The spotlight already carries the founder’s portrait: the rest of the team takes people or avatar stacks',
			test: (p) => p.layout !== 'featured' || p.roster !== 'mosaic'
		},
		{
			id: 'location-room',
			text: 'Cities only show where a person has a line of their own: not under an avatar stack or on a portrait',
			test: (p) => !p.location || p.roster === 'tiles'
		},
		{
			id: 'directory-rules',
			text: 'A directory divides its rows with hairlines, which vanish on a soft fill',
			test: (p) => p.layout !== 'list' || p.cards !== 'soft'
		},
		{
			id: 'roster-card',
			text: 'An avatar stack is separated by rings that match a soft fill: it sits on a solid or outline card, or none',
			test: (p) => p.roster !== 'avatars' || p.cards !== 'soft'
		},
		{
			id: 'mosaic-chrome',
			text: 'Mosaic tiles need a surface to hold a name under each portrait: outline, soft or solid',
			test: (p) => p.roster !== 'mosaic' || p.cards !== 'ghost'
		},
		{
			id: 'tint-cards',
			text: 'On a tint, outline rings, soft fills and hairlines match the surface: solid cards, or bare people outside a directory',
			test: (p) =>
				p.tone !== 'tint' || p.cards === 'solid' || (p.cards === 'ghost' && p.layout !== 'list')
		},
		...backdropRules
	]
};

export const sectionTypes = [teamGrid, teamDirectory];
