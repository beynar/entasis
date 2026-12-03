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

/** Old contact values: a link folds into the bar, the lightest surface that still reaches a person. */
const contactToSupport = (contact: unknown) =>
	contact === 'card' ? 'card' : contact === 'link' ? 'bar' : 'none';

const backdropReset = { backdrop: 'none', fade: 'center' };

export const faqSplit: SectionType = {
	id: 'faq-split',
	category: 'faq',
	title: 'Accordion questions',
	description:
		'Questions that open one at a time: a centred column, a header beside them, or sorted into topics behind tabs, pills or a side navigation, with an optional search and a way to reach a person.',
	file: 'faq/FaqSplit.svelte',
	dims: {
		layout: ['centered', 'split', 'categories'],
		nav: ['tabs', 'sidebar', 'pills'],
		search: [false, true],
		style: ['classic', 'outline', 'card'],
		support: ['none', 'card', 'bar', 'channels'],
		count: [6, 4],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { centered: 'Centred column', split: 'Split', categories: 'Topics' },
			hint: 'One centred column under the heading, the heading beside the questions, or questions sorted into topics.'
		},
		nav: {
			label: 'Topic navigation',
			values: { tabs: 'Tabs', sidebar: 'Side navigation', pills: 'Centred pills' },
			hint: 'How topics are picked: underlined tabs from the start edge, a column beside the answers, or centred pills.'
		},
		search: {
			label: 'Search',
			values: booleanValues,
			hint: 'A field that filters the questions as you type; with topics, it searches all of them.'
		},
		style: {
			label: 'Accordion',
			values: { classic: 'Classic', outline: 'Outline', card: 'Card' },
			hint: 'The Accordion variant.'
		},
		support: {
			label: 'Support',
			values: { none: 'None', card: 'Card', bar: 'Contact bar', channels: 'Channels' },
			hint: 'A way to ask what the list does not answer: a card beside the questions, a bar under them, or three channels.'
		},
		count: { label: 'Questions', hint: 'Topics always hold four questions each.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		// Centring follows the layout: a centred column and centred pills; everything else reads
		// from the start edge.
		align:
			p.layout === 'centered' || (p.layout === 'categories' && p.nav === 'pills')
				? 'center'
				: 'start',
		// A side navigation is 3 columns, 4 when a support card sits under it.
		navCols: p.support === 'card' ? 4 : 3
	}),
	aliases: {
		'faq-categories': (p) => {
			const nav =
				p.layout === 'sidebar'
					? 'sidebar'
					: p.nav === 'pill' || p.align === 'center'
						? 'pills'
						: 'tabs';
			const support = contactToSupport(p.contact);
			return {
				layout: 'categories',
				nav,
				search: Boolean(p.search),
				style: p.style,
				// Centred pills have no side for a card: it becomes the bar under the answers.
				support: nav === 'pills' && support === 'card' ? 'bar' : support,
				count: 4,
				headline: nav === 'sidebar' ? 'h3' : p.headline,
				tone: p.tone,
				density: p.density,
				...backdropReset
			};
		},
		'faq-support': (p) => {
			const layout = p.align === 'start' ? 'split' : 'centered';
			const support = p.support ?? 'none';
			return {
				layout,
				nav: 'tabs',
				search: Boolean(p.search),
				style: p.style,
				support,
				count: layout === 'split' && support === 'channels' ? 6 : p.count,
				headline: p.headline,
				tone: p.tone,
				density: p.density,
				...backdropReset
			};
		}
	},
	rules: [
		{
			id: 'nav-canonical',
			text: 'Topic navigation only applies to questions sorted into topics (canonical: Tabs)',
			test: (p) => p.layout === 'categories' || p.nav === 'tabs'
		},
		{
			id: 'topic-count',
			text: 'Every topic holds four questions: the count does not apply (canonical: 4)',
			test: (p) => p.layout !== 'categories' || p.count === 4
		},
		{
			id: 'centred-card',
			text: 'A centred column has no side for a support card: it closes on a bar or channels instead',
			test: (p) => p.support !== 'card' || (p.layout !== 'centered' && p.nav !== 'pills')
		},
		{
			id: 'split-balance',
			text: 'Beside the questions, a support card or the channels lengthen the header column: they pair with six questions',
			test: (p) =>
				p.layout !== 'split' || (p.support !== 'card' && p.support !== 'channels') || p.count === 6
		},
		{
			id: 'h2-room',
			text: 'Beside a side navigation the heading spans 8 columns, under an H2 it crowds the topics: side navigation takes an H3',
			test: (p) => p.layout !== 'categories' || p.nav !== 'sidebar' || p.headline === 'h3'
		},
		{
			id: 'tint-raised',
			text: 'On a tint, row rules and outlines match the surface: the questions take raised cards',
			test: (p) => p.tone !== 'tint' || p.style === 'card'
		},
		...backdropRules
	]
};

export const faqGrid: SectionType = {
	id: 'faq-grid',
	category: 'faq',
	title: 'Answer grid',
	description:
		'Every answer open at once: cells in two or three columns, cells led by topic icons, one line per question, or a question list beside an answer panel.',
	file: 'faq/FaqGrid.svelte',
	dims: {
		layout: ['grid', 'icons', 'list', 'panel'],
		columns: [2, 3],
		count: [6, 4],
		numbered: [false, true],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		divider: [true, false],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { grid: 'Cells', icons: 'Icon cells', list: 'List', panel: 'Answer panel' },
			hint: 'Answers in a grid, the same grid led by topic icons, one per line beside its question, or a list of questions that opens one answer in a panel.'
		},
		columns: { label: 'Columns', hint: 'Cells only.' },
		count: { label: 'Questions' },
		numbered: {
			label: 'Numbers',
			values: { false: 'Off', true: 'Mono' },
			hint: 'A mono index before each question.'
		},
		cards: {
			label: 'Cards',
			values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card variant of every cell, of the card a list sits on, or of the answer panel.'
		},
		divider: {
			label: 'Divider',
			values: booleanValues,
			hint: 'A hairline over each cell without a card, between list lines, or between the questions of a panel.'
		},
		align: { ...alignMeta, hint: 'The header; answers always read from the start.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		rows:
			p.layout === 'grid' || p.layout === 'icons'
				? Number(p.count) / Number(p.columns)
				: Number(p.count)
	}),
	rules: [
		{
			id: 'full-rows',
			text: 'Cells fill every row: the count divides by the columns',
			test: (p) => Number.isInteger(p.rows)
		},
		{
			id: 'columns-canonical',
			text: 'A list and a panel run one question per line, so columns do not apply (canonical: 2)',
			test: (p) => p.layout === 'grid' || p.layout === 'icons' || p.columns === 2
		},
		{
			id: 'list-marked',
			text: 'Lines in a list need a marker to start them: a divider or a number',
			test: (p) => p.layout !== 'list' || p.divider === true || p.numbered === true
		},
		{
			id: 'divider-ghost',
			text: 'In a grid, a divider only applies to cells without cards',
			test: (p) =>
				(p.layout !== 'grid' && p.layout !== 'icons') || !p.divider || p.cards === 'ghost'
		},
		{
			id: 'icon-marker',
			text: 'A topic icon already marks where a cell starts: icon cells take no divider',
			test: (p) => p.layout !== 'icons' || !p.divider
		},
		{
			id: 'panel-surface',
			text: 'The answer panel needs a surface to read as one: it takes an outline, soft or solid card',
			test: (p) => p.layout !== 'panel' || p.cards !== 'ghost'
		},
		{
			id: 'panel-room',
			text: 'Four questions leave the list shorter than its answer: the panel shows six',
			test: (p) => p.layout !== 'panel' || p.count === 6
		},
		{
			id: 'tint-cards',
			text: 'On a tint, outline rings and soft fills match the surface: solid cards or no chrome',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid' || p.cards === 'ghost'
		},
		{
			id: 'muted-rules',
			text: 'Dividers are muted hairlines that vanish on a tint or a soft fill',
			test: (p) => !p.divider || (p.tone !== 'tint' && p.cards !== 'soft')
		},
		...backdropRules
	]
};

export const sectionTypes = [faqSplit, faqGrid];
