import { booleanValues, densityMeta, toneMeta } from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

export const navbarBar: SectionType = {
	id: 'navbar-bar',
	category: 'navbar',
	title: 'Inline bar',
	description:
		'A full-width header: plain links or menus that open a list or a mega panel, a docs-style search, actions or a signed-in account, on one row or with a utility row, links below, or section tabs.',
	file: 'navbar/NavbarBar.svelte',
	placement: 'top',
	dims: {
		arrangement: ['single', 'utility', 'stacked'],
		layout: ['spread', 'centered', 'split'],
		menu: ['links', 'dropdown', 'mega'],
		panel: ['grid', 'featured', 'preview'],
		search: ['none', 'field', 'compact'],
		links: [4, 3, 5],
		actions: [2, 1, 'account'],
		tabs: [false, true],
		badge: [false, true],
		border: [false, true],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['compact', 'normal']
	},
	meta: {
		arrangement: {
			label: 'Arrangement',
			values: { single: 'One row', utility: 'Utility row', stacked: 'Links below' },
			hint: 'Utility: an announcement and secondary links above the bar. Links below: the links take their own row under the wordmark.'
		},
		layout: {
			label: 'Layout',
			values: { spread: 'Spread', centered: 'Centred middle', split: 'Centred mark' },
			hint: 'Centred middle: the links, or the search field when there is one, take the centre of the bar.'
		},
		menu: {
			label: 'Menus',
			values: { links: 'Plain links', dropdown: 'Dropdown lists', mega: 'Mega panels' },
			hint: 'Product and Solutions open a short list with icons, or a full panel. Point at Product to see it.'
		},
		panel: {
			label: 'Mega panel',
			values: { grid: 'Icon grid', featured: 'Columns + feature', preview: 'List + preview' },
			hint: 'What a mega trigger opens.'
		},
		search: {
			label: 'Search',
			values: { none: 'None', field: 'Field', compact: 'Button' },
			hint: 'A full field with ⌘K, or a compact button that opens into one.'
		},
		links: { label: 'Links' },
		actions: {
			label: 'Actions',
			values: { 1: 'One', 2: 'Two', account: 'Account' },
			hint: 'Sign-up actions for a public site, or notifications and an avatar inside a product.'
		},
		tabs: {
			label: 'Section tabs',
			values: booleanValues,
			hint: 'A second row of section links on the bottom edge, the current one underlined.'
		},
		badge: { label: 'Release badge', values: booleanValues },
		border: { label: 'Divider', values: booleanValues },
		tone: toneMeta,
		density: densityMeta
	},
	rules: [
		{
			id: 'panel-mega',
			text: 'The panel style only applies to mega panels (canonical: Icon grid)',
			test: (p) => p.menu === 'mega' || p.panel === 'grid'
		},
		{
			id: 'brand-plain',
			text: 'A brand-coloured bar keeps plain links, no search, and one action: menu triggers, fields and quiet buttons paint neutral ink',
			test: (p) =>
				p.tone !== 'brand' || (p.menu === 'links' && p.search === 'none' && p.actions === 1)
		},
		{
			id: 'split-links',
			text: 'A centred wordmark leaves four links room on its row; links below it get a row of their own',
			test: (p) => p.layout !== 'split' || p.arrangement === 'stacked' || Number(p.links) <= 4
		},
		{
			id: 'split-search',
			text: 'A centred wordmark holds the middle: search can only be the compact button beside the actions',
			test: (p) => p.layout !== 'split' || p.search !== 'field'
		},
		{
			id: 'centered-room',
			text: 'Centred menus share the row with the mark and the actions on both sides: four triggers and links at most',
			test: (p) =>
				p.layout !== 'centered' ||
				p.arrangement === 'stacked' ||
				p.menu === 'links' ||
				Number(p.links) <= 4
		},
		{
			id: 'centered-field',
			text: 'A centred search field takes the middle; beside the mark, three links at most',
			test: (p) =>
				p.layout !== 'centered' ||
				p.search !== 'field' ||
				p.arrangement === 'stacked' ||
				Number(p.links) <= 3
		},
		{
			id: 'field-room',
			text: 'A search field at the end shares the row with the links: four at most, three beside a badge',
			test: (p) =>
				p.layout !== 'spread' ||
				p.search !== 'field' ||
				p.arrangement === 'stacked' ||
				Number(p.links) <= (p.badge ? 3 : 4)
		},
		{
			id: 'utility-badge',
			text: 'The utility row announces the release, so a badge would repeat it',
			test: (p) => !p.badge || p.arrangement !== 'utility'
		},
		{
			id: 'utility-sign-in',
			text: 'The utility row carries Sign in, so the bar below keeps a single action',
			test: (p) => p.arrangement !== 'utility' || p.actions === 1
		},
		{
			id: 'badge-room',
			text: 'The release badge only fits beside a leading wordmark',
			test: (p) => !p.badge || p.layout === 'spread'
		},
		{
			id: 'divider-surface',
			text: 'A divider only shows on surface tones (canonical: off on brand)',
			test: (p) => !p.border || p.tone !== 'brand'
		},
		{
			id: 'tabs-single',
			text: 'Section tabs are the second row: they replace a utility row or links below',
			test: (p) => !p.tabs || p.arrangement === 'single'
		},
		{
			id: 'tabs-rule',
			text: 'Section tabs underline against a hairline, so the bar draws its divider',
			test: (p) => !p.tabs || p.border === true
		}
	],
	aliases: {
		'navbar-mega': (p: Params): Params => ({
			arrangement: 'single',
			layout: p.layout === 'centered' ? 'centered' : 'spread',
			menu: 'mega',
			panel: p.panel ?? 'grid',
			search: 'none',
			links: p.links ?? 4,
			actions: p.actions === 1 ? 1 : 2,
			tabs: false,
			badge: false,
			border: Boolean(p.border),
			tone: p.tone ?? 'plain',
			density: p.density ?? 'compact'
		}),
		'navbar-command': (p: Params): Params => ({
			arrangement: 'single',
			layout: p.layout === 'centered' ? 'centered' : 'spread',
			menu: 'links',
			panel: 'grid',
			search: p.search === 'compact' ? 'compact' : 'field',
			links: Math.max(3, Number(p.links ?? 3)),
			actions: p.trailing === 'account' ? 'account' : 2,
			tabs: Boolean(p.tabs),
			badge: false,
			border: Boolean(p.border) || Boolean(p.tabs),
			tone: p.tone ?? 'plain',
			density: p.density ?? 'compact'
		})
	}
};

export const navbarFloating: SectionType = {
	id: 'navbar-floating',
	category: 'navbar',
	title: 'Floating bar',
	description:
		'A bar that floats over the page: whole, in pieces, links alone, or a dock of icons, with an optional sliding pill and a live clock or status line.',
	file: 'navbar/NavbarFloating.svelte',
	placement: 'top',
	dims: {
		layout: ['joined', 'split', 'islands', 'dock'],
		width: ['content', 'narrow'],
		shape: ['rounded', 'pill'],
		elevation: ['outline', 'raised', 'glass'],
		menu: ['links', 'dropdown'],
		indicator: ['none', 'slide'],
		meta: ['none', 'clock', 'status'],
		links: [3, 4],
		actions: [1, 2],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['compact', 'normal']
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { joined: 'One bar', split: 'Two bars', islands: 'Floating links', dock: 'Dock' },
			hint: 'Two bars: the wordmark and links float apart from the actions. Floating links: only the links float. Dock: a centred row of icons.'
		},
		width: { label: 'Width', values: { content: 'Content', narrow: 'Narrow' } },
		shape: { label: 'Shape', values: { rounded: 'Rounded', pill: 'Pill' } },
		elevation: {
			label: 'Edge',
			values: { outline: 'Outline', raised: 'Raised', glass: 'Glass' },
			hint: 'Glass: a translucent, blurred surface with a hairline and a soft shadow.'
		},
		menu: {
			label: 'Menus',
			values: { links: 'Plain links', dropdown: 'Dropdown list' },
			hint: 'Product and Solutions open a short list with icons.'
		},
		indicator: {
			label: 'Indicator',
			values: { none: 'None', slide: 'Sliding pill' },
			hint: 'A pill rests under the current link and slides to the one you point at.'
		},
		meta: {
			label: 'Live line',
			values: { none: 'None', clock: 'Studio clock', status: 'Status' },
			hint: 'A portfolio-style local time, or the service status with a pulse.'
		},
		links: { label: 'Links' },
		actions: { label: 'Actions' },
		tone: toneMeta,
		density: densityMeta
	},
	rules: [
		{
			id: 'narrow-room',
			text: 'A narrow bar holds three links, one action, and no live line',
			test: (p) => p.width !== 'narrow' || (p.links === 3 && p.actions === 1 && p.meta === 'none')
		},
		{
			id: 'apart-width',
			text: 'Pieces floating apart need the content width to leave a gap between them, and a dock sizes to its icons: only one bar narrows (canonical: Content)',
			test: (p) => p.layout === 'joined' || p.width === 'content'
		},
		{
			id: 'pill-compact',
			text: 'A pill keeps its height: compact density only',
			test: (p) => p.shape !== 'pill' || p.density === 'compact'
		},
		{
			id: 'slide-links',
			text: 'The sliding pill moves between plain links; menu triggers carry their own open state',
			test: (p) => p.indicator !== 'slide' || p.menu === 'links'
		},
		{
			id: 'dock-icons',
			text: 'A dock shows its links as icons with one action at the end: plain links, one action',
			test: (p) => p.layout !== 'dock' || (p.menu === 'links' && p.actions === 1)
		},
		{
			id: 'tint-edge',
			text: 'On a tint the hairline vanishes: the bar is raised or glass',
			test: (p) => p.tone !== 'tint' || p.elevation !== 'outline'
		}
	]
};

export const sectionTypes = [navbarBar, navbarFloating];
