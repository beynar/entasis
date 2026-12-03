import type { PhotoSubject } from '../content.js';

/**
 * Field Notes, Meridian's journal: the stories an editor picks for the week, the topics they file
 * under, the honours the journal has collected, and the archive of past issues. Photos come from
 * the shared sets by subject and index, so every story keeps its own picture.
 */
export interface Story {
	id: string;
	kicker: string;
	title: string;
	standfirst: string;
	author: string;
	minutes: number;
	date: string;
	photo: [PhotoSubject, number];
}

export const picksCopy = {
	issue: 'Field Notes · Issue 48 · Monday 23 November',
	title: 'Editor’s picks',
	standfirst:
		'Five stories worth your Monday: how planning teams decide, slow down and ship anyway.',
	link: 'All stories'
};

export const leadStory: Story = {
	id: 'four-day',
	kicker: 'Work',
	// A word joiner keeps “six-week” on one line: a display line never breaks at its hyphen.
	title: 'We tried planning in six-\u2060week cycles for a year. Here is what broke first.',
	standfirst:
		'Shorter cycles were meant to cure the endless roadmap. At three small teams they mostly exposed how much of the quarter went to meetings nobody needed.',
	author: 'Nora Ellis',
	minutes: 12,
	date: 'Nov 23',
	photo: ['workplace', 1]
};

export const stories: Story[] = [
	{
		id: 'decision-log',
		kicker: 'Practice',
		title: 'The decision log that outlived three reorgs',
		standfirst: 'Why one team writes down the reason, not the result, and still reads it back.',
		author: 'Theo Park',
		minutes: 6,
		date: 'Nov 21',
		photo: ['desk', 0]
	},
	{
		id: 'quiet-office',
		kicker: 'Places',
		title: 'Inside the quiet floor: an office built around one standing meeting',
		standfirst:
			'A studio in Lisbon moved every ritual into one room, and found the rest of the week.',
		author: 'Lena Marsh',
		minutes: 9,
		date: 'Nov 19',
		photo: ['architecture', 0]
	},
	{
		id: 'friday-deploys',
		kicker: 'Opinion',
		title: 'Please stop booking reviews for 4:45 on a Friday',
		standfirst:
			'A short case for the Tuesday morning review, from someone who has sat through both.',
		author: 'Idris Okafor',
		minutes: 4,
		date: 'Nov 18',
		photo: ['abstract', 0]
	},
	{
		id: 'roadmap-walk',
		kicker: 'Field trip',
		title: 'Walking the roadmap: a planning offsite with no slides',
		standfirst: 'Twelve people, one coastline and a printed plan they were allowed to fold.',
		author: 'Ana Ruiz',
		minutes: 8,
		date: 'Nov 16',
		photo: ['landscape', 3]
	},
	{
		id: 'estimates',
		kicker: 'Craft',
		title: 'Estimates are a conversation, not a number',
		standfirst: 'What changes when a team stops defending dates and starts trading scope.',
		author: 'Maya Chen',
		minutes: 7,
		date: 'Nov 14',
		photo: ['workplace', 3]
	}
];

export interface Topic {
	id: string;
	name: string;
	count: number;
	description: string;
	recent: string[];
	photo: [PhotoSubject, number];
}

export const topics: Topic[] = [
	{
		id: 'planning',
		name: 'Planning',
		count: 42,
		description: 'Roadmaps, cycles and the dates teams actually keep.',
		recent: [
			'Six-week cycles, one year in',
			'The roadmap nobody opens',
			'Estimates are a conversation'
		],
		photo: ['desk', 1]
	},
	{
		id: 'decisions',
		name: 'Decisions',
		count: 36,
		description: 'How teams decide, record why, and read it back.',
		recent: [
			'The decision log that outlived three reorgs',
			'Disagree, write it down, commit',
			'A template for the hard call'
		],
		photo: ['desk', 0]
	},
	{
		id: 'rituals',
		name: 'Rituals',
		count: 27,
		description: 'Stand-ups, reviews and retros worth keeping.',
		recent: [
			'Please stop booking Friday reviews',
			'The fifteen-minute retro',
			'One meeting, the whole week'
		],
		photo: ['workplace', 0]
	},
	{
		id: 'places',
		name: 'Places',
		count: 21,
		description: 'Offices, studios and the rooms where plans get made.',
		recent: ['Inside the quiet floor', 'A studio with no meeting rooms', 'Walking the roadmap'],
		photo: ['architecture', 1]
	},
	{
		id: 'people',
		name: 'People',
		count: 18,
		description: 'Interviews with the people who run the work.',
		recent: [
			'The operations lead who cancelled status',
			'A designer’s planning notebook',
			'Twelve questions for a COO'
		],
		photo: ['portrait', 2]
	},
	{
		id: 'tools',
		name: 'Tools',
		count: 14,
		description: 'Notes on software, paper and the space between.',
		recent: ['Paper roadmaps, revisited', 'The case for fewer tools', 'Shortcuts we kept'],
		photo: ['abstract', 2]
	}
];

export interface Honour {
	id: string;
	year: number;
	title: string;
	note: string;
	issuer: string;
	photo: [PhotoSubject, number];
}

export const honours: Honour[] = [
	{
		id: 'cover-26',
		year: 2026,
		title: 'Cover of the year, Form Quarterly',
		note: 'Issue 44, “The slow quarter”',
		issuer: 'Form Quarterly',
		photo: ['abstract', 3]
	},
	{
		id: 'essay-25',
		year: 2025,
		title: 'Best long-\u2060form essay',
		note: 'Six-week cycles, one year in',
		issuer: 'Workflow Review',
		photo: ['workplace', 1]
	},
	{
		id: 'type-24',
		year: 2024,
		title: 'Type directors selection',
		note: 'The Field Notes masthead',
		issuer: 'Type Directors',
		photo: ['abstract', 1]
	},
	{
		id: 'photo-23',
		year: 2023,
		title: 'Editorial photography, shortlist',
		note: 'Walking the roadmap series',
		issuer: 'Northern Design Awards',
		photo: ['landscape', 4]
	},
	{
		id: 'indie-22',
		year: 2022,
		title: 'Independent journal honour',
		note: 'For the first twelve issues',
		issuer: 'Press Circle',
		photo: ['architecture', 2]
	},
	{
		id: 'night-21',
		year: 2021,
		title: 'Newsletter of the year',
		note: 'The Monday brief',
		issuer: 'The Software Guild',
		photo: ['desk', 2]
	}
];

export interface ArchiveEntry {
	id: string;
	year: number;
	number: number;
	date: string;
	title: string;
	editor: string;
	photo: [PhotoSubject, number];
}

export const archive: ArchiveEntry[] = [
	{
		id: 'n48',
		year: 2026,
		number: 48,
		date: 'Nov 23',
		title: 'The planning issue',
		editor: 'Nora Ellis',
		photo: ['workplace', 1]
	},
	{
		id: 'n47',
		year: 2026,
		number: 47,
		date: 'Aug 17',
		title: 'Rooms where plans get made',
		editor: 'Lena Marsh',
		photo: ['architecture', 0]
	},
	{
		id: 'n46',
		year: 2026,
		number: 46,
		date: 'May 11',
		title: 'Slow decisions',
		editor: 'Theo Park',
		photo: ['desk', 1]
	},
	{
		id: 'n45',
		year: 2025,
		number: 45,
		date: 'Nov 24',
		title: 'Six weeks at a time',
		editor: 'Maya Chen',
		photo: ['landscape', 3]
	},
	{
		id: 'n44',
		year: 2025,
		number: 44,
		date: 'Aug 18',
		title: 'The slow quarter',
		editor: 'Nora Ellis',
		photo: ['abstract', 3]
	},
	{
		id: 'n43',
		year: 2024,
		number: 43,
		date: 'Nov 25',
		title: 'Everything in one room',
		editor: 'Idris Okafor',
		photo: ['architecture', 1]
	}
];

export const indexCopy = {
	topics: {
		label: 'Field Notes · Index',
		title: 'Browse by topic',
		body: 'Every story files under one topic. Start with the part of the work you own, or read across.',
		summary: [
			{ value: '06', label: 'Topics' },
			{ value: '158', label: 'Stories' },
			{ value: '48', label: 'Issues' }
		]
	},
	honours: {
		label: 'Field Notes · Recognition',
		title: 'Honours',
		body: 'Field Notes is written by four people at Meridian. These are the citations that changed the work.',
		summary: [
			{ value: '06', label: 'Honours' },
			{ value: '2021', label: 'Since' },
			{ value: '04', label: 'Juries' }
		]
	},
	archive: {
		label: 'Field Notes · Archive',
		title: 'Every issue, by year',
		body: 'Forty-eight issues since 2019, each one a quarter of planning written down. Pick a year.',
		summary: [
			{ value: '48', label: 'Issues' },
			{ value: '2019', label: 'Since' },
			{ value: '4', label: 'A year' }
		]
	}
};
