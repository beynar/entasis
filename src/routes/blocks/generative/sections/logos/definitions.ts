import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

const cardsMeta = {
	label: 'Cells',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card every logo cell sits in; a ruled grid and a table draw their own lines.'
};

/** The legal strip closest to an old marquee, so saved pages keep their band. */
const fromMarquee = (p: Params): Params => {
	const tone = String(p.tone ?? 'plain');
	const inline = p.layout === 'inline';
	const ruled = p.cells === 'ruled' && tone !== 'tint';
	return {
		motion: 'marquee',
		rows: p.rows === 1 ? 1 : 2,
		cells: ruled ? 'ruled' : p.cells === 'tiles' ? 'boxed' : 'bare',
		layout: inline ? 'beside' : p.heading === 'title' ? 'title' : 'label',
		subject: 'customers',
		treatment: 'muted',
		align: inline ? 'start' : p.align === 'start' ? 'start' : 'center',
		tone,
		density: p.density === 'normal' ? 'normal' : 'compact',
		backdrop: 'none',
		fade: 'center'
	};
};

export const logosStrip: SectionType = {
	id: 'logos-strip',
	category: 'logos',
	title: 'Logo strip',
	description:
		'A thin proof band of customers, backers or press: one or two rows of marks, still or drifting, bare, ruled, boxed or in pills, under a label or title or beside one.',
	file: 'logos/LogosStrip.svelte',
	dims: {
		layout: ['label', 'marks', 'title', 'beside', 'divided'],
		motion: ['static', 'marquee'],
		rows: [1, 2],
		cells: ['bare', 'ruled', 'boxed', 'pills'],
		subject: ['customers', 'backers', 'press'],
		treatment: ['muted', 'accent'],
		align: ['center', 'start'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['compact', 'normal'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				label: 'Label above',
				marks: 'Marks only',
				title: 'Title above',
				beside: 'Label beside',
				divided: 'Label beside, ruled'
			},
			hint: 'Beside: a short label holds three columns and the marks run in the other nine.'
		},
		motion: {
			label: 'Motion',
			values: { static: 'Still', marquee: 'Marquee' },
			hint: 'A marquee loops the marks past the edge of the band and pauses on hover; two rows drift slowly against each other.'
		},
		rows: { label: 'Rows' },
		cells: {
			label: 'Cells',
			values: { bare: 'Bare', ruled: 'Ruled', boxed: 'Boxed', pills: 'Pills' },
			hint: 'Ruled: one hairline band split into cells. Boxed: each mark on a recessed tile. Pills: rounded chips; backers add the round they led.'
		},
		subject: {
			label: 'Roster',
			values: { customers: 'Customers', backers: 'Backers', press: 'Press' },
			hint: 'Whose marks the band shows, and what its label says about them.'
		},
		treatment: {
			label: 'Treatment',
			values: { muted: 'Muted', accent: 'Accent glyphs' },
			hint: 'Muted marks recede; accent marks take full ink with primary glyphs.'
		},
		align: alignMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// A strip's title is a quiet claim, one step under a section heading.
	derive: (p: Params): Params => (p.layout === 'title' ? { headline: 'h3' } : {}),
	aliases: { 'logos-marquee': fromMarquee },
	rules: [
		{
			id: 'beside-align',
			text: 'A label beside the marks reads flush start (canonical)',
			test: (p) => (p.layout !== 'beside' && p.layout !== 'divided') || p.align === 'start'
		},
		{
			id: 'marks-align',
			text: 'Without a heading there is nothing to align: marks alone stay centred (canonical)',
			test: (p) => p.layout !== 'marks' || p.align === 'center'
		},
		{
			id: 'tint-hairlines',
			text: 'Neutral hairlines match a tint band and vanish: no ruled cells and no ruled label on tint',
			test: (p) => p.tone !== 'tint' || (p.cells !== 'ruled' && p.layout !== 'divided')
		},
		{
			id: 'brand-muted',
			text: 'Accent glyphs are primary-coloured and vanish on brand colour: brand strips stay muted',
			test: (p) => p.tone !== 'brand' || p.treatment === 'muted'
		},
		{
			id: 'pills-press',
			text: 'Mastheads are type set wide: press reads bare, ruled or boxed, never squeezed into pills',
			test: (p) => p.subject !== 'press' || p.cells !== 'pills'
		},
		{
			id: 'beside-two-rows',
			text: 'Beside a label, two still rows of pills crowd nine columns: pills beside a label run in one row or drift',
			test: (p) =>
				!(p.layout === 'beside' || p.layout === 'divided') ||
				p.cells !== 'pills' ||
				p.rows === 1 ||
				p.motion === 'marquee'
		},
		...backdropRules
	]
};

/** The legal wall closest to an old outcomes section, so saved pages keep their customers. */
const fromOutcomes = (p: Params): Params => {
	const tone = String(p.tone ?? 'plain');
	const quote = p.proof === 'quote';
	const side = p.header === 'side';
	const layout =
		tone === 'tint'
			? 'grid'
			: p.layout === 'list'
				? 'table'
				: p.layout === 'grid'
					? 'ruled'
					: 'grid';
	const columns = layout === 'table' ? 4 : side || quote ? 3 : Number(p.columns) === 4 ? 4 : 3;
	const cards =
		layout !== 'grid'
			? 'ghost'
			: tone === 'tint'
				? 'solid'
				: p.cards === 'ghost'
					? 'outline'
					: String(p.cards ?? 'outline');
	return {
		layout,
		columns,
		cards,
		caption: quote ? 'quote' : 'metric',
		header: side ? 'side' : layout !== 'table' && p.align === 'center' ? 'center' : 'start',
		tone,
		density: String(p.density ?? 'normal'),
		backdrop: 'none',
		fade: 'center'
	};
};

export const logosGrid: SectionType = {
	id: 'logos-grid',
	category: 'logos',
	title: 'Logo wall',
	description:
		'A heading over a wall of customers: an even or ruled grid, offset bricks, a featured customer, or a table, each cell captioned with a result, a quote, an award or a year.',
	file: 'logos/LogosGrid.svelte',
	dims: {
		layout: ['grid', 'ruled', 'brick', 'spotlight', 'table'],
		columns: [4, 3, 6],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		caption: ['none', 'metric', 'quote', 'award', 'year'],
		header: ['center', 'start', 'side'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['compact', 'normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				grid: 'Even grid',
				ruled: 'Ruled grid',
				brick: 'Offset bricks',
				spotlight: 'Featured customer',
				table: 'Table'
			},
			hint: 'Ruled: hairline cells in one frame. Bricks: every other row sits half a cell in. Featured: one customer and its quote take a 2 × 2 cell. Table: one row per customer with its industry.'
		},
		columns: { label: 'Columns', hint: 'Cells across a wide wall; a table keeps its own columns.' },
		cards: cardsMeta,
		caption: {
			label: 'Caption',
			values: {
				none: 'None',
				metric: 'Metric',
				quote: 'Quote',
				award: 'Award',
				year: 'Year'
			},
			hint: 'What each customer carries: the result it measured, a line from its team, the customer award it won, or the year it joined. Metric and quote cells link to the story.'
		},
		header: {
			label: 'Header',
			values: { center: 'Above, centred', start: 'Above, flush', side: 'Beside, sticky' },
			hint: 'Beside: the heading keeps four columns and holds still while the wall scrolls past.'
		},
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// A compact wall speaks one step quieter.
	derive: (p: Params) => ({ headline: p.density === 'compact' ? 'h3' : 'h2' }),
	aliases: { 'logos-outcomes': fromOutcomes },
	rules: [
		{
			id: 'drawn-lines',
			text: 'A ruled grid and a table draw their own lines: no card on top (canonical: none)',
			test: (p) => (p.layout !== 'ruled' && p.layout !== 'table') || p.cards === 'ghost'
		},
		{
			id: 'spotlight-cells',
			text: 'A featured card only lines up with cells that have edges: no bare marks around it',
			test: (p) => p.layout !== 'spotlight' || p.cards !== 'ghost'
		},
		{
			id: 'table-columns',
			text: 'A table keeps its own columns (canonical: 4)',
			test: (p) => p.layout !== 'table' || p.columns === 4
		},
		{
			id: 'table-start',
			text: 'A table reads from its first column: its heading sits flush or beside, never centred',
			test: (p) => p.layout !== 'table' || p.header !== 'center'
		},
		{
			id: 'side-room',
			text: 'A side header leaves the wall eight columns: three cells across',
			test: (p) => p.header !== 'side' || p.layout === 'table' || p.columns === 3
		},
		{
			id: 'spotlight-room',
			text: 'A 2 × 2 featured cell needs at least two cells beside it: three or four across',
			test: (p) => p.layout !== 'spotlight' || p.columns !== 6
		},
		{
			id: 'quote-room',
			text: 'A quote needs a cell a third of the wall wide: three across',
			test: (p) => p.caption !== 'quote' || p.layout === 'table' || p.columns === 3
		},
		{
			id: 'six-across',
			text: 'Six across leaves room for a mark and a year at most',
			test: (p) => p.columns !== 6 || p.caption === 'none' || p.caption === 'year'
		},
		{
			id: 'brick-captions',
			text: 'Bricks are small offset tiles: a mark alone, or with its year',
			test: (p) => p.layout !== 'brick' || p.caption === 'none' || p.caption === 'year'
		},
		{
			id: 'spotlight-quote',
			text: 'The featured customer already carries the quote: the other cells caption something else',
			test: (p) => p.layout !== 'spotlight' || p.caption !== 'quote'
		},
		{
			id: 'tint-lines',
			text: 'Hairlines and soft fills match a tint band and vanish: no ruled grid or table, bare or solid cells on tint',
			test: (p) =>
				p.tone !== 'tint' ||
				(p.layout !== 'ruled' &&
					p.layout !== 'table' &&
					(p.cards === 'ghost' || p.cards === 'solid'))
		},
		...backdropRules
	]
};

export const sectionTypes = [logosStrip, logosGrid];
