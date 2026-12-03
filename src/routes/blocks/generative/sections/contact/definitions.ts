import {
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	booleanValues,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

export const contactForm: SectionType = {
	id: 'contact-form',
	category: 'contact',
	title: 'Contact form',
	description:
		'A working contact form, short, full or in three steps, beside channels, offices, a drawn map, questions or proof: split, centred, beside a photo, or in one two-pane card.',
	file: 'contact/ContactForm.svelte',
	dims: {
		layout: ['split', 'centered', 'image', 'card'],
		aside: ['channels', 'offices', 'map', 'faq', 'proof'],
		fields: ['short', 'full'],
		steps: [1, 3],
		formSide: ['end', 'start'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				split: 'Split',
				centered: 'Centred',
				image: 'Beside a photo',
				card: 'Two-pane card'
			},
			hint: 'Two-pane card: the story on a primary pane, the form beside it.'
		},
		aside: {
			label: 'Aside',
			values: {
				channels: 'Channels',
				offices: 'Offices',
				map: 'Map',
				faq: 'Questions',
				proof: 'Proof'
			},
			hint: 'What sits beside or below the form. Beside a photo, proof lies on the photo.'
		},
		fields: {
			label: 'Fields',
			values: { short: 'Short', full: 'Full' },
			hint: 'Short: name, email, message. Full: adds company, team size, topic and consent.'
		},
		steps: { label: 'Steps', hint: 'Three steps split the full form behind a progress meter.' },
		formSide: {
			label: 'Form side',
			values: { start: 'Start', end: 'End' },
			hint: 'Which side the form takes in a split or beside a photo.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// Beside a photo the photo takes the side the form leaves; other layouts carry no side media.
	derive: (p: Params): Params =>
		p.layout === 'image' ? { mediaSide: p.formSide === 'end' ? 'start' : 'end' } : {},
	rules: [
		...backdropRules,
		{
			id: 'side-applies',
			text: 'A centred form and a two-pane card have no side (canonical: End)',
			test: (p) => (p.layout !== 'centered' && p.layout !== 'card') || p.formSide === 'end'
		},
		{
			id: 'steps-full',
			text: 'Three steps only pay off with the full set of fields (canonical: Full)',
			test: (p) => p.steps === 1 || p.fields === 'full'
		},
		{
			id: 'image-aside',
			text: 'Beside a photo the aside is proof on the photo, or channels under the form',
			test: (p) => p.layout !== 'image' || p.aside === 'proof' || p.aside === 'channels'
		},
		{
			id: 'image-no-backdrop',
			text: 'A photo fills half the section: no backdrop behind it',
			test: (p) => p.layout !== 'image' || p.backdrop === 'none'
		},
		{
			id: 'card-pane-aside',
			text: 'The primary pane holds channels, offices or proof; a map or questions need the base surface',
			test: (p) => p.layout !== 'card' || (p.aside !== 'map' && p.aside !== 'faq')
		},
		{
			id: 'tint-faq',
			text: 'Question rows are ruled by hairlines that vanish on a tint band',
			test: (p) => p.tone !== 'tint' || p.aside !== 'faq'
		},
		{
			id: 'card-headline',
			text: 'The primary pane is five columns inside a card: its heading stays at H3',
			test: (p) => p.layout !== 'card' || p.headline === 'h3'
		},
		{
			id: 'split-headline',
			text: 'A heading in five columns stays at H3 when a long aside follows it',
			test: (p) => p.layout !== 'split' || p.headline === 'h3' || p.aside === 'channels'
		}
	]
};

export const contactBooking: SectionType = {
	id: 'contact-booking',
	category: 'contact',
	title: 'Book a call',
	description:
		'A working booking widget: a month calendar or a day strip, a call type or a host to pick, times, and a confirmation, beside a host, benefits or quotes.',
	file: 'contact/ContactBooking.svelte',
	dims: {
		layout: ['week', 'calendar', 'types', 'team'],
		aside: ['benefits', 'portrait', 'testimonials'],
		duration: [false, true],
		timezone: [false, true],
		asideSide: ['start', 'end'],
		cards: ['solid', 'outline', 'soft', 'ghost'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['normal', 'compact', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { week: 'Day strip', calendar: 'Calendar', types: 'Call types', team: 'Pick a host' },
			hint: 'Calendar: a month grid beside the times. Call types and hosts are picked above a day strip.'
		},
		aside: {
			label: 'Aside',
			values: { benefits: 'Benefits', portrait: 'Host', testimonials: 'Quotes' }
		},
		duration: {
			label: 'Length choice',
			values: booleanValues,
			hint: 'A segmented control for 15, 30 or 45 minutes.'
		},
		timezone: { label: 'Time zone', values: booleanValues },
		asideSide: {
			label: 'Aside side',
			values: { start: 'Start', end: 'End' }
		},
		cards: {
			label: 'Widget',
			values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The Card the booking widget sits in.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		...backdropRules,
		{
			id: 'types-length',
			text: 'A call type sets its own length: no length choice beside it',
			test: (p) => p.layout !== 'types' || p.duration === false
		},
		{
			id: 'team-host',
			text: 'Picking a host replaces the host portrait: benefits or quotes beside it',
			test: (p) => p.layout !== 'team' || p.aside !== 'portrait'
		},
		{
			id: 'widget-surface',
			text: 'A widget with pickers and times needs its own surface on a muted or tint band: a card, never bare',
			test: (p) => p.cards !== 'ghost' || p.tone === 'plain' || p.tone === 'inverse'
		},
		{
			id: 'tint-cards',
			text: 'Outlines and soft fills match a tint band and vanish: a solid widget on tint',
			test: (p) => p.tone !== 'tint' || p.cards === 'solid'
		},
		{
			id: 'calendar-room',
			text: 'A month grid beside the times fills the widget: one option row at most',
			test: (p) => p.layout !== 'calendar' || !(p.duration && p.timezone)
		}
	]
};

export const sectionTypes = [contactForm, contactBooking];
