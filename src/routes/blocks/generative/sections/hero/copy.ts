import { photoOf, type PhotoSubject } from '../content.js';

/**
 * What the photographs show, per subject and index of `photoSets`, so every picture a hero shows
 * carries a real description. Abstract artwork is decorative and has none.
 */
export const photoAlts: Partial<Record<PhotoSubject, string[]>> = {
	workplace: [
		'Four colleagues gathered round a laptop at a shared desk',
		'A team working at long desks in an open office',
		'Two colleagues reviewing a plan on a laptop',
		'A bright loft office with people at their desks',
		'A large open-plan office full of desks'
	],
	desk: [
		'A laptop, a coffee mug and notes on a wooden desk',
		'A white desk with a laptop, a lamp and flowers',
		'A dark desk with a keyboard, a tablet and a notebook'
	],
	landscape: [
		'Snowy peaks under the Milky Way',
		'A green valley between snow-capped mountains',
		'Layers of hazy hills at dawn',
		'Mountain slopes under low cloud',
		'A wooded island reflected in a still lake',
		'Waves on a beach at sunset',
		'A road winding along a wild coast'
	]
};

export const altOf = (subject: PhotoSubject, index: number) => {
	const list = photoAlts[subject];
	return list ? list[Math.abs(index) % list.length] : '';
};

/** The announcement pill some heroes lead with. */
export const announcement = {
	tag: 'New',
	text: 'Decision log 2.0 is live',
	link: 'Read the notes'
};

/** Display headlines: two statements, three beats, and the words a kinetic line cycles through. */
export const displayLines = {
	two: ['Plan the work.', 'Ship the plan.'],
	beats: ['Plan.', 'Decide.', 'Ship.'],
	kineticLead: 'Ship the',
	kineticWords: ['roadmap.', 'launch.', 'quarter.', 'plan.']
};

/** Proof lines under the actions. */
export const proofCopy = {
	social: 'Rated 4.9 by 1,200 teams',
	logosLabel: 'Trusted by teams at',
	stats: [
		{ value: '9,800', label: 'teams shipping weekly' },
		{ value: '38%', label: 'fewer status meetings' },
		{ value: '4.9', label: 'average rating' }
	]
};

/** The sign-up card a form-led hero shows beside its copy. */
export const signupCopy = {
	title: 'Start your free trial',
	body: '14 days on the Team plan. No card required.',
	email: 'Work email',
	team: 'Team size',
	sizes: ['1–10', '11–50', '51+'],
	submit: 'Create workspace',
	done: 'Check your inbox for the link.',
	note: 'By continuing you agree to the terms.',
	alt: 'Book a demo instead'
};

/** Delivery health for the data hero: two ranges of the same numbers. */
export const dataViz = {
	title: 'Delivery health',
	ranges: [
		{
			value: 'week',
			label: 'Week',
			kpis: [
				{ label: 'Shipped', value: '42', trend: '+8%' },
				{ label: 'On track', value: '91%', trend: '+3 pts' },
				{ label: 'Cycle time', value: '3.2d', trend: '−0.4d' }
			],
			series: [18, 22, 19, 27, 31, 29, 36, 34, 41, 45, 43, 52]
		},
		{
			value: 'quarter',
			label: 'Quarter',
			kpis: [
				{ label: 'Shipped', value: '486', trend: '+21%' },
				{ label: 'On track', value: '88%', trend: '+6 pts' },
				{ label: 'Cycle time', value: '3.6d', trend: '−1.1d' }
			],
			series: [30, 34, 33, 38, 44, 41, 47, 53, 51, 58, 63, 70]
		}
	],
	teams: [
		{ name: 'Platform', value: 82 },
		{ name: 'Growth', value: 64 },
		{ name: 'Mobile', value: 47 }
	]
};

/** The tools the integration hub connects to Meridian. */
export const hubTools = [
	'Slack',
	'GitHub',
	'Figma',
	'Notion',
	'Google Drive',
	'GitLab',
	'Stripe',
	'Dropbox'
];

/** The portrait each teammate's face uses, so a face matches its name in every hero picture. */
const portraitOf: Record<string, number> = {
	'Maya Chen': 0,
	'Theo Park': 1,
	'Nora Ellis': 2,
	'Ravi Shah': 3
};

/** A face stack for these teammates: their portraits, with initials while a photo loads. */
export const facesOf = (...names: string[]) =>
	names.map((name) => ({ name, src: photoOf('portrait', portraitOf[name] ?? 4) }));
