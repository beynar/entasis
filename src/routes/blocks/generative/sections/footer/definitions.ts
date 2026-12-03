import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

/**
 * Link columns sit on whole grid columns. Beside the brand column, two or three link columns take
 * 6 grid columns after a one-column gap, and four take 8; stacked, the links share all 12; centred,
 * they collapse into one row and take no columns.
 */
export const linkSpans = (p: Params) => {
	const columns = Number(p.columns);
	if (p.layout === 'stacked') return { brandCols: 12, gapCols: 0, linkCols: 12 };
	if (p.layout === 'centered') return { brandCols: 12, gapCols: 0, linkCols: 0 };
	const brandCols = columns >= 4 ? 4 : 5;
	const rest = 12 - brandCols;
	const gapCols = rest % columns;
	return { brandCols, gapCols, linkCols: rest - gapCols };
};

export const footerColumns: SectionType = {
	id: 'footer-columns',
	category: 'footer',
	title: 'Link columns',
	description:
		'Brand and two to five link columns on the 12-column grid, side by side, stacked, or centred, with an optional action or newsletter band above and a bottom bar with legal links and a language switch.',
	file: 'footer/FooterColumns.svelte',
	placement: 'bottom',
	dims: {
		layout: ['split', 'stacked', 'centered'],
		action: ['none', 'cta', 'newsletter', 'field'],
		columns: [4, 3, 5, 2],
		extras: ['socials', 'status', 'apps'],
		bottom: ['legal', 'simple', 'locale'],
		mobile: ['accordion', 'list'],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { split: 'Brand beside links', stacked: 'Brand over links', centered: 'Centred' },
			hint: 'Stacked runs the brand row across the top; centred trades the columns for one row of links.'
		},
		action: {
			label: 'Action',
			values: {
				none: 'None',
				cta: 'Call-to-action band',
				newsletter: 'Newsletter band',
				field: 'Email field'
			},
			hint: 'A band is a first tier ruled off above the links; the field sits with the brand.'
		},
		columns: {
			label: 'Link columns',
			hint: 'Legal joins as the fifth column, and leaves the bottom bar.'
		},
		extras: {
			label: 'Brand extras',
			values: { socials: 'Socials', status: 'Socials + status', apps: 'App badges' },
			hint: 'What sits with the brand: social links, a live status badge, or store badges.'
		},
		bottom: {
			label: 'Bottom bar',
			values: { simple: 'Copyright', legal: 'Copyright + legal', locale: 'Legal + language' }
		},
		mobile: {
			label: 'On phones',
			values: { list: 'Two-up list', accordion: 'Accordion' },
			hint: 'How the link columns fold below the section breakpoint.'
		},
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: linkSpans,
	aliases: {
		'footer-mega': (p) => ({
			layout: p.layout === 'stacked' ? 'stacked' : 'split',
			action: p.top === 'cta' || p.top === 'newsletter' ? p.top : 'none',
			columns: p.layout === 'stacked' ? Number(p.columns) : 4,
			extras: p.status ? 'status' : 'socials',
			bottom: p.language ? 'locale' : Number(p.columns) === 5 ? 'simple' : 'legal',
			mobile: p.tone === 'brand' ? 'list' : 'accordion',
			tone: p.tone,
			// A band keeps its air: the compact mega footer opens at normal padding.
			density: p.top !== 'none' && p.density === 'compact' ? 'normal' : p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'split-columns',
			text: 'Beside the brand column there is room for four link columns at most: five need the stacked row',
			test: (p) => p.layout !== 'split' || Number(p.columns) <= 4
		},
		{
			id: 'stacked-tracks',
			text: 'Stacked, the link columns share all 12 grid columns: three to five of them, since two would float 6 columns apart',
			test: (p) => p.layout !== 'stacked' || Number(p.columns) >= 3
		},
		{
			id: 'centered-canonical',
			text: 'A centred footer shows one row of links, not columns, so nothing folds on phones (canonical: 4 columns, two-up list)',
			test: (p) => p.layout !== 'centered' || (Number(p.columns) === 4 && p.mobile === 'list')
		},
		{
			id: 'legal-once',
			text: 'Legal links appear once: with a fifth Legal column the bottom bar keeps only the copyright and, optionally, the language switch',
			test: (p) => Number(p.columns) < 5 || p.bottom !== 'legal'
		},
		{
			id: 'brand-no-form',
			text: 'On a brand surface the footer closes on a call to action: an email field there repeats the newsletter and loses its edge',
			test: (p) => p.tone !== 'brand' || p.action === 'none' || p.action === 'cta'
		},
		{
			id: 'brand-accordion',
			text: 'Accordion titles are set in neutral ink: on a brand surface the columns stay a list',
			test: (p) => p.tone !== 'brand' || p.mobile === 'list'
		},
		{
			id: 'accordion-depth',
			text: 'Two link groups already sit side by side on a phone: the accordion is for three or more',
			test: (p) => p.mobile !== 'accordion' || Number(p.columns) >= 3
		},
		{
			id: 'band-air',
			text: 'A band above the links is a second tier: compact padding squeezes the two together',
			test: (p) => (p.action !== 'cta' && p.action !== 'newsletter') || p.density !== 'compact'
		},
		{
			id: 'centered-band',
			text: 'A centred footer reads down one axis: a band beside it would pull to the start edge, so it takes the field or nothing',
			test: (p) => p.layout !== 'centered' || p.action === 'none' || p.action === 'field'
		},
		...backdropRules
	]
};

export const footerStatement: SectionType = {
	id: 'footer-statement',
	category: 'footer',
	title: 'Statement footer',
	description:
		'An oversized wordmark or sentence on the theme type scale, above, below, or beside compact links, down to a single row of wordmark, links and fine print.',
	file: 'footer/FooterStatement.svelte',
	placement: 'bottom',
	dims: {
		layout: ['stacked', 'closing', 'beside', 'row'],
		statement: ['wordmark', 'giant', 'sentence', 'none'],
		links: ['row', 'columns'],
		align: ['start', 'center'],
		meta: ['none', 'status', 'clock', 'address'],
		trail: ['socials', 'none', 'top', 'both'],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				stacked: 'Statement above links',
				closing: 'Statement below links',
				beside: 'Links beside',
				row: 'One row'
			},
			hint: 'Beside sets the statement in 7 columns; one row is a compact bar with no statement.'
		},
		statement: {
			label: 'Statement',
			values: {
				wordmark: 'Wordmark',
				giant: 'Giant wordmark',
				sentence: 'Sentence',
				none: 'None'
			},
			hint: 'A step of the theme type scale, capped by the section width.'
		},
		links: {
			label: 'Links',
			values: { row: 'Row', columns: 'Columns' },
			hint: 'Beside the statement, a row of links becomes a single list.'
		},
		align: alignMeta,
		meta: {
			label: 'Fine print',
			values: { none: 'None', status: 'Status', clock: 'Studio clock', address: 'Address' },
			hint: 'What sits beside the copyright: a live status, the studio’s local time, or its address.'
		},
		trail: {
			label: 'Trailing',
			values: { none: 'None', socials: 'Socials', top: 'Back to top', both: 'Both' }
		},
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	aliases: {
		'footer-compact': (p) => ({
			layout: p.arrangement === 'spread' ? 'row' : 'stacked',
			statement: 'none',
			links: 'row',
			align: p.arrangement === 'stacked' ? 'center' : 'start',
			meta: p.status && p.arrangement !== 'spread' ? 'status' : 'none',
			trail: p.socials ? (p.backToTop ? 'both' : 'socials') : p.backToTop ? 'top' : 'none',
			tone: p.tone,
			density: p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'row-bar',
			text: 'One row is a compact bar: the logo stands in for the statement, the links stay a row, and it reads from the start edge (canonical: none, row, start)',
			test: (p) =>
				p.layout !== 'row' || (p.statement === 'none' && p.links === 'row' && p.align === 'start')
		},
		{
			id: 'row-room',
			text: 'One row holds the wordmark, four links and the fine print: an address, or socials with back to top beside a status, crowd it',
			test: (p) =>
				p.layout !== 'row' || (p.meta !== 'address' && (p.trail !== 'both' || p.meta === 'none'))
		},
		{
			id: 'row-no-backdrop',
			text: 'A one-row bar has no room for a backdrop (canonical: none)',
			test: (p) => p.layout !== 'row' || p.backdrop === 'none'
		},
		{
			id: 'statement-needed',
			text: 'Below or beside the links there must be a statement: without one, the footer is the stacked links alone',
			test: (p) => (p.layout !== 'closing' && p.layout !== 'beside') || p.statement !== 'none'
		},
		{
			id: 'center-row',
			text: 'A centred footer takes a single row of links: columns read from the start edge',
			test: (p) => p.align !== 'center' || p.links === 'row'
		},
		{
			id: 'beside-start',
			text: 'Beside the links the statement reads from the start edge (canonical: start)',
			test: (p) => p.layout !== 'beside' || p.align === 'start'
		},
		{
			id: 'giant-room',
			text: 'A giant wordmark runs the full width: never in the 7 columns beside the links',
			test: (p) => p.layout !== 'beside' || p.statement !== 'giant'
		},
		{
			id: 'giant-air',
			text: 'A giant wordmark needs air around it: never compact',
			test: (p) => p.statement !== 'giant' || p.density !== 'compact'
		},
		{
			id: 'bare-stack',
			text: 'Without a statement, stacked links end on something: socials, back to top, or a line of fine print',
			test: (p) =>
				p.layout === 'row' || p.statement !== 'none' || p.trail !== 'none' || p.meta !== 'none'
		},
		{
			id: 'compact-bar',
			text: 'Comfortable padding around a single row leaves a tall empty band',
			test: (p) => p.layout !== 'row' || p.density !== 'comfortable'
		},
		...backdropRules
	]
};

export const sectionTypes = [footerColumns, footerStatement];
