import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Rule, SectionType } from '../../engine/types.js';

const cardsMeta = {
	label: 'Cards',
	values: { ghost: 'None', outline: 'Outline', soft: 'Soft', solid: 'Solid' }
};

const colourCards: Rule = {
	id: 'colour-cards',
	text: 'On a tint or brand surface outlines and soft fills vanish or lose contrast: bare or solid cards only',
	test: (p) =>
		(p.tone !== 'tint' && p.tone !== 'brand') || p.cards === 'ghost' || p.cards === 'solid'
};

const mutedSoft: Rule = {
	id: 'muted-soft',
	text: 'A soft card is the same rung as a muted surface and disappears into it',
	test: (p) => p.tone !== 'muted' || p.cards !== 'soft'
};

export const launchWaitlist: SectionType = {
	id: 'launch-waitlist',
	category: 'launch',
	title: 'Waitlist',
	description:
		'A private-beta signup: the pitch and an email field, open or in a panel, beside a photo or a product preview, or raised in a card over a photo, with readers waiting and the next cohort counting down.',
	file: 'launch/LaunchWaitlist.svelte',
	dims: {
		layout: ['stacked', 'split', 'card'],
		align: ['center', 'start'],
		media: ['none', 'photo', 'product'],
		proof: ['avatars', 'count', 'none'],
		countdown: ['off', 'inline'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h1', 'h2'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'comfortable', 'compact'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { stacked: 'Stacked', split: 'Split', card: 'Card' },
			hint: 'Stacked: media under the form. Split: media beside it. Card: everything raised in one card, over a photo when there is one.'
		},
		align: alignMeta,
		media: {
			label: 'Media',
			values: { none: 'None', photo: 'Photo', product: 'Product preview' },
			hint: 'Split without media shows the perks on a colour pane.'
		},
		proof: {
			label: 'Proof',
			values: { avatars: 'Avatars', count: 'Cohort meter', none: 'None' },
			hint: 'Who is already waiting, under the form.'
		},
		countdown: {
			label: 'Countdown',
			values: { off: 'Off', inline: 'Next cohort' },
			hint: 'A live clock to the next cohort, above the form.'
		},
		cards: {
			...cardsMeta,
			hint: 'The panel holding the form; in the Card layout, the card itself.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'split-start',
			text: 'Beside media, the copy reads from the start edge (canonical: start when split)',
			test: (p) => p.layout !== 'split' || p.align === 'start'
		},
		{
			id: 'card-chrome',
			text: 'The card layout needs a card: outline, soft, or solid',
			test: (p) => p.layout !== 'card' || p.cards !== 'ghost'
		},
		{
			id: 'card-photo-solid',
			text: 'A card over a photo must be opaque: a solid card',
			test: (p) => p.layout !== 'card' || p.media !== 'photo' || p.cards === 'solid'
		},
		{
			id: 'card-product-start',
			text: 'A product preview inside the card sits beside the form, so the copy reads from the start edge',
			test: (p) => p.layout !== 'card' || p.media !== 'product' || p.align === 'start'
		},
		{
			id: 'card-heading',
			text: 'A card holds its own heading: H2 inside a card',
			test: (p) => p.layout !== 'card' || p.headline === 'h2'
		},
		{
			id: 'compact-heading',
			text: 'Compact padding pairs with an H2 heading',
			test: (p) => p.density !== 'compact' || p.headline === 'h2'
		},
		{
			id: 'photo-no-backdrop',
			text: 'A photo fills the section behind the card: no backdrop on top of it',
			test: (p) => p.layout !== 'card' || p.media !== 'photo' || p.backdrop === 'none'
		},
		colourCards,
		mutedSoft,
		...backdropRules
	]
};

export const launchCountdown: SectionType = {
	id: 'launch-countdown',
	category: 'launch',
	title: 'Countdown',
	description:
		'A live clock to a launch, a session, a sale or a conference, set as big numerals, rings, a split-flap board or a progress bar, with the details and a way to be there.',
	file: 'launch/LaunchCountdown.svelte',
	dims: {
		style: ['numerals', 'rings', 'flap', 'bar'],
		layout: ['centered', 'split', 'card'],
		subject: ['launch', 'webinar', 'sale', 'conference'],
		capture: ['none', 'email', 'calendar'],
		cards: ['ghost', 'outline', 'soft', 'solid'],
		headline: ['h1', 'h2'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		style: {
			label: 'Clock',
			values: { numerals: 'Numerals', rings: 'Rings', flap: 'Split-flap', bar: 'Progress bar' }
		},
		layout: {
			label: 'Layout',
			values: { centered: 'Centred', split: 'Split', card: 'Card' },
			hint: 'Split sets the clock and the details beside the copy; Card raises everything in one card.'
		},
		subject: {
			label: 'Subject',
			values: { launch: 'Launch', webinar: 'Webinar', sale: 'Sale', conference: 'Conference' },
			hint: 'What the clock counts down to, and the details beside it.'
		},
		capture: {
			label: 'Action',
			values: { none: 'Buttons', email: 'Email', calendar: 'Add to calendar' }
		},
		cards: {
			...cardsMeta,
			hint: 'The tiles each unit of the clock sits on; in the Card layout, the card itself.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'card-chrome',
			text: 'The card layout needs a card: outline, soft, or solid',
			test: (p) => p.layout !== 'card' || p.cards !== 'ghost'
		},
		{
			id: 'card-heading',
			text: 'A card holds its own heading: H2 inside a card',
			test: (p) => p.layout !== 'card' || p.headline === 'h2'
		},
		{
			id: 'split-heading',
			text: 'Beside the clock the copy has half the grid: an H2 heading',
			test: (p) => p.layout !== 'split' || p.headline === 'h2'
		},
		{
			id: 'flap-board',
			text: 'A split-flap board draws its own tiles: its frame is bare or solid, never a soft or outlined panel',
			test: (p) =>
				p.style !== 'flap' || p.layout === 'card' || p.cards === 'ghost' || p.cards === 'solid'
		},
		colourCards,
		mutedSoft,
		...backdropRules
	]
};

export const sectionTypes = [launchWaitlist, launchCountdown];
