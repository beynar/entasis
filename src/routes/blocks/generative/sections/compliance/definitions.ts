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

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card each badge or pillar sits in.'
};

export const complianceBadges: SectionType = {
	id: 'compliance-badges',
	category: 'compliance',
	title: 'Certification badges',
	description:
		'The frameworks Meridian is audited against, as seals, framework marks or pills: a described grid, one row, or a ruled lattice beside the heading, with a link to the reports.',
	file: 'compliance/ComplianceBadges.svelte',
	dims: {
		layout: ['grid', 'row', 'lattice'],
		count: [4, 6],
		badge: ['seal', 'logo', 'pill'],
		docs: ['button', 'off'],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['center', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Grid', row: 'Row', lattice: 'Lattice' },
			hint: 'Grid: each framework with what it covers. Row: the badges alone. Lattice: a ruled lattice of badges beside the heading.'
		},
		count: { label: 'Frameworks' },
		badge: {
			label: 'Badge',
			values: { seal: 'Seal', logo: 'Framework mark', pill: 'Pill' },
			hint: 'A round seal with a ribbon, a glyph tile with the framework code, or a pill with a check.'
		},
		docs: {
			label: 'Reports',
			values: { button: 'Button', off: 'Off' },
			hint: 'An action to request the audit reports, with a link to the Trust Center.'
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
			id: 'lattice-lines',
			text: 'A lattice draws its own lines and holds its heading at the start (canonical: no cards, start)',
			test: (p) => p.layout !== 'lattice' || (p.cards === 'ghost' && p.align === 'start')
		},
		{
			id: 'lattice-pill',
			text: 'A pill is a label, not a badge to frame: lattice cells hold seals or framework marks',
			test: (p) => p.layout !== 'lattice' || p.badge !== 'pill'
		},
		{
			id: 'row-logo-count',
			text: 'Framework marks are wide lockups: one row holds four of them',
			test: (p) => p.layout !== 'row' || p.badge !== 'logo' || p.count === 4
		},
		{
			id: 'row-pill-cards',
			text: 'A pill already has its edge: a row of pills sits bare',
			test: (p) => p.layout !== 'row' || p.badge !== 'pill' || p.cards === 'ghost'
		},
		{
			id: 'tint-lines',
			text: 'Hairlines and soft fills match a tint band and vanish: no lattice, bare or solid badges on tint',
			test: (p) =>
				p.tone !== 'tint' ||
				(p.layout !== 'lattice' && (p.cards === 'ghost' || p.cards === 'solid'))
		},
		{
			id: 'brand-cards',
			text: 'Outlines and soft fills read as neutral ink on brand colour: bare or solid badges there',
			test: (p) => p.tone !== 'brand' || p.cards === 'ghost' || p.cards === 'solid'
		},
		...backdropRules
	]
};

export const complianceOverview: SectionType = {
	id: 'compliance-overview',
	category: 'compliance',
	title: 'Security overview',
	description:
		'The security story behind the badges: practices beside a live posture card, three or four pillars, or a board of framework statuses, closed by a Trust Center link or the security pack.',
	file: 'compliance/ComplianceOverview.svelte',
	dims: {
		layout: ['split', 'pillars', 'status'],
		pillars: [4, 3],
		status: ['off', 'frameworks'],
		cta: ['trust-center', 'none', 'pack'],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { split: 'Split', pillars: 'Pillars', status: 'Status board' },
			hint: 'Split: practices beside a security posture card. Pillars: one column per practice. Status board: one card per framework, the next audit last.'
		},
		pillars: {
			label: 'Items',
			hint: 'Practices in a split or pillars; frameworks on a status board.'
		},
		status: {
			label: 'Framework line',
			values: { off: 'Off', frameworks: 'On' },
			hint: 'A line of frameworks and their status under the practices.'
		},
		cta: {
			label: 'Closing',
			values: { 'trust-center': 'Trust Center', none: 'None', pack: 'Security pack' },
			hint: 'Trust Center: two actions. Security pack: a card listing what the download holds.'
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
			id: 'split-start',
			text: 'Copy beside a vignette reads flush start (canonical)',
			test: (p) => p.layout !== 'split' || p.align === 'start'
		},
		{
			id: 'status-board',
			text: 'A status board already lists the frameworks: no second line of them (canonical: off)',
			test: (p) => p.layout !== 'status' || p.status === 'off'
		},
		{
			id: 'status-cards',
			text: 'Framework statuses stand on cards: a status board needs outline, soft or solid',
			test: (p) => p.layout !== 'status' || p.cards !== 'ghost'
		},
		{
			id: 'split-room',
			text: 'Beside the posture card, three practices and their framework line fit; four leave no room for the line',
			test: (p) => p.layout !== 'split' || p.pillars === 3 || p.status === 'off'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: bare or solid cards on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'brand-cards',
			text: 'Outlines and soft fills read as neutral ink on brand colour: bare or solid cards there',
			test: (p) => p.tone !== 'brand' || p.cards === 'ghost' || p.cards === 'solid'
		},
		...backdropRules
	]
};

export const sectionTypes = [complianceBadges, complianceOverview];
