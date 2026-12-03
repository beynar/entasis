import { photoOf } from '../content.js';

/**
 * Copy for the contact and booking sections, in the Meridian voice. Fixed: levers choose how
 * much shows and how it is laid out, never what it says.
 */
export const contactHeader = {
	eyebrow: 'Contact',
	title: 'Talk to a person who plans for a living.',
	body: 'Questions about Meridian, a rollout, or your plan? Write to us and a planning lead answers within one working day.'
};

export const bookingHeader = {
	eyebrow: 'Book a demo',
	title: 'See your roadmap in Meridian, live.',
	body: 'Thirty calm minutes with a planning lead. Bring your messiest plan; leave with it in one place.'
};

export const channels = [
	{
		icon: 'chat',
		title: 'Sales',
		body: 'Plans, pricing and rollouts for teams of 50 and more.',
		link: 'sales@meridian.app'
	},
	{
		icon: 'lifebuoy',
		title: 'Support',
		body: 'Help with your workspace, any day of the week.',
		link: 'help@meridian.app'
	},
	{
		icon: 'feather',
		title: 'Press',
		body: 'Interviews, assets and the story so far.',
		link: 'press@meridian.app'
	}
];

export const offices = [
	{ city: 'Lisbon', address: 'Rua da Prata 80, 1100-420', hours: 'Mon–Fri · 9:00–18:00 WET' },
	{ city: 'Toronto', address: '220 King St W, M5H 1K4', hours: 'Mon–Fri · 9:00–18:00 ET' },
	{ city: 'Berlin', address: 'Torstraße 109, 10119', hours: 'Mon–Fri · 9:00–18:00 CET' }
];

export const contactFaqs = [
	{
		title: 'How fast do you answer?',
		content:
			'Within one working day, and usually the same morning. Enterprise plans get a named lead.'
	},
	{
		title: 'Can I get a demo instead?',
		content: 'Yes. Pick “A demo” as the topic and we will send three times that suit your calendar.'
	},
	{
		title: 'Do you work with agencies?',
		content: 'Often. Guest access lets your clients see their plan and nothing else.'
	}
];

export const proof = {
	quote:
		'We wrote on a Tuesday, had a rollout plan by Thursday, and 400 people planning in Meridian two weeks later.',
	name: 'Ravi Shah',
	role: 'COO, Parallel',
	portrait: photoOf('portrait', 1),
	logos: ['Northwind', 'Lumen', 'Kestrel', 'Halcyon']
};

export const topics = [
	{ value: 'sales', label: 'Pricing and plans' },
	{ value: 'demo', label: 'A demo' },
	{ value: 'rollout', label: 'Rolling out to my company' },
	{ value: 'support', label: 'Help with my workspace' },
	{ value: 'other', label: 'Something else' }
];

export const teamSizes = [
	{ value: '1-10', label: '1–10 people' },
	{ value: '11-50', label: '11–50 people' },
	{ value: '51-250', label: '51–250 people' },
	{ value: '251+', label: '251 or more' }
];

export const contactPhoto = {
	src: photoOf('workplace', 2),
	alt: 'Two colleagues reviewing a laptop screen in front of a chalkboard wall'
};

export const callTypes = [
	{
		value: 'intro',
		label: 'Intro call',
		minutes: 15,
		body: 'A quick hello and the right next step.'
	},
	{
		value: 'demo',
		label: 'Product demo',
		minutes: 30,
		body: 'Your roadmap, rebuilt in Meridian live.'
	},
	{
		value: 'workshop',
		label: 'Planning workshop',
		minutes: 60,
		body: 'A deep dive with your leads.'
	}
];

export const hosts = [
	{ name: 'Maya Chen', role: 'Planning lead', photo: photoOf('portrait', 0) },
	{ name: 'Theo Park', role: 'Solutions engineer', photo: photoOf('portrait', 1) },
	{ name: 'Nora Ellis', role: 'Customer success', photo: photoOf('portrait', 2) }
];

export const bookingBenefits = [
	'A tour shaped around your own roadmap',
	'Answers on security, SSO and data residency',
	'A rollout plan you can share the same day',
	'No slides, no pressure, no follow-up spam'
];

export const bookingQuotes = [
	{
		quote:
			'The demo used our real roadmap. By the end, half the team had already asked for access.',
		name: 'Lena Marsh',
		role: 'Design Director, Halcyon'
	},
	{
		quote: 'Thirty minutes, and we left with a rollout plan we actually followed.',
		name: 'Idris Okafor',
		role: 'Founder, Fieldnote Studio'
	}
];

export const timezones = [
	{ value: 'Europe/Lisbon', label: 'Lisbon (WET)' },
	{ value: 'Europe/Berlin', label: 'Berlin (CET)' },
	{ value: 'America/Toronto', label: 'Toronto (ET)' },
	{ value: 'America/Los_Angeles', label: 'Los Angeles (PT)' }
];

/** Open slots for a weekday (0 = Sunday); weekends have none. Fixed, so every render agrees. */
export const slotsFor = (weekday: number) =>
	weekday === 0 || weekday === 6
		? []
		: [
				['09:00', '09:30', '10:30', '11:00', '14:00', '15:30'],
				['10:00', '11:30', '13:00', '14:30', '16:00', '16:30'],
				['09:30', '10:00', '12:00', '13:30', '15:00', '17:00']
			][weekday % 3];
