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

export const issuesCovers: SectionType = {
	id: 'issues-covers',
	category: 'issues',
	title: 'Issue covers',
	description:
		'Magazine covers drawn from tokens and photos (a masthead set to the cover’s width, the issue rule, a cover line) fanned beside the heading, in a row, standing on a shelf, or one large cover with its contents and back issues.',
	file: 'issues/IssuesCovers.svelte',
	dims: {
		arrangement: ['fanned', 'row', 'shelf', 'single'],
		count: [3, 4, 5],
		cover: ['block', 'photo', 'type'],
		palette: ['mixed', 'single'],
		cta: ['button', 'link', 'none'],
		align: ['start', 'center'],
		headline: ['h1', 'h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		arrangement: {
			label: 'Arrangement',
			values: { fanned: 'Fanned', row: 'Row', shelf: 'Shelf', single: 'Single + details' },
			hint: 'Fanned beside the heading, a row with captions, a shelf led by the newest issue, or one cover with its contents.'
		},
		count: {
			label: 'Covers',
			hint: 'Issues shown; a single cover lists the rest as back issues.'
		},
		cover: {
			label: 'Cover style',
			values: { block: 'Colour block', photo: 'Photo', type: 'Type only' },
			hint: 'Shapes in the cover’s ink, a photograph under a veil, or a giant issue numeral.'
		},
		palette: {
			label: 'Palette',
			values: { mixed: 'Mixed', single: 'Primary' },
			hint: 'Mixed: covers cycle primary, ink and muted. Primary: one colour for the run.'
		},
		cta: {
			label: 'Call to action',
			values: { button: 'Subscribe button', link: 'Link', none: 'None' }
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'split-start',
			text: 'A fan or a single cover sits beside its text, which stays flush left',
			test: (p) => (p.arrangement !== 'fanned' && p.arrangement !== 'single') || p.align === 'start'
		},
		{
			id: 'photo-palette',
			text: 'Photo covers take their colour from the photograph (canonical: mixed)',
			test: (p) => p.cover !== 'photo' || p.palette === 'mixed'
		},
		{
			id: 'fan-headline',
			text: 'Beside a fan the heading keeps five columns: H2 or H3',
			test: (p) => p.arrangement !== 'fanned' || p.headline !== 'h1'
		},
		{
			id: 'fan-count',
			text: 'Five covers crowd a fan into slivers: a fan holds three or four',
			test: (p) => p.arrangement !== 'fanned' || p.count !== 5
		},
		{
			id: 'row-count',
			text: 'A row of five covers shrinks each below its cover line: rows hold three or four',
			test: (p) => p.arrangement !== 'row' || p.count !== 5
		},
		{
			id: 'single-cta',
			text: 'A single cover is the offer itself: it always ends on an action',
			test: (p) => p.arrangement !== 'single' || p.cta !== 'none'
		},
		{
			id: 'covers-backdrop',
			text: 'Covers are already the colour: a pattern behind them is only a faint glow or nothing',
			test: (p) => p.backdrop === 'none' || p.backdrop === 'glow' || p.arrangement === 'shelf'
		},
		...backdropRules
	]
};

export const issuesSubscribe: SectionType = {
	id: 'issues-subscribe',
	category: 'issues',
	title: 'Journal subscription',
	description:
		'Subscribe to the journal: a signup beside fanned covers or a ruled list of recent issues, three small publications in one offer, or a masthead band over a photograph. Prices as a line or a print/digital switch, with an optional consent.',
	file: 'issues/IssuesSubscribe.svelte',
	dims: {
		layout: ['covers', 'list', 'trio', 'masthead'],
		aside: ['end', 'start'],
		price: ['line', 'toggle', 'none'],
		action: ['email', 'button'],
		consent: ['note', 'checkbox', 'none'],
		align: ['start', 'center'],
		headline: ['h1', 'h2', 'h3'],
		tone: ['plain', 'muted', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				covers: 'Beside covers',
				list: 'Beside issues',
				trio: 'Three publications',
				masthead: 'Masthead band'
			},
			hint: 'The signup beside a fan of covers or a ruled issue list, over three publication covers, or under a masthead band.'
		},
		aside: {
			label: 'Aside',
			values: { end: 'End', start: 'Start' },
			hint: 'Which side the covers, the list or the photograph take.'
		},
		price: {
			label: 'Price',
			values: { line: 'Line', toggle: 'Edition switch', none: 'None' },
			hint: 'Edition switch: print, digital or both, with the price that follows.'
		},
		action: {
			label: 'Action',
			values: { email: 'Email field', button: 'Buttons' }
		},
		consent: {
			label: 'Consent',
			values: { note: 'Note', checkbox: 'Checkbox', none: 'None' },
			hint: 'Under an email field: a reassurance line, or a box for the extra newsletter.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'split-start',
			text: 'A signup beside covers, a list or a photograph stays flush left',
			test: (p) => p.layout === 'trio' || p.align === 'start'
		},
		{
			id: 'aside-canonical',
			text: 'Three publications stand in one row: the aside does not apply (canonical: End)',
			test: (p) => p.layout !== 'trio' || p.aside === 'end'
		},
		{
			id: 'consent-email',
			text: 'Consent belongs to an email field: buttons alone carry none',
			test: (p) => p.action === 'email' || p.consent === 'none'
		},
		{
			id: 'split-headline',
			text: 'An H1 needs more than the five columns a list or a masthead leaves the signup',
			test: (p) => p.headline !== 'h1' || p.layout === 'covers' || p.layout === 'trio'
		},
		{
			id: 'masthead-headline',
			text: 'Under a masthead band the wordmark leads: the heading steps down to H3',
			test: (p) => p.layout !== 'masthead' || p.headline === 'h3'
		},
		{
			id: 'masthead-backdrop',
			text: 'A colour band and a photograph fill the section: no backdrop behind them',
			test: (p) => p.layout !== 'masthead' || p.backdrop === 'none'
		},
		{
			id: 'list-backdrop',
			text: 'Hairline issue rows over grid or dot lines read as noise: a list sits over a glow, a mesh or nothing',
			test: (p) => p.layout !== 'list' || (p.backdrop !== 'grid' && p.backdrop !== 'dots')
		},
		...backdropRules
	]
};

export const sectionTypes = [issuesCovers, issuesSubscribe];
