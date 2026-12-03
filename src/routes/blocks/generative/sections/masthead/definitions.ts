import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	booleanValues,
	densityMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

export const mastheadCover: SectionType = {
	id: 'masthead-cover',
	category: 'masthead',
	title: 'Magazine cover',
	description:
		'A magazine opening: the journal’s name set across the measure, the issue line, and a lead photograph with the cover story and its cover lines. Wide under the masthead, split beside a stacked masthead, or framed as one cover with the type on veils.',
	file: 'masthead/MastheadCover.svelte',
	dims: {
		layout: ['cover', 'split', 'split-start', 'framed'],
		masthead: ['meridian', 'field-notes', 'quarterly'],
		headline: ['h1', 'h2'],
		meta: [true, false],
		subject: ['landscape', 'architecture', 'workplace'],
		lines: [0, 1, 2, 3],
		align: ['start', 'center'],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				cover: 'Cover',
				split: 'Split, photo end',
				'split-start': 'Split, photo start',
				framed: 'Framed cover'
			},
			hint: 'Cover: the photograph runs wide under the masthead. Framed: the type sits on veils over it.'
		},
		masthead: {
			label: 'Masthead',
			values: {
				meridian: 'MERIDIAN',
				'field-notes': 'Field Notes',
				quarterly: 'Meridian Quarterly'
			}
		},
		headline: {
			label: 'Wordmark scale',
			values: { h1: 'Fill the measure', h2: 'Large' },
			hint: 'The masthead is fitted to its column: all of it, or about two thirds.'
		},
		meta: { label: 'Issue line', values: booleanValues },
		subject: {
			label: 'Photo',
			values: { landscape: 'Landscape', architecture: 'Architecture', workplace: 'Studio' }
		},
		lines: {
			label: 'Cover lines',
			values: { 0: 'None', 1: 'One', 2: 'Two', 3: 'Three' },
			hint: 'What else is in the issue, with the page each starts on.'
		},
		align: alignMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => ({
		mediaSide: p.layout === 'split' ? 'end' : p.layout === 'split-start' ? 'start' : 'none'
	}),
	rules: [
		{
			id: 'split-start-aligned',
			text: 'A split masthead stacks in a side column and reads from its edge (canonical: Start)',
			test: (p) => (p.layout !== 'split' && p.layout !== 'split-start') || p.align === 'start'
		},
		{
			id: 'framed-photo-behind',
			text: 'A framed cover paints its photograph behind the type: no backdrop',
			test: (p) => p.layout !== 'framed' || p.backdrop === 'none'
		},
		{
			id: 'framed-cover-lines',
			text: 'A framed cover needs at least one cover line at its foot',
			test: (p) => p.layout !== 'framed' || Number(p.lines) >= 1
		},
		{
			id: 'large-needs-issue-line',
			text: 'A large (not full-measure) wordmark leaves room beside it: the issue line fills it',
			test: (p) => p.layout !== 'cover' || p.headline === 'h1' || p.meta === true
		},
		{
			id: 'brand-framed',
			text: 'A brand surface frames a photograph in colour; over the photograph the type needs a quiet veil, not a coloured one',
			test: (p) => p.tone !== 'brand' || p.layout !== 'framed'
		},
		...backdropRules
	]
};

export const mastheadStatement: SectionType = {
	id: 'masthead-statement',
	category: 'masthead',
	title: 'Statement opening',
	description:
		'A statement set like a magazine standfirst: a sentence with small photographs between its words, giant initials split across the measure over a wide photograph, a name set huge under a portrait, or the statement on a veil over a photograph.',
	file: 'masthead/MastheadStatement.svelte',
	dims: {
		layout: ['inline', 'initials', 'portrait', 'over'],
		shape: ['pill', 'circle', 'square'],
		notes: [true, false],
		meta: [true, false],
		actions: ['none', 'link', 'button'],
		align: ['start', 'center'],
		headline: ['h1', 'h2'],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['compact', 'normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				inline: 'Photos in the sentence',
				initials: 'Split initials',
				portrait: 'Name under portrait',
				over: 'Statement over photo'
			}
		},
		shape: {
			label: 'Photo shape',
			values: { pill: 'Pill / arch', circle: 'Circle', square: 'Square' },
			hint: 'The cut of the photos in the sentence, or of the portrait.'
		},
		notes: {
			label: 'Notes',
			values: booleanValues,
			hint: 'Numbered footnotes, a photo credit, or the side notes beside a portrait.'
		},
		meta: { label: 'Issue line', values: booleanValues },
		actions: {
			label: 'Actions',
			values: { none: 'None', link: 'Link', button: 'Buttons' }
		},
		align: alignMeta,
		headline: {
			label: 'Statement size',
			values: { h1: 'Display', h2: 'Large' },
			hint: 'A display step of the type scale, capped by the section width.'
		},
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'shape-canonical',
			text: 'The photo shape cuts the photos in the sentence or the portrait; elsewhere it does not apply (canonical: Pill)',
			test: (p) => p.layout === 'inline' || p.layout === 'portrait' || p.shape === 'pill'
		},
		{
			id: 'over-photo-behind',
			text: 'A statement over a photograph has the photograph as its backdrop: no pattern on top',
			test: (p) => p.layout !== 'over' || p.backdrop === 'none'
		},
		{
			id: 'over-brand',
			text: 'Over a photograph the veil takes the section surface; a brand fill would hide the picture',
			test: (p) => p.layout !== 'over' || p.tone !== 'brand'
		},
		{
			id: 'compact-display',
			text: 'Display type needs air: a compact band takes the large size, not the display one',
			test: (p) => p.density !== 'compact' || p.headline === 'h2'
		},
		{
			id: 'portrait-room',
			text: 'A name under a portrait needs room: not in a compact band',
			test: (p) => p.layout !== 'portrait' || p.density !== 'compact'
		},
		...backdropRules
	]
};

export const sectionTypes = [mastheadCover, mastheadStatement];
