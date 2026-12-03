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
import type { SectionType } from '../../engine/types.js';

export const communityChannels: SectionType = {
	id: 'community-channels',
	category: 'community',
	title: 'Community channels',
	description:
		'Where the community gathers — Discord, GitHub, the forum and the socials — as a grid of tiles, a list with actions, or large platform cards.',
	file: 'community/CommunityChannels.svelte',
	dims: {
		layout: ['grid', 'list', 'large'],
		count: [3, 4, 6],
		meta: ['followers', 'status', 'none'],
		icon: ['tile', 'ring'],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Tiles', list: 'List', large: 'Platform cards' },
			hint: 'Platform cards lead with the audience number and a full-width action.'
		},
		count: {
			label: 'Channels',
			hint: 'Six fill two rows of three; four sit in a row, or two by two.'
		},
		meta: {
			label: 'Detail',
			values: { followers: 'Audience', status: 'Live status', none: 'None' },
			hint: 'Members or followers, or what is happening there right now.'
		},
		icon: {
			label: 'Icon',
			values: { tile: 'Tile', ring: 'Ring' },
			hint: 'The platform mark on a tinted square, or in a ringed circle.'
		},
		cards: {
			label: 'Cards',
			values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card each channel sits in.'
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
			id: 'list-start',
			text: 'A list reads down its start edge (canonical: start)',
			test: (p) => p.layout !== 'list' || p.align === 'start'
		},
		{
			id: 'platform-frame',
			text: 'A platform card is a framed panel: it needs a card',
			test: (p) => p.layout !== 'large' || p.cards !== 'ghost'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: solid cards or none on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.cards === 'ghost'
		},
		{
			id: 'tint-ring',
			text: 'A hairline ring vanishes on a bare tint band: icons take a tile there',
			test: (p) => p.tone !== 'tint' || p.cards !== 'ghost' || p.icon === 'tile'
		}
	]
};

export const communitySpotlight: SectionType = {
	id: 'community-spotlight',
	category: 'community',
	title: 'Community spotlight',
	description:
		'An invitation to join, with social links and community numbers, beside or above one spotlight: the open-source repo, the next live event, or the forum.',
	file: 'community/CommunitySpotlight.svelte',
	dims: {
		layout: ['split', 'centered'],
		feature: ['repo', 'event', 'forum'],
		stats: [true, false],
		socials: ['buttons', 'icons'],
		side: ['end', 'start'],
		cards: ['solid', 'outline', 'soft'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { split: 'Split', centered: 'Centred' },
			hint: 'The invitation beside the spotlight, or centred above it.'
		},
		feature: {
			label: 'Spotlight',
			values: { repo: 'Repository', event: 'Live event', forum: 'Forum threads' }
		},
		stats: { label: 'Numbers', values: booleanValues, hint: 'Members, contributors, countries.' },
		socials: {
			label: 'Social links',
			values: { buttons: 'Labelled', icons: 'Icons' },
			hint: 'A row of labelled buttons, or icon buttons beside the main action.'
		},
		side: { label: 'Spotlight side', values: { end: 'End', start: 'Start' } },
		cards: {
			label: 'Cards',
			values: { solid: 'Solid', outline: 'Outline', soft: 'Soft' },
			hint: 'The Card the spotlight sits in.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'centred-no-side',
			text: 'A centred invitation sits above the spotlight and has no side (canonical: end)',
			test: (p) => p.layout !== 'centered' || p.side === 'end'
		},
		{
			id: 'coloured-solid',
			text: 'On a tint or brand band, outlines and soft fills lose the spotlight: it takes a solid card',
			test: (p) => (p.tone !== 'tint' && p.tone !== 'brand') || p.cards === 'solid'
		}
	]
};

export const sectionTypes = [communityChannels, communitySpotlight];
