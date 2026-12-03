import { photoOf, type PhotoSubject } from '../content.js';

/**
 * Copy for the photo essays, in the Meridian voice: Field Notes, the journal the planning company
 * publishes, walks through the rooms, places and desks where plans get made. Alt text says what a
 * picture shows; captions say where it was taken and who took it.
 */
export interface EssayPhoto {
	src: string;
	alt: string;
	title: string;
	place: string;
}

const shot = (subject: PhotoSubject, index: number, alt: string, title: string, place: string) => ({
	src: photoOf(subject, index),
	alt,
	title,
	place
});

export const rowsIntro = {
	kicker: 'Photo essay · Field Notes No. 14',
	title: 'Rooms where plans get made',
	body: 'Four places from a year of calmer planning: a stair in Basel, a valley in Canada, a desk after the meeting, and a wall that taught us patience.',
	credit: 'Photography by Lena Marsh'
};

export const essayRows: Array<{
	year: string;
	kicker: string;
	title: string;
	body: string;
	photo: EssayPhoto;
}> = [
	{
		year: '2026',
		kicker: 'Material study',
		title: 'Room to think.',
		body: 'A white wall and a thin stair: the quiet we try to build into a roadmap before anything goes on it.',
		photo: shot(
			'architecture',
			1,
			'A white concrete wall with a thin staircase rising along it',
			'Negative space',
			'Basel'
		)
	},
	{
		year: '2026',
		kicker: 'Offsite',
		title: 'The long view.',
		body: 'Five days in a valley, one question a day. We came back with a shorter plan and a longer horizon.',
		photo: shot(
			'landscape',
			1,
			'A green valley between snow-capped mountains under a blue sky',
			'Offsite week',
			'Kananaskis'
		)
	},
	{
		year: '2025',
		kicker: 'Desk notes',
		title: 'After the meeting.',
		body: 'What is left on the desk is the decision. We write it down before the coffee goes cold.',
		photo: shot(
			'desk',
			1,
			'A white desk with a laptop, pink flowers and a brass lamp',
			'Design review',
			'Lisbon'
		)
	},
	{
		year: '2025',
		kicker: 'Urban geometry',
		title: 'Lines that hold.',
		body: 'Repeated modules and hard edges: a facade reads like a good plan, one decision at a time.',
		photo: shot(
			'architecture',
			0,
			'A curved white facade with rows of square tiles',
			'Quiet lines',
			'Los Angeles'
		)
	}
];

export const rowLink = 'Read the essay';

export const mosaicIntro = {
	kicker: 'Field Notes · Photo essay',
	title: 'The offsite, frame by frame',
	body: 'Five days in the mountains with the planning team: the rooms we worked in, the walks between sessions, and the whiteboards we left behind.',
	credits: 'Photography by Lena Marsh and Jonas Berg',
	folio: 'No. 14 · pp. 22–31'
};

/** Ordered so any prefix mixes subjects: no two of a kind side by side. */
export const mosaicPhotos: EssayPhoto[] = [
	shot(
		'landscape',
		3,
		'Clouds rolling over a wide mountain valley',
		'Weather window',
		'Kananaskis, Canada'
	),
	shot(
		'workplace',
		2,
		'Two colleagues reviewing a plan on a laptop in front of a chalkboard wall',
		'Planning review',
		'Base camp'
	),
	shot(
		'architecture',
		2,
		'A concrete building edge against a deep blue sky',
		'Looking up',
		'Banff Centre'
	),
	shot('desk', 0, 'A laptop, a coffee mug and notes on a wooden desk', 'Morning brief', 'Cabin 4'),
	shot('landscape', 4, 'Pine trees mirrored in a still lake at dawn', 'First light', 'Lake Louise'),
	shot(
		'workplace',
		0,
		'Four colleagues gathered round a laptop at a shared desk',
		'Roadmap day',
		'Base camp'
	)
];
