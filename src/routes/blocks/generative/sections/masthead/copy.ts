import { photoOf, type PhotoSubject } from '../content.js';

/**
 * Copy for the magazine openings, in the Meridian voice: a calm planning company that also
 * publishes a journal. Mastheads name the journal, cover lines tease the issue, and every
 * photograph carries a real description and a credit.
 */
export const mastheads = {
	meridian: {
		name: 'Meridian',
		words: ['Meridian'],
		upper: true,
		tagline: 'A journal of calm work'
	},
	'field-notes': {
		name: 'Field Notes',
		words: ['Field', 'Notes'],
		upper: false,
		tagline: 'Dispatches from teams that plan well'
	},
	quarterly: {
		name: 'Meridian Quarterly',
		words: ['Meridian', 'Quarterly'],
		upper: false,
		tagline: 'Long reads on planning, four times a year'
	}
} as const;

export type MastheadName = keyof typeof mastheads;

/** The issue line: magazine furniture set in mono capitals. */
export const issue = {
	number: 'Issue 14',
	season: 'Autumn 2026',
	theme: 'The quiet issue',
	print: '96 pages · £12',
	folio: 'No. 14'
};

/** The cover story every opening leads with. */
export const lead = {
	kicker: 'Cover story',
	title: 'A year without the Monday meeting',
	standfirst:
		'Twelve teams cancelled their weekly status sync and wrote their plans down instead. We followed them for four seasons to see what broke, and what quietly got better.',
	primary: 'Read the issue',
	secondary: 'Subscribe'
};

/** Cover lines: what else is inside, with the page it starts on. */
export const coverLines = [
	{ kicker: 'Field report', title: 'Twelve teams that planned on paper first', page: 14 },
	{ kicker: 'Interview', title: 'Maya Chen on writing decisions down', page: 32 },
	{ kicker: 'Essay', title: 'The case for a slower roadmap', page: 48 }
];

export interface CoverPhoto {
	src: string;
	alt: string;
	credit: string;
	place: string;
}

const shot = (subject: PhotoSubject, index: number, alt: string, place: string): CoverPhoto => ({
	src: photoOf(subject, index),
	alt,
	credit: 'Photograph by Lena Marsh',
	place
});

/** Lead photographs per subject, each a picture strong enough to carry a cover. */
export const coverPhotos: Record<'landscape' | 'architecture' | 'workplace', CoverPhoto[]> = {
	landscape: [
		shot(
			'landscape',
			1,
			'A green valley between snow-capped mountains under a blue sky',
			'Kananaskis, Canada'
		),
		shot('landscape', 4, 'Pine trees mirrored in a still lake at dawn', 'Lake District, England'),
		shot('landscape', 0, 'The Milky Way over dark mountain ridges', 'Dolomites, Italy')
	],
	architecture: [
		shot('architecture', 0, 'A curved white facade with rows of square tiles', 'Los Angeles'),
		shot(
			'architecture',
			1,
			'A white concrete wall with a thin staircase rising along it',
			'Basel, Switzerland'
		),
		shot('architecture', 2, 'A concrete building edge against a deep blue sky', 'Lisbon, Portugal')
	],
	workplace: [
		shot(
			'workplace',
			2,
			'Two colleagues reviewing a plan on a laptop in front of a chalkboard wall',
			'Lisbon studio'
		),
		shot('workplace', 3, 'A bright loft office with long desks and a steel staircase', 'Berlin'),
		shot('workplace', 0, 'Four colleagues gathered round a laptop at a shared desk', 'Toronto')
	]
};

/** The inline-photo sentence: words, with a numbered picture between some of them. */
export const inlineStatement: Array<{ words: string; photo?: CoverPhoto & { note: string } }> = [
	{
		words: 'Plans',
		photo: {
			...shot('landscape', 1, 'A green valley between snow-capped mountains', 'Kananaskis'),
			note: 'Offsite week, Kananaskis. p. 14'
		}
	},
	{
		words: 'that hold, decisions',
		photo: {
			...shot('desk', 0, 'A laptop, a coffee mug and notes on a wooden desk', 'Lisbon'),
			note: 'The decision log, Lisbon. p. 22'
		}
	},
	{
		words: 'written down, and the people',
		photo: {
			...shot('portrait', 0, 'A smiling woman in a red jumper', 'Toronto'),
			note: 'Maya Chen, editor. p. 32'
		}
	},
	{
		words: 'who ship them',
		photo: {
			...shot(
				'workplace',
				3,
				'A bright loft office with long desks and a steel staircase',
				'Berlin'
			),
			note: 'Studio stairs, Berlin. p. 48'
		}
	},
	// The last two words travel together, so the sentence never ends on one word alone.
	{ words: 'without the\u00a0noise.' }
];

/** The statement the split-initials and over-photo openings set in display type. */
export const statement = {
	kicker: 'Field Notes · Meridian Quarterly',
	text: 'A journal about the quiet work of planning: the rooms, the people and the decisions behind what ships.',
	short: 'The quiet work of planning, written down.',
	initials: ['M.', 'Q.'],
	initialsName: 'Meridian Quarterly',
	link: 'Read Field Notes',
	primary: 'Read the issue',
	secondary: 'Subscribe',
	photo: shot('landscape', 3, 'Clouds rolling over a wide mountain valley', 'Patagonia, Chile'),
	// A dark sky beside the building: the veil keeps the text side quiet and the colour shows past it.
	overPhoto: shot(
		'architecture',
		2,
		'A concrete building edge against a deep blue sky',
		'Lisbon, Portugal'
	)
};

/** The name set huge under a portrait. */
export const profile = {
	name: 'Maya Chen',
	role: 'Editor, Field Notes · Co-founder of Meridian',
	intro:
		'Maya writes about planning as a craft: how teams decide, what they write down, and why the calmest roadmaps ship.',
	where: 'Based in Toronto',
	since: 'Writing since 2019',
	photo: { src: photoOf('portrait', 0), alt: 'Portrait of Maya Chen, smiling, in a red jumper' }
};
