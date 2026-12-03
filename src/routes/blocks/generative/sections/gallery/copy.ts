import { photoOf, type PhotoSubject } from '../content.js';

/**
 * Copy for the gallery sections, in the Meridian voice: the places the team planned from over a
 * year of offsites, studios and quiet weeks. Every photo comes from the shared `photoSets`; the
 * alt text describes what the picture shows, the caption what it meant to the team.
 */
export interface GalleryPhoto {
	src: string;
	alt: string;
	title: string;
	place: string;
	/** The filter tab the photo belongs to. */
	group: 'places' | 'studios' | 'texture';
}

const shot = (
	subject: PhotoSubject,
	index: number,
	alt: string,
	title: string,
	place: string,
	group: GalleryPhoto['group']
): GalleryPhoto => ({ src: photoOf(subject, index), alt, title, place, group });

/** Ordered so any prefix mixes subjects: the first four never show two of a kind in a row. */
export const galleryPhotos: GalleryPhoto[] = [
	shot(
		'landscape',
		1,
		'Snow-capped mountains above a pine valley under a blue sky',
		'Offsite week',
		'Kananaskis, Canada',
		'places'
	),
	shot(
		'workplace',
		2,
		'Two colleagues reviewing a laptop screen in front of a chalkboard wall',
		'Planning review',
		'Lisbon studio',
		'studios'
	),
	shot(
		'architecture',
		0,
		'Curved white facade with rows of square tiles',
		'Quiet lines',
		'Los Angeles',
		'texture'
	),
	shot(
		'landscape',
		4,
		'Pine trees mirrored in a still lake at dawn',
		'First light',
		'Lake District, England',
		'places'
	),
	shot(
		'desk',
		0,
		'Laptop, coffee mug and notepad on a wooden desk',
		'Monday brief',
		'Home office',
		'studios'
	),
	shot(
		'abstract',
		0,
		'Flowing waves of violet, blue and orange colour',
		'Release 3.0',
		'Launch artwork',
		'texture'
	),
	shot(
		'landscape',
		6,
		'Coastal road winding through dunes towards the sea',
		'Road to the retreat',
		'Algarve, Portugal',
		'places'
	),
	shot(
		'workplace',
		3,
		'Bright loft office with long desks and a steel staircase',
		'New studio',
		'Berlin',
		'studios'
	),
	shot(
		'architecture',
		2,
		'Concrete building edge against a deep blue sky',
		'Looking up',
		'Copenhagen',
		'texture'
	),
	shot(
		'landscape',
		5,
		'Sunrise over a turquoise sea and a sandy beach',
		'Last morning',
		'Tulum, Mexico',
		'places'
	),
	shot(
		'workplace',
		0,
		'Four teammates gathered round a laptop at a long table',
		'Roadmap day',
		'Lisbon studio',
		'studios'
	),
	shot(
		'abstract',
		2,
		'Soft gradient of pink, amber and blue light',
		'Calm mode',
		'Theme study',
		'texture'
	),
	shot(
		'landscape',
		0,
		'The Milky Way over dark mountain ridges',
		'Night shift',
		'Dolomites, Italy',
		'places'
	),
	shot(
		'workplace',
		1,
		'A team working at shared desks in an open studio',
		'Sprint planning',
		'Toronto studio',
		'studios'
	),
	shot(
		'architecture',
		1,
		'White concrete wall with a thin staircase rising along it',
		'Negative space',
		'Basel',
		'texture'
	),
	shot(
		'landscape',
		3,
		'Clouds rolling over a wide mountain valley',
		'Weather window',
		'Patagonia, Chile',
		'places'
	),
	shot(
		'desk',
		1,
		'White desk with a laptop, pink flowers and a brass lamp',
		'Design review',
		'Paris studio',
		'studios'
	),
	shot(
		'abstract',
		4,
		'Smooth gradient from teal to deep violet',
		'Dusk palette',
		'Theme study',
		'texture'
	)
];

export const galleryFilters = [
	{ value: 'all', label: 'All' },
	{ value: 'places', label: 'Places' },
	{ value: 'studios', label: 'Studios' },
	{ value: 'texture', label: 'Texture' }
] as const;

export const galleryHeader = {
	eyebrow: 'Field notes',
	title: 'Where the plans were made.',
	body: 'A year of offsites, studios and quiet mornings. The places our team stepped back to see the whole roadmap.'
};

export const motionHeader = {
	eyebrow: 'On the road',
	title: 'A year of planning, in pictures.',
	body: 'Every quarter we take the roadmap somewhere new. These are the rooms, coasts and mountains it travelled to.'
};
