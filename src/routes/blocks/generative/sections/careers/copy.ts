import type { PhotoSubject } from '../content.js';

/**
 * Careers copy beyond the shared deck: the open roles, and what working at Meridian is like —
 * its values, perks, the numbers people give it, and the rooms it works in. Same calm voice as
 * the rest of the Meridian deck.
 */
export interface RolePhoto {
	subject: PhotoSubject;
	index: number;
	alt: string;
}

export interface Role {
	title: string;
	team: string;
	location: string;
	type: string;
	/** One line about the work, shown where a role gets room for it. */
	summary: string;
	/** The yearly band and the person the role reports to, shown on a featured opening. */
	salary: string;
	reportsTo: string;
	photo: RolePhoto;
}

export const roles: Role[] = [
	{
		title: 'Senior Product Engineer, Sync',
		team: 'Engineering',
		location: 'Remote, Europe',
		type: 'Full-time',
		summary: 'Make two-way sync feel instant, even when three tools change the same milestone.',
		salary: '$150–180k',
		reportsTo: 'Theo Park',
		photo: {
			subject: 'workplace',
			index: 0,
			alt: 'Four colleagues gathered around a laptop at a shared desk'
		}
	},
	{
		title: 'Product Designer',
		team: 'Design',
		location: 'Lisbon or remote',
		type: 'Full-time',
		summary: 'Shape the roadmap views thousands of teams open every Monday morning.',
		salary: '$120–145k',
		reportsTo: 'Nora Ellis',
		photo: {
			subject: 'workplace',
			index: 2,
			alt: 'Two designers reviewing a layout on a laptop in front of a chalkboard'
		}
	},
	{
		title: 'Staff Engineer, Infrastructure',
		team: 'Engineering',
		location: 'Remote, Americas',
		type: 'Full-time',
		summary: 'Keep every workspace fast and boring to run, in two regions and counting.',
		salary: '$175–210k',
		reportsTo: 'Theo Park',
		photo: {
			subject: 'workplace',
			index: 3,
			alt: 'A loft studio with long shared desks and a steel staircase'
		}
	},
	{
		title: 'Customer Success Lead',
		team: 'Customers',
		location: 'New York',
		type: 'Full-time',
		summary: 'Move large teams in without a single lost week of planning.',
		salary: '$110–130k',
		reportsTo: 'Ana Ruiz',
		photo: {
			subject: 'workplace',
			index: 1,
			alt: 'Teammates talking across their desks in a bright open office'
		}
	},
	{
		title: 'Design Researcher',
		team: 'Design',
		location: 'Remote',
		type: 'Contract',
		summary: 'Sit in on planning rituals and bring back what teams actually do.',
		salary: '$90/hour',
		reportsTo: 'Nora Ellis',
		photo: {
			subject: 'desk',
			index: 0,
			alt: 'A laptop, a cup of coffee and a notepad on a wooden desk'
		}
	},
	{
		title: 'Solutions Engineer',
		team: 'Customers',
		location: 'London or remote',
		type: 'Full-time',
		summary: 'Connect Meridian to the tools a company already trusts.',
		salary: '$130–155k',
		reportsTo: 'Ana Ruiz',
		photo: {
			subject: 'workplace',
			index: 4,
			alt: 'A wide open-plan floor with rows of desks under long ceiling lights'
		}
	}
];

/** The teams roles are filed under, in the order a filter lists them. */
export const roleTeams = ['Engineering', 'Design', 'Customers'];

export interface CultureItem {
	title: string;
	body: string;
}

export const values: CultureItem[] = [
	{
		title: 'Calm by default',
		body: 'We protect focus: fewer meetings, written decisions, no pings after hours.'
	},
	{
		title: 'Ship the plan',
		body: 'Small releases every week. A good plan is one that reaches customers.'
	},
	{
		title: 'Own the outcome',
		body: 'Everyone talks to customers, and everyone can stop a release.'
	},
	{
		title: 'Work from anywhere',
		body: 'Twelve countries, four time zones, one shared afternoon of overlap.'
	},
	{
		title: 'Write it down',
		body: 'A decision nobody wrote down was never made. The log is the meeting.'
	},
	{
		title: 'Leave room',
		body: 'Plans keep slack on purpose, so a good surprise always fits.'
	}
];

export const perks: CultureItem[] = [
	{
		title: 'Remote-first',
		body: 'Work from home, a hub, or a café, with a yearly offsite to meet in person.'
	},
	{
		title: 'Slow August',
		body: 'Four-day weeks all August, for everyone, every year.'
	},
	{
		title: 'Learning budget',
		body: '$2,000 a year for books, courses and conferences you choose.'
	},
	{
		title: 'Equity for every hire',
		body: 'Everyone owns a part of what we build, from the first day.'
	},
	{
		title: 'Parental leave',
		body: 'Twenty weeks, fully paid, for every parent, however the family grows.'
	},
	{
		title: 'Home office',
		body: 'A desk, a chair and a screen you like, set up before your first week.'
	}
];

export interface Score {
	/** The figure, animated in; `decimals` keeps a rating like 4.8 honest. */
	value: number;
	decimals?: number;
	suffix?: string;
	label: string;
	detail: string;
	/** What draws under the number: stars out of five, a meter out of 100, or nothing. */
	vignette: 'rating' | 'meter' | 'none';
}

export const scores: Score[] = [
	{
		value: 4.8,
		decimals: 1,
		suffix: '/5',
		label: 'Team survey',
		detail: 'Our anonymous survey, every spring and autumn.',
		vignette: 'rating'
	},
	{
		value: 94,
		suffix: '%',
		label: 'Would recommend us',
		detail: 'to a friend looking for a calmer job.',
		vignette: 'meter'
	},
	{
		value: 20,
		suffix: ' wks',
		label: 'Parental leave',
		detail: 'Fully paid, for every parent.',
		vignette: 'none'
	},
	{
		value: 91,
		suffix: '%',
		label: 'Stay past year two',
		detail: 'People come for the product and stay for the pace.',
		vignette: 'meter'
	},
	{
		value: 12,
		label: 'Countries',
		detail: 'Four time zones, one shared afternoon.',
		vignette: 'none'
	},
	{
		value: 4.9,
		decimals: 1,
		suffix: '/5',
		label: 'Onboarding',
		detail: 'How new hires rate their first month.',
		vignette: 'rating'
	}
];

export interface WorkplacePhoto {
	index: number;
	alt: string;
	caption: string;
}

/** The workplace set, captioned: one picture per room or ritual. */
export const workplacePhotos: WorkplacePhoto[] = [
	{
		index: 0,
		alt: 'Four colleagues gathered around a laptop at a shared desk',
		caption: 'Pairing on the import preview'
	},
	{
		index: 2,
		alt: 'Two designers reviewing a layout on a laptop in front of a chalkboard',
		caption: 'Design critique, every Thursday'
	},
	{
		index: 3,
		alt: 'A loft studio with long shared desks and a steel staircase',
		caption: 'The Lisbon hub, open to anyone passing through'
	},
	{
		index: 1,
		alt: 'Teammates talking across their desks in a bright open office',
		caption: 'Planning week, the one time we all meet'
	},
	{
		index: 4,
		alt: 'A wide open-plan floor with rows of desks under long ceiling lights',
		caption: 'Offsite, on a borrowed floor in Porto'
	}
];
