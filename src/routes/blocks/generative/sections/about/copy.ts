import type { PhotoSubject } from '../content.js';

/** Copy for the about sections, in the Meridian voice of `content.ts`. */
export interface AboutPhoto {
	subject: PhotoSubject;
	index: number;
	alt: string;
}

export const storyHeader = {
	eyebrow: 'About Meridian',
	title: 'We build the planning tool we kept wishing for.',
	body: 'Meridian started as a spreadsheet a small studio was tired of maintaining. Five years on, it is how nearly ten thousand teams keep their plans honest.'
};

/** The story in chapters: a short title and a paragraph each. */
export const chapters = [
	{
		title: 'Where we started',
		body: 'In 2021 we were twelve people shipping client work from a roadmap nobody trusted. Every Monday began with an hour of reconciling it. So we built a plan that updates itself when the work moves.'
	},
	{
		title: 'What we believe',
		body: 'Plans should be calm. A good roadmap answers questions before anyone asks them, records why each decision was made, and never needs a meeting to stay true.'
	},
	{
		title: 'Where we are going',
		body: 'Next we are teaching the plan to report on itself: progress rolls up from real work, risks surface early, and status meetings become a choice rather than a ritual.'
	}
];

export const founder = {
	name: 'Maya Chen',
	role: 'Co-founder and CEO',
	portrait: 0,
	quote:
		'We never wanted a louder tool. We wanted the plan to be the quiet, reliable thing in the room.'
};

/** Pictures the story layouts draw from, strongest first. */
export const storyPhotos: AboutPhoto[] = [
	{
		subject: 'workplace',
		index: 3,
		alt: 'The Meridian studio, a bright room with a staircase and long desks'
	},
	{ subject: 'workplace', index: 0, alt: 'Part of the team reviewing a roadmap around a laptop' },
	{
		subject: 'architecture',
		index: 1,
		alt: 'A white stairway rising through the atrium of the building'
	},
	{ subject: 'workplace', index: 2, alt: 'Two designers talking through a change at a desk' },
	{ subject: 'architecture', index: 0, alt: 'The curved white facade of the studio building' }
];

export type ProfileSubject = 'company' | 'studio' | 'person';

export const profiles: Record<
	ProfileSubject,
	{
		eyebrow: string;
		title: string;
		body: string;
		/** A person introduces themselves with a portrait and a name. */
		person?: { name: string; role: string; portrait: number };
		blockTitle: Record<'stats' | 'services' | 'clients' | 'awards', string>;
		stats: Array<{ value: string; label: string; note: string }>;
		services: Array<{ title: string; body: string }>;
		awards: Array<{ title: string; by: string; year: string }>;
		photos: AboutPhoto[];
	}
> = {
	company: {
		eyebrow: 'Why Meridian',
		title: 'A small company with a calm, stubborn focus.',
		body: 'Forty-eight people in Lisbon and remote, building one product and saying no to almost everything else.',
		blockTitle: {
			stats: 'Meridian in numbers',
			services: 'What we make',
			clients: 'Teams who plan with us',
			awards: 'Recognition'
		},
		stats: [
			{ value: '9,800', label: 'teams planning weekly', note: '+1,200 this quarter' },
			{ value: '48', label: 'people, two offices', note: 'Lisbon and remote' },
			{ value: '4.9', label: 'average review score', note: 'Across 1,400 reviews' },
			{ value: '99.98%', label: 'uptime over 12 months', note: 'Independently audited' }
		],
		services: [
			{
				title: 'Living roadmaps',
				body: 'Plans that move when the work moves, with owners and dates on every milestone.'
			},
			{
				title: 'Decision log',
				body: 'Every decision, why it was made, and the work it shaped — searchable forever.'
			},
			{
				title: 'Calm reporting',
				body: 'Progress rolls up from real work, so status meetings become optional.'
			},
			{ title: 'Guest workspaces', body: 'Clients and partners see one project, and nothing else.' }
		],
		awards: [
			{ title: 'Best planning tool', by: 'Product Hunt Golden Kitty', year: '2025' },
			{ title: 'Top 50 SaaS to watch', by: 'The Workplace Review', year: '2025' },
			{ title: 'Great place to work', by: 'Lisbon Tech Awards', year: '2024' },
			{ title: 'Design excellence', by: 'Interface Awards', year: '2023' }
		],
		photos: [
			{ subject: 'workplace', index: 3, alt: 'The Lisbon studio, a bright room with a staircase' },
			{ subject: 'workplace', index: 1, alt: 'An open office with people working at long desks' },
			{ subject: 'workplace', index: 0, alt: 'A team reviewing a plan around a laptop' },
			{ subject: 'workplace', index: 4, alt: 'A full office floor with teams at work' }
		]
	},
	studio: {
		eyebrow: 'The studio',
		title: 'A planning studio for product teams.',
		body: 'Alongside the product, a small studio helps teams redesign how they plan: strategy, rituals and the tooling to keep them.',
		blockTitle: {
			stats: 'Six years of studio work',
			services: 'How we help',
			clients: 'Selected clients',
			awards: 'Awards and features'
		},
		stats: [
			{ value: '120+', label: 'teams coached', note: 'From four people to four hundred' },
			{ value: '6', label: 'years in practice', note: 'Since the first spreadsheet' },
			{ value: '3 wks', label: 'median engagement', note: 'Workshops to handover' },
			{ value: '92%', label: 'still planning our way', note: 'One year later' }
		],
		services: [
			{
				title: 'Planning strategy',
				body: 'We map how your teams plan today and design the cadence they will keep.'
			},
			{
				title: 'Ritual design',
				body: 'Stand-ups, reviews and retros rebuilt around decisions, not status.'
			},
			{
				title: 'Tooling setup',
				body: 'Workspaces, templates and integrations, configured and documented.'
			},
			{ title: 'Team coaching', body: 'Leads learn to run the plan without us within a quarter.' }
		],
		awards: [
			{ title: 'Studio of the year', by: 'Interface Awards', year: '2025' },
			{ title: 'Featured practice', by: 'Design Ops Weekly', year: '2024' },
			{ title: 'Best workshop series', by: 'Product Lisbon', year: '2024' },
			{ title: 'Honourable mention', by: 'Awwwards', year: '2023' }
		],
		photos: [
			{ subject: 'architecture', index: 0, alt: 'The curved white facade of the studio building' },
			{ subject: 'workplace', index: 2, alt: 'Two designers working through a plan at a desk' },
			{ subject: 'architecture', index: 1, alt: 'A white stairway rising through an atrium' },
			{ subject: 'desk', index: 0, alt: 'A notebook and laptop on a tidy desk' }
		]
	},
	person: {
		eyebrow: 'Hi, I’m Maya',
		title: 'I help product teams plan less and ship more.',
		body: 'Fifteen years as a designer and product lead, now co-founder of Meridian. I still take a few advisory clients a year.',
		person: { name: 'Maya Chen', role: 'Product advisor · Lisbon', portrait: 0 },
		blockTitle: {
			stats: 'A career in numbers',
			services: 'What I do',
			clients: 'Teams I have worked with',
			awards: 'Talks and awards'
		},
		stats: [
			{ value: '15', label: 'years in product', note: 'Design, then product, then founder' },
			{ value: '40+', label: 'teams advised', note: 'Seed to public company' },
			{ value: '6', label: 'products launched', note: 'Two used by millions' },
			{ value: '30', label: 'talks given', note: 'On planning and calm work' }
		],
		services: [
			{
				title: 'Product strategy',
				body: 'A roadmap your team believes in, built from the decisions you already made.'
			},
			{
				title: 'Leadership coaching',
				body: 'For first-time heads of product finding their cadence.'
			},
			{ title: 'Planning audits', body: 'Two weeks to find where your plan goes stale, and why.' },
			{ title: 'Workshops', body: 'Half-day sessions on decisions, rituals and calm delivery.' }
		],
		awards: [
			{ title: 'Product leader of the year', by: 'Lisbon Tech Awards', year: '2025' },
			{ title: 'Keynote, Planning in the open', by: 'ProductCon', year: '2024' },
			{ title: '40 under 40', by: 'The Workplace Review', year: '2023' },
			{ title: 'Speaker, Calm delivery', by: 'Mind the Product', year: '2022' }
		],
		photos: [
			{ subject: 'portrait', index: 0, alt: 'Portrait of Maya Chen' },
			{ subject: 'desk', index: 1, alt: 'Maya’s desk, a laptop by a window' },
			{ subject: 'workplace', index: 2, alt: 'Maya working through a plan with a client' },
			{ subject: 'architecture', index: 2, alt: 'The building where Maya keeps her studio' }
		]
	}
};
