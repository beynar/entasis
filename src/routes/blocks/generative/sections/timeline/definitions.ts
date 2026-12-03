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
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' }
};

const photoBackdrop = (p: Params) =>
	p.media !== 'photo' || p.backdrop === 'none' || p.backdrop === 'glow';

export const timelineMilestones: SectionType = {
	id: 'timeline-milestones',
	category: 'timeline',
	title: 'Milestone timeline',
	description:
		'A company’s years, a product’s releases, or a career: along a ruled line, down a ledger or a dot timeline, or alternating either side of a centre line.',
	file: 'timeline/TimelineMilestones.svelte',
	dims: {
		layout: ['ruler', 'ledger', 'vertical', 'alternating'],
		subject: ['company', 'product', 'career'],
		count: [5, 4, 6],
		media: ['none', 'photo'],
		intro: ['top', 'side', 'sticky'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				ruler: 'Ruler',
				ledger: 'Ledger',
				vertical: 'Dot timeline',
				alternating: 'Alternating'
			},
			hint: 'Ruler: steps side by side on one ticked rule. Ledger: one row per date. Dot timeline: short stories down a line. Alternating: stories take turns either side of a centre line.'
		},
		subject: {
			label: 'Subject',
			values: { company: 'Company', product: 'Product', career: 'Career' },
			hint: 'Our story, a release history, or a person’s experience.'
		},
		count: { label: 'Milestones' },
		media: {
			label: 'Media',
			values: { none: 'None', photo: 'Photo' },
			hint: 'A photo with each milestone.'
		},
		intro: {
			label: 'Intro',
			values: { top: 'Above', side: 'Beside', sticky: 'Sticky with photo' },
			hint: 'Beside: the heading in 5 columns. Sticky: it holds still over a studio photo while the timeline runs past.'
		},
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	aliases: {
		'stats-timeline': (p) => ({
			layout: p.layout,
			subject: 'company',
			count: p.count,
			media: 'none',
			intro: p.intro,
			align: p.align,
			headline: p.headline,
			tone: p.tone,
			density: p.density === 'compact' ? 'normal' : p.density,
			backdrop: 'none',
			fade: 'center'
		})
	},
	rules: [
		{
			id: 'wide-top',
			text: 'A ruler and an alternating timeline use the full width: their intro sits above',
			test: (p) => (p.layout !== 'ruler' && p.layout !== 'alternating') || p.intro === 'top'
		},
		{
			id: 'side-start',
			text: 'An intro beside the timeline reads flush start (canonical)',
			test: (p) => p.intro === 'top' || p.align === 'start'
		},
		{
			id: 'ledger-figures',
			text: 'A ledger is a column of figures: no photos (canonical: none)',
			test: (p) => p.layout !== 'ledger' || p.media === 'none'
		},
		{
			id: 'ruler-photos',
			text: 'Photos along a ruler need a quarter of the row each: four milestones at most',
			test: (p) => p.layout !== 'ruler' || p.media === 'none' || Number(p.count) === 4
		},
		{
			id: 'sticky-photo',
			text: 'A sticky intro brings its own photo: the milestones beside it go without',
			test: (p) => p.intro !== 'sticky' || p.media === 'none'
		},
		{
			id: 'photo-backdrop',
			text: 'Photos carry their own texture: with them the backdrop is a glow at most',
			test: photoBackdrop
		},
		...backdropRules
	]
};

export const timelinePhases: SectionType = {
	id: 'timeline-phases',
	category: 'timeline',
	title: 'Phase timeline',
	description:
		'A plan in three to five phases, with how far along it is: a rail, tabs, an interactive stepper, or phase cards.',
	file: 'timeline/TimelinePhases.svelte',
	dims: {
		layout: ['horizontal', 'tabs', 'stepper', 'cards'],
		phases: [4, 3, 5],
		current: ['2', 'none', '1', '3'],
		media: ['none', 'photo'],
		cards: ['outline', 'soft', 'solid', 'ghost'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { horizontal: 'Rail', tabs: 'Tabs', stepper: 'Stepper', cards: 'Cards' },
			hint: 'Rail: phases side by side on a line that fills as they finish. Tabs and stepper: one phase in full at a time.'
		},
		phases: { label: 'Phases' },
		current: {
			label: 'In progress',
			values: { none: 'None', '1': 'Phase 1', '2': 'Phase 2', '3': 'Phase 3' },
			hint: 'The phase under way: earlier ones show done, and an overall meter tracks the plan.'
		},
		media: {
			label: 'Media',
			values: { none: 'None', photo: 'Photo' },
			hint: 'A photo for each phase, beside its detail or atop its card.'
		},
		cards: { ...cardsMeta, hint: 'The Card each phase, or the open phase, sits in.' },
		align: alignMeta,
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'rail-photos',
			text: 'A rail keeps each phase to a few lines: no photos (canonical: none)',
			test: (p) => p.layout !== 'horizontal' || p.media === 'none'
		},
		{
			id: 'card-photos',
			text: 'Five phase cards across are too narrow for photos',
			test: (p) => p.layout !== 'cards' || p.media === 'none' || Number(p.phases) <= 4
		},
		{
			id: 'cards-chrome',
			text: 'Phase cards need a card: outline, soft, or solid',
			test: (p) => p.layout !== 'cards' || p.cards !== 'ghost'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: bare or solid phases on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'ghost' || p.cards === 'solid'
		},
		{
			id: 'photo-backdrop',
			text: 'Photos carry their own texture: with them the backdrop is a glow at most',
			test: photoBackdrop
		},
		...backdropRules
	]
};

export const sectionTypes = [timelineMilestones, timelinePhases];
