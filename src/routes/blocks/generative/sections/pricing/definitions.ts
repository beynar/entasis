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

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
	hint: 'The Card variant every plan shares, or the band holding them; a band can be drawn by its rules alone.'
};

/** One plan's columns beside the header, the header's span above the plans. */
const headerCols = (p: Params) => (p.layout !== 'split' ? 8 : Number(p.plans) === 1 ? 7 : 4);

export const pricingTiers: SectionType = {
	id: 'pricing-tiers',
	category: 'pricing',
	title: 'Plan cards',
	description:
		'One to four plans as cards, in one ruled band, or beside the header, with a recommended plan that rings, inverts or lifts, and billing, seat or add-on controls that move every price.',
	file: 'pricing/PricingTiers.svelte',
	dims: {
		plans: [3, 2, 4, 1],
		layout: ['columns', 'band', 'split'],
		featured: ['ring', 'inverted', 'raised'],
		controls: ['none', 'tabs', 'toggle', 'seats', 'addons'],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		plans: {
			label: 'Plans',
			hint: 'One plan is Team on its own; two start free; three skip Business; four show every tier.'
		},
		layout: {
			label: 'Layout',
			values: { columns: 'Cards', band: 'Band', split: 'Beside header' },
			hint: 'A card per plan under the header, every plan in one ruled band, or the plans beside the header. One plan in a band shares it with what it includes.'
		},
		featured: {
			label: 'Recommended plan',
			values: { ring: 'Ring', inverted: 'Inverted', raised: 'Raised' },
			hint: 'Team: ringed in the primary colour, filled with it, or lifted above the others under a ribbon.'
		},
		controls: {
			label: 'Controls',
			values: {
				none: 'None',
				tabs: 'Billing tabs',
				toggle: 'Billing switch',
				seats: 'Seat slider',
				addons: 'Add-ons'
			},
			hint: 'Monthly or yearly billing, a team-size slider that prices every plan, or add-ons that join the paid prices.'
		},
		cards: cardsMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		headerCols: headerCols(p),
		// Above the plans the header centres; beside them it reads from the start edge.
		align: p.layout === 'split' ? 'start' : 'center'
	}),
	aliases: {
		'pricing-single': (p) => ({
			plans: 1,
			layout: p.layout === 'banner' ? 'band' : 'split',
			featured: p.cards === 'solid' ? 'raised' : 'ring',
			controls: 'none',
			cards: p.tone === 'muted' && p.cards === 'soft' ? 'outline' : p.cards,
			headline: p.headline,
			tone: p.tone,
			density: p.density === 'compact' ? 'normal' : p.density,
			backdrop: 'none',
			fade: 'center'
		}),
		'pricing-calculator': (p) => ({
			plans: p.layout === 'split' ? 2 : 3,
			layout: p.layout === 'split' ? 'split' : 'columns',
			featured: 'ring',
			controls: 'seats',
			cards: p.tone === 'muted' && p.cards === 'soft' ? 'outline' : p.cards,
			headline: p.layout === 'split' ? 'h3' : p.headline,
			tone: p.tone,
			density: p.density === 'compact' ? 'normal' : p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'single-shared',
			text: 'One plan never stands alone under the header: it sits beside it, or shares a band with what it includes',
			test: (p) => Number(p.plans) !== 1 || p.layout !== 'columns'
		},
		{
			id: 'split-room',
			text: 'Beside the header, plans share 8 columns: two at most',
			test: (p) => p.layout !== 'split' || Number(p.plans) <= 2
		},
		{
			id: 'header-room',
			text: 'An H2 needs a header of at least 6 columns; beside two plans it gets 4',
			test: (p) => p.headline !== 'h2' || Number(p.headerCols) >= 6
		},
		{
			id: 'band-only-bare',
			text: 'Plan cards need a surface; only a band can be drawn by its hairlines alone',
			test: (p) => p.cards !== 'ghost' || p.layout === 'band'
		},
		{
			id: 'tint-cards',
			text: 'On a tint, outline rings, soft fills and band hairlines match the surface: plans take solid cards',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'muted-soft',
			text: 'A soft card is the muted rung: on a muted band it disappears',
			test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
		},
		...backdropRules
	]
};

export const pricingCompare: SectionType = {
	id: 'pricing-compare',
	category: 'pricing',
	title: 'Comparison matrix',
	description:
		'Every plan in a column over grouped feature rows, with prices and actions in the header row and one plan highlighted; on a phone, a switcher shows one plan at a time.',
	file: 'pricing/PricingCompare.svelte',
	dims: {
		layout: ['stacked', 'corner'],
		plans: [3, 4],
		groups: [3, 2, 4],
		featured: [true, false],
		cells: ['mixed', 'icons', 'notes'],
		cards: ['ghost', 'outline', 'solid'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { stacked: 'Heading above', corner: 'Heading in corner' },
			hint: 'The heading above the matrix, or set in its empty top-left cell beside the plans.'
		},
		plans: { label: 'Plans', hint: 'Three plans skip Business; four compare every tier.' },
		groups: { label: 'Feature groups', hint: 'Planning, collaboration, security, support.' },
		featured: {
			label: 'Highlighted plan',
			values: booleanValues,
			hint: 'Washes the recommended plan’s column from its header to its last row.'
		},
		cells: {
			label: 'Cells',
			values: { mixed: 'Values and checks', icons: 'Checks only', notes: 'With row notes' },
			hint: 'Checks only keeps the rows every plan answers with yes or no; row notes add a line under some features.'
		},
		cards: {
			label: 'Frame',
			values: { ghost: 'Open', outline: 'Outline', solid: 'Raised' },
			hint: 'The Card the matrix sits on, or none.'
		},
		align: { ...alignMeta, hint: 'The heading above the matrix.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		// The rows the matrix reads down: four per group, three in Support (the fourth group).
		rows: [4, 8, 12, 15][Number(p.groups) - 1]
	}),
	rules: [
		{
			id: 'corner-start',
			text: 'A heading in the corner cell reads from the start edge, at the cell’s step: start, H3',
			test: (p) => p.layout !== 'corner' || (p.align === 'start' && p.headline === 'h3')
		},
		{
			id: 'tint-frame',
			text: 'On a tint, row hairlines and the highlighted column’s wash match the surface: the matrix sits on a raised card',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'compact-groups',
			text: 'A compact band keeps the matrix short: three groups at most',
			test: (p) => p.density !== 'compact' || Number(p.groups) <= 3
		},
		{
			id: 'notes-room',
			text: 'Row notes need the room of a matrix that is not compact',
			test: (p) => p.cells !== 'notes' || p.density !== 'compact'
		},
		...backdropRules
	]
};

export const sectionTypes = [pricingTiers, pricingCompare];
