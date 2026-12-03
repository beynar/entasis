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

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card variant every item shares.'
};

export const integrationCatalog: SectionType = {
	id: 'integration-catalog',
	category: 'integration',
	title: 'Integration catalogue',
	description:
		'The tools Meridian connects to, as a wall of marks, described cards, rows with a connect button or a switch, chips, or one column per shelf, filtered by category tabs, a sidebar, or a search.',
	file: 'integration/IntegrationCatalog.svelte',
	dims: {
		layout: ['grid', 'list', 'pills', 'columns'],
		filter: ['none', 'tabs', 'search', 'sidebar'],
		card: ['detail', 'logo', 'connect', 'toggle'],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Grid', list: 'List', pills: 'Chips', columns: 'Shelves' },
			hint: 'Grid: a card per tool. List: rows in two columns. Chips: a cloud of marks. Shelves: one column per category.'
		},
		filter: {
			label: 'Filter',
			values: { none: 'None', tabs: 'Category tabs', search: 'Search', sidebar: 'Sidebar' },
			hint: 'Tabs and the sidebar switch the category; search narrows by name. All of them work.'
		},
		card: {
			label: 'Item',
			values: {
				detail: 'Described',
				logo: 'Mark only',
				connect: 'Connect button',
				toggle: 'Switch'
			},
			hint: 'What each tool shows: its mark and name, a line on what it syncs, and a way to turn it on.'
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
			id: 'shelves-filter',
			text: 'Shelves already group the tools by category: no category tabs or sidebar beside them',
			test: (p) => p.layout !== 'columns' || p.filter === 'none' || p.filter === 'search'
		},
		{
			id: 'shelves-actions',
			text: 'A shelf row is a quarter of the width: room for a switch, never a connect button',
			test: (p) => p.layout !== 'columns' || p.card !== 'connect'
		},
		{
			id: 'chips-bare',
			text: 'Chips are a mark and a name in their own pill: no description, action or card (canonical: mark only, none)',
			test: (p) => p.layout !== 'pills' || (p.card === 'logo' && p.cards === 'ghost')
		},
		{
			id: 'sidebar-start',
			text: 'A sidebar holds the start edge, so the heading above it reads flush start (canonical)',
			test: (p) => p.filter !== 'sidebar' || p.align === 'start'
		},
		{
			id: 'tint-cards',
			text: 'Outlines, soft fills and ruled rows vanish on a tint band: solid cards, or bare tiles in a grid',
			test: (p) =>
				p.tone !== 'tint' ||
				p.cards === 'solid' ||
				(p.cards === 'ghost' && (p.layout === 'grid' || p.layout === 'pills'))
		},
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'ghost-marks',
			text: 'A bare described card has nothing holding its copy together: bare grid tiles show marks only',
			test: (p) => p.layout !== 'grid' || p.cards !== 'ghost' || p.card === 'logo'
		},
		...backdropRules
	]
};

export const integrationHub: SectionType = {
	id: 'integration-hub',
	category: 'integration',
	title: 'Integration hub',
	description:
		'Meridian at the centre of the stack: marks orbiting it, wired to it hub-and-spoke, scrolling past in two rows, paired with it card by card, or walled beside a split intro, with optional stats and a request form.',
	file: 'integration/IntegrationHub.svelte',
	dims: {
		layout: ['orbit', 'hub', 'marquee', 'pairing', 'split'],
		count: [6, 8],
		request: ['off', 'form'],
		stats: [false, true],
		cards: ['outline', 'soft', 'solid'],
		side: ['end', 'start'],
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
				orbit: 'Orbit',
				hub: 'Hub and spoke',
				marquee: 'Marquee',
				pairing: 'Pairs',
				split: 'Split'
			},
			hint: 'Orbit: marks circle the Meridian mark. Hub: wired to it from both sides. Marquee: two rows scroll past. Pairs: one card per pairing. Split: copy beside a wall of marks.'
		},
		count: { label: 'Tools' },
		request: {
			label: 'Request form',
			values: { off: 'Off', form: 'Form' },
			hint: 'A field to ask for the next integration; it answers when sent.'
		},
		stats: { label: 'Stats', values: booleanValues },
		cards: {
			...cardsMeta,
			values: { outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The surface of every mark, tile and pairing card.'
		},
		side: {
			label: 'Media side',
			values: { start: 'Start', end: 'End' },
			hint: 'Split only: which side the wall of marks takes.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'orbit-centred',
			text: 'An orbit is symmetric about its centre: the heading above it is centred',
			test: (p) => p.layout !== 'orbit' || p.align === 'center'
		},
		{
			id: 'split-start',
			text: 'A split intro reads flush start in its column (canonical)',
			test: (p) => p.layout !== 'split' || p.align === 'start'
		},
		{
			id: 'side-split',
			text: 'Only a split has a media side (canonical: End)',
			test: (p) => p.layout === 'split' || p.side === 'end'
		},
		{
			id: 'split-room',
			text: 'The split column holds points and either the stats or the request form, never both',
			test: (p) => p.layout !== 'split' || !(p.stats && p.request === 'form')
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
		...backdropRules
	]
};

export const sectionTypes = [integrationCatalog, integrationHub];
