export const showcaseHeader = {
	eyebrow: 'Inside Meridian',
	title: 'Every part of the plan, alive.',
	body: 'Roadmaps, decisions, and delivery update each other, so what you see is always what is happening.'
};

/** One tile per product vignette; the arrangement lever decides which ones show and how large. */
export const showcaseTiles = {
	trend: {
		title: 'Instant reporting',
		body: 'Velocity, scope, and risk roll up from real work, live.'
	},
	sync: {
		title: 'Two-way sync',
		body: 'Issues, pull requests, and docs stay current across your stack.'
	},
	presence: {
		title: 'Plan together',
		body: 'See who is shaping what, as it happens.'
	},
	command: {
		title: 'Keyboard first',
		body: 'Jump to any project, person, or decision in a keystroke.'
	},
	milestones: {
		title: 'Living roadmaps',
		body: 'Milestones track their own progress from the work beneath them.'
	},
	digest: {
		title: 'Calm notifications',
		body: 'One digest a day, tuned to what you own.'
	}
} as const;

export type ShowcaseTile = keyof typeof showcaseTiles;

/** Tiles a mixed bento trades a vignette for: a photograph and a headline number. */
export const mixedTiles = {
	photo: {
		title: 'Made for real rooms',
		body: 'Plans stay on the wall and in everyone’s pocket.',
		alt: 'A team talking across their desks in an open office'
	},
	stat: {
		title: 'Teams shipping weekly',
		body: 'Across every Meridian workspace this year.',
		value: '9,800',
		trend: '+1,200 this quarter'
	}
} as const;

export const mediaHeader = {
	eyebrow: 'Life at Meridian',
	title: 'Where the plan comes together.',
	body: 'Studios, offsites and quiet desks — a look at the rooms where Meridian teams plan their work.'
};

/** The photographs a media bento draws from, in order, each with a caption and a place. */
export const mediaPhotos = [
	{
		subject: 'workplace',
		index: 0,
		alt: 'Four colleagues gathered around a laptop, smiling',
		title: 'Planning week',
		place: 'Lisbon studio'
	},
	{
		subject: 'landscape',
		index: 4,
		alt: 'A misty lake lined with pine trees at dawn',
		title: 'Summer offsite',
		place: 'Lake Bled'
	},
	{
		subject: 'architecture',
		index: 0,
		alt: 'The curved white facade of a modern building',
		title: 'Our home office',
		place: 'Rotterdam'
	},
	{
		subject: 'desk',
		index: 1,
		alt: 'A white desk with a laptop, roses and a brass lamp',
		title: 'Quiet focus days',
		place: 'Anywhere'
	},
	{
		subject: 'workplace',
		index: 3,
		alt: 'Long shared desks in a bright loft office',
		title: 'The loft',
		place: 'Berlin'
	},
	{
		subject: 'landscape',
		index: 3,
		alt: 'Clouds rolling over a green mountain valley',
		title: 'Winter retreat',
		place: 'Dolomites'
	}
] as const;

export const mediaStat = {
	value: '31',
	label: 'countries our team plans from',
	detail: '4 studios'
};

export const mediaQuote = {
	quote: 'Planning used to take a week. Now it takes an afternoon, and nobody dreads it.',
	name: 'Nora Ellis',
	role: 'Head of Delivery, Lumen',
	/** Her portrait in `photoSets.portrait`, the one the testimonial sections use. */
	portrait: 2
};
