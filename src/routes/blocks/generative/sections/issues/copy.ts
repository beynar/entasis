import type { PhotoSubject } from '../content.js';

/**
 * Meridian Quarterly, the printed journal, and its two smaller siblings: issues with their cover
 * lines and contents, and the three publications a reader can subscribe to. Photos come from the
 * shared sets by subject and index.
 */
export interface Issue {
	number: number;
	season: string;
	date: string;
	coverLine: string;
	subline: string;
	pages: number;
	photo: [PhotoSubject, number];
}

export const journal = {
	name: 'Meridian',
	full: 'Meridian Quarterly',
	price: '£14'
};

export const issues: Issue[] = [
	{
		number: 48,
		season: 'Winter 2026',
		date: 'Nov 23, 2026',
		coverLine: 'The planning issue',
		subline: 'Twelve teams on the dates they kept',
		pages: 164,
		photo: ['architecture', 0]
	},
	{
		number: 47,
		season: 'Autumn 2026',
		date: 'Aug 17, 2026',
		coverLine: 'Rooms where plans get made',
		subline: 'Offices built around one meeting',
		pages: 148,
		photo: ['architecture', 1]
	},
	{
		number: 46,
		season: 'Summer 2026',
		date: 'May 11, 2026',
		coverLine: 'Slow decisions',
		subline: 'Why the best calls take a week',
		pages: 152,
		photo: ['landscape', 3]
	},
	{
		number: 45,
		season: 'Spring 2026',
		date: 'Feb 16, 2026',
		coverLine: 'Six weeks at a time',
		subline: 'A year of shorter cycles',
		pages: 140,
		photo: ['landscape', 4]
	},
	{
		number: 44,
		season: 'Winter 2025',
		date: 'Nov 24, 2025',
		coverLine: 'The slow quarter',
		subline: 'Notes from a team that paused',
		pages: 156,
		photo: ['abstract', 3]
	}
];

/** What the newest issue holds, with its folios. */
export const contents = [
	{ page: '08', title: 'Twelve teams on the dates they kept' },
	{ page: '34', title: 'The roadmap nobody opens' },
	{ page: '61', title: 'Inside the quiet floor' },
	{ page: '92', title: 'Interview: the COO who cancelled status' }
];

export const coversCopy = {
	label: 'Meridian Quarterly · Since 2019',
	title: 'A quarterly about the way teams plan',
	body: 'Around 160 pages of essays, interviews and photographs on planning, printed on uncoated paper four times a year.',
	primary: 'Subscribe from £36',
	secondary: 'Browse back issues',
	backIssues: 'Back issues',
	inside: 'In this issue'
};

export interface Publication {
	id: string;
	masthead: string;
	format: string;
	cadence: string;
	coverLine: string;
	subline: string;
	number: string;
}

export const publications: Publication[] = [
	{
		id: 'field-notes',
		masthead: 'Field Notes',
		format: 'Essays',
		cadence: 'Every Friday',
		coverLine: 'The decision issue',
		subline: 'Long reads on how teams plan',
		number: 'No. 212'
	},
	{
		id: 'monday',
		masthead: 'Monday',
		format: 'The brief',
		cadence: 'Every Monday',
		coverLine: 'Five things worth your week',
		subline: 'Five minutes, before stand-up',
		number: 'No. 318'
	},
	{
		id: 'quarterly',
		masthead: 'Meridian',
		format: 'Print',
		cadence: 'Four times a year',
		coverLine: 'The planning issue',
		subline: '164 pages, posted free',
		number: 'No. 48'
	}
];

export const subscribeCopy = {
	label: 'Subscribe · Meridian Quarterly',
	title: 'Planning, written down. Delivered four times a year.',
	trioTitle: 'Three small publications, one subscription.',
	body: 'Long reads on how teams decide, slow down and ship anyway, from the people who build Meridian. Read it on paper, in your inbox, or both.',
	trioBody:
		'Field Notes on Fridays, the Monday brief before stand-up, and the Quarterly in your letterbox. Pick one, or take all three.',
	listLabel: 'Recent issues',
	action: 'Subscribe',
	secondary: 'Browse back issues',
	priceLine: '£36 a year · four issues, posted free',
	trioPriceLine: '£44 a year for all three · cancel any time',
	consent: 'Send me the Monday brief as well.',
	note: 'No spam. One click to leave, and your address never leaves Meridian.',
	done: 'You’re on the list. Issue 49 lands in February.'
};

export const plans = [
	{
		value: 'print',
		label: 'Print',
		price: '£36',
		per: 'a year',
		detail: 'Four issues, posted free'
	},
	{
		value: 'digital',
		label: 'Digital',
		price: '£18',
		per: 'a year',
		detail: 'Every issue and the archive'
	},
	{
		value: 'both',
		label: 'Both',
		price: '£44',
		per: 'a year',
		detail: 'Print, digital and the brief'
	}
];

/** The meta row under a masthead band. */
export const mastheadMeta = [
	{ label: 'Issue', value: 'No. 48, Winter 2026' },
	{ label: 'In this issue', value: 'Twelve teams, revisited' },
	{ label: 'Interviews', value: 'Four people who run the plan' },
	{ label: 'Print', value: '164 pages, £14' }
];
