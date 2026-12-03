import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Stat variant every metric shares; a ruled row sits in one card.'
};

export const statsRow: SectionType = {
	id: 'stats-row',
	category: 'stats',
	title: 'Metric row',
	description:
		'A heading over large numbers — a row, display-size figures, hairline columns, a grid or a bento — or beside them, with trends, meters, social proof and actions.',
	file: 'stats/StatsRow.svelte',
	dims: {
		layout: ['row', 'big', 'ruled', 'grid', 'bento', 'side'],
		indicator: ['none', 'trend', 'meter', 'avatars'],
		actions: [0, 1, 2],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				row: 'Row of four',
				big: 'Big numbers',
				ruled: 'Ruled columns',
				grid: 'Grid of six',
				bento: 'Bento',
				side: 'Beside heading'
			},
			hint: 'Big sets three display-size figures; bento makes the first metric a tall hero tile; beside sets the heading on the start side.'
		},
		indicator: {
			label: 'Indicator',
			values: { none: 'None', trend: 'Trend', meter: 'Meter', avatars: 'Avatars' },
			hint: 'A trend line or a meter under each metric, or a row of reviewers and a rating under the heading.'
		},
		actions: {
			label: 'Actions',
			values: { 0: 'None', 1: 'One', 2: 'Two' },
			hint: 'Buttons under the heading.'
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
			id: 'side-align',
			text: 'A heading beside the metrics reads flush start (canonical)',
			test: (p) => p.layout !== 'side' || p.align === 'start'
		},
		{
			id: 'bento-tiles',
			text: 'A bento is built from tiles: bare metrics have no edges to span, so it needs cards',
			test: (p) => p.layout !== 'bento' || p.cards !== 'ghost'
		},
		{
			id: 'bento-start',
			text: 'A bento hangs from its tall hero tile: it reads flush start',
			test: (p) => p.layout !== 'bento' || p.align === 'start'
		},
		{
			id: 'tint-cards',
			text: 'Outlines, soft fills, rules and meter tracks match a tint band and vanish: bare or solid metrics, and ruled columns or meters only in solid cards',
			test: (p) =>
				p.tone !== 'tint' ||
				p.cards === 'solid' ||
				(p.cards === 'ghost' && p.layout !== 'ruled' && p.indicator !== 'meter')
		},
		{
			id: 'brand-cards',
			text: 'Outline and soft cards draw in neutral ink that brand colour swallows, and so does a meter track: bare or solid metrics, meters in solid cards',
			test: (p) =>
				p.tone !== 'brand' ||
				p.cards === 'solid' ||
				(p.cards === 'ghost' && p.indicator !== 'meter')
		},
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart: bare, outline or solid metrics on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'big-bare',
			text: 'Display-size figures carry the band alone: no meter bars under them',
			test: (p) => p.layout !== 'big' || p.indicator !== 'meter'
		},
		...backdropRules
	]
};

const panelLayouts: Record<string, string> = { start: 'panel-start', end: 'panel-end' };

export const statsChart: SectionType = {
	id: 'stats-chart',
	category: 'stats',
	title: 'Metric chart',
	description:
		'One headline number over a real chart — area, line, bars, radial, radar or a race — with a year toggle and supporting metrics beside it, under it, or in a panel beside the heading.',
	file: 'stats/StatsChart.svelte',
	dims: {
		layout: ['split-start', 'split-end', 'stacked', 'panel-start', 'panel-end'],
		chart: ['area', 'line', 'bars', 'radial', 'radar', 'race'],
		toggle: ['none', 'period'],
		support: ['list', 'cards', 'meters'],
		cards: ['outline', 'ghost', 'soft', 'solid'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				'split-start': 'Chart beside metrics',
				'split-end': 'Metrics beside chart',
				stacked: 'Stacked',
				'panel-start': 'Panel beside heading',
				'panel-end': 'Heading beside panel'
			},
			hint: 'Split: an 8-column chart and a 4-column metric list under the heading. Panel: the chart and its metrics in 7 columns beside the heading.'
		},
		chart: {
			label: 'Chart',
			values: {
				area: 'Area',
				line: 'Line',
				bars: 'Bars',
				radial: 'Radial',
				radar: 'Radar',
				race: 'Race'
			},
			hint: 'Radial: shipped on time per quarter. Radar: a planning-health profile. Race: hours saved against other ways of planning.'
		},
		toggle: {
			label: 'Period toggle',
			values: { none: 'None', period: 'Year' },
			hint: 'A segmented control that swaps the chart between two years.'
		},
		support: {
			label: 'Metrics as',
			values: { list: 'Ruled list', cards: 'Cards', meters: 'Meters' },
			hint: 'Hairline rows, one card per metric, or rows with a meter bar.'
		},
		cards: { ...cardsMeta, hint: 'The Card variant of the chart panel and metric cards.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// The chart is the section's media: its side feeds the alternate-media page rule.
	derive: (p: Params): Params => ({
		mediaSide: p.layout === 'stacked' ? 'none' : String(p.layout).split('-')[1]
	}),
	aliases: {
		'stats-panel': (p) => ({
			layout: panelLayouts[String(p.mediaSide)] ?? 'panel-end',
			chart: 'bars',
			toggle: 'none',
			support: p.layout === 'list' ? 'list' : p.indicator === 'meter' ? 'meters' : 'cards',
			cards: p.cards ?? 'outline',
			headline: p.headline ?? 'h2',
			tone: p.tone ?? 'plain',
			density: p.density === 'comfortable' ? 'comfortable' : 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'muted-soft',
			text: 'A soft card on a muted band is two greys apart, and primary ink fails on it: outline or solid cards on muted',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		{
			id: 'cards-chrome',
			text: 'Metric cards need a card variant; a bare chart lists its metrics on hairlines or meters',
			test: (p) => p.support !== 'cards' || p.cards !== 'ghost'
		},
		{
			id: 'tint-cards',
			text: 'Hairlines, outlines, soft fills and meter tracks match a tint band and vanish: a solid panel and metric cards on tint',
			test: (p) => p.tone !== 'tint' || (p.cards === 'solid' && p.support === 'cards')
		},
		...backdropRules
	]
};

export const sectionTypes = [statsRow, statsChart];
