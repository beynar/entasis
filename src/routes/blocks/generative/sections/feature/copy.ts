import { photoOf } from '../content.js';

/** Copy for the feature sections, in the Meridian voice of `content.ts`. */
export const gridHeader = {
	eyebrow: 'Features',
	title: 'Everything a team needs to plan with confidence.',
	body: 'Meridian brings the plan, the decisions behind it, and the work itself into one place.'
};

export const splitHeader = {
	eyebrow: 'Built for planning',
	title: 'The plan and the work, finally in one place.',
	body: 'Every milestone links to the decisions and tasks behind it, so nobody plans from a stale copy.'
};

/**
 * One photo per feature, in the order of `features`: desks and rooms where planning happens,
 * with an abstract texture between them so a grid of eight never repeats a picture.
 */
export const featurePhotos = [
	photoOf('desk', 0),
	photoOf('workplace', 0),
	photoOf('abstract', 0),
	photoOf('workplace', 1),
	photoOf('desk', 1),
	photoOf('architecture', 0),
	photoOf('abstract', 4),
	photoOf('workplace', 3)
];

export const featurePhotoAlts = [
	'A laptop, a mug and a notebook on a wooden desk, seen from above',
	'Four colleagues gathered around a laptop, smiling',
	'Flowing waves of purple, orange and blue',
	'A team talking across their desks in an open office',
	'A white desk with a laptop, roses and a brass lamp',
	'The curved white facade of a modern building',
	'A smooth gradient from teal to indigo',
	'Long shared desks in a bright loft office'
];

/** Three short proof points per feature, for rows that carry a checklist. */
export const featurePoints = [
	['Dependencies move together', 'Owners notified on change', 'Undo any reschedule'],
	['Decisions link to tasks', 'Searchable history', 'Context for new hires'],
	['One daily digest', 'Tuned to what you own', 'Urgent items stay on top'],
	['Templates for every ritual', 'Notes land in the plan', 'Actions get owners'],
	['Live progress roll-ups', 'Shareable status pages', 'No manual updates'],
	['Invite per project', 'Granular permissions', 'Guests are always free']
];

/** The video layout's poster and running time. */
export const tour = {
	title: 'A five-minute tour of Meridian',
	duration: '5:12',
	photo: photoOf('workplace', 2),
	alt: 'Two colleagues working through a plan on a laptop'
};

/** Two pictures for the dual-image layout: a room and a close-up of the work. */
export const dualPhotos = [
	{ src: photoOf('workplace', 1), alt: 'A team talking across their desks in an open office' },
	{ src: photoOf('desk', 0), alt: 'A laptop, a mug and a notebook on a wooden desk' }
];

/** Photos the tabs and accordion swap between, one per feature. */
export const spotlightPhotos = [
	{ src: photoOf('workplace', 0), alt: 'Four colleagues gathered around a laptop' },
	{ src: photoOf('workplace', 2), alt: 'Two colleagues working through a plan on a laptop' },
	{ src: photoOf('desk', 1), alt: 'A white desk with a laptop, roses and a brass lamp' },
	{ src: photoOf('workplace', 3), alt: 'Long shared desks in a bright loft office' }
];
