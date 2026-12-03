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

export const downloadPlatforms: SectionType = {
	id: 'download-platforms',
	category: 'download',
	title: 'Platform downloads',
	description:
		'The desktop and mobile apps: a card per platform, a versioned table, or one big download for the reader’s system with the others beside it, with requirements or release details and an optional terminal install.',
	file: 'download/DownloadPlatforms.svelte',
	dims: {
		layout: ['grid', 'matrix', 'primary'],
		platforms: [3, 4],
		detail: ['requirements', 'none', 'versions'],
		snippet: [false, true],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['center', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Cards', matrix: 'Table', primary: 'Primary' },
			hint: 'Cards: one per platform. Table: versions and sizes in rows. Primary: one large download, the others as links.'
		},
		platforms: { label: 'Platforms', hint: 'Desktop three, or with the mobile apps.' },
		detail: {
			label: 'Detail',
			values: { none: 'None', requirements: 'Requirements', versions: 'Versions' },
			hint: 'System requirements, or the version, size and release date (previous versions under a primary download).'
		},
		snippet: {
			label: 'Terminal install',
			values: booleanValues,
			hint: 'Package-manager commands under the downloads, one tab per installer.'
		},
		cards: {
			label: 'Cards',
			values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card each platform, the table, or the primary download sits in.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'tint-cards',
			text: 'Outlines, soft fills and table rules vanish on a tint band: solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'primary-desktop',
			text: 'A primary download leads with the desktop app; the others line up as links. Four platforms keep the row of links short enough only without previous versions',
			test: (p) => p.layout !== 'primary' || p.platforms === 3 || p.detail !== 'versions'
		},
		{
			id: 'table-start',
			text: 'A table reads from the start edge: its heading is flush start',
			test: (p) => p.layout !== 'matrix' || p.align === 'start'
		},
		...backdropRules
	]
};

export const downloadApp: SectionType = {
	id: 'download-app',
	category: 'download',
	title: 'App download',
	description:
		'A promo for the mobile app or the CLI: copy and store badges or install commands beside phone frames, a QR code or a live terminal, or centred above them, with three optional install steps.',
	file: 'download/DownloadApp.svelte',
	dims: {
		subject: ['mobile', 'cli'],
		layout: ['split', 'centered'],
		media: ['phones', 'qr', 'terminal'],
		stores: ['badges', 'buttons'],
		steps: ['off', 3],
		mediaSide: ['end', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		subject: {
			label: 'Subject',
			values: { mobile: 'Mobile app', cli: 'CLI' }
		},
		layout: {
			label: 'Layout',
			values: { split: 'Split', centered: 'Centred' },
			hint: 'Split: copy and actions beside the media. Centred: stacked above it.'
		},
		media: {
			label: 'Media',
			values: { phones: 'Phones', qr: 'Phone and QR', terminal: 'Terminal' },
			hint: 'Phone frames and the terminal are drawn from theme tokens.'
		},
		stores: {
			label: 'Actions',
			values: { badges: 'Badges', buttons: 'Buttons' },
			hint: 'Mobile: store badges or buttons. CLI: package-manager tabs, or one command and the docs.'
		},
		steps: { label: 'Install steps', values: { off: 'Off', 3: 'Three' } },
		mediaSide: {
			label: 'Media side',
			values: { start: 'Start', end: 'End' },
			hint: 'Split only.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p) => ({
		// Centred media sits under the copy and has no side; only the canonical position maps to none.
		...(p.layout === 'centered' && p.mediaSide === 'end' ? { mediaSide: 'none' } : {})
	}),
	rules: [
		{
			id: 'subject-media',
			text: 'The CLI is shown in a terminal; the mobile app in phone frames or beside a QR code',
			test: (p) => (p.subject === 'cli') === (p.media === 'terminal')
		},
		{
			id: 'centered-no-side',
			text: 'Centred media sits under the copy and has no side (canonical: End)',
			test: (p) => p.layout !== 'centered' || p.mediaSide === 'none'
		},
		...backdropRules
	]
};

export const sectionTypes = [downloadPlatforms, downloadApp];
