/** Copy for the metric sections, in the Meridian voice of `content.ts`. */
export const rowHeader = {
	eyebrow: 'By the numbers',
	title: 'Less syncing. More shipping.',
	body: 'What changes when a team plans, decides, and delivers in one place — measured across every Meridian workspace.'
};

/** The row's metrics: the four shared ones first, then two more for a grid of six. */
export const metrics = [
	{
		value: '38%',
		label: 'fewer status meetings',
		trend: '+12 pts this year',
		meter: { value: 38, max: 100 }
	},
	{
		value: '2.4×',
		label: 'faster planning cycles',
		trend: 'Median across teams',
		meter: { value: 2.4, max: 3 }
	},
	{
		value: '9,800',
		label: 'teams shipping weekly',
		trend: '+1,200 this quarter',
		meter: { value: 9800, max: 10000 }
	},
	{
		value: '99.98%',
		label: 'uptime over 12 months',
		trend: 'Independently audited',
		meter: { value: 99.98, max: 100 }
	},
	{
		value: '14 min',
		label: 'median time to a first plan',
		trend: '−6 min since spring',
		meter: { value: 14, max: 30 }
	},
	{
		value: '4.9',
		label: 'average rating, 1,400 reviews',
		trend: '+0.2 this year',
		meter: { value: 4.9, max: 5 }
	}
];

export const proof = {
	people: [
		{ name: 'Maya Chen' },
		{ name: 'Theo Park' },
		{ name: 'Nora Ellis' },
		{ name: 'Idris Okafor' }
	],
	text: 'Rated 4.9 by 1,400 planning teams'
};

export const rowActions = { primary: 'Read the 2026 report', secondary: 'Customer stories' };

export const chartHeader = {
	eyebrow: 'Growth',
	title: 'Teams that plan in Meridian keep shipping.',
	body: 'Weekly shipping teams across every workspace — and the numbers behind the curve.'
};

export const periods = ['2025', '2026'] as const;
export type Period = (typeof periods)[number];

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Teams shipping weekly, in thousands, January to December, per year. */
export const growth: Record<Period, { month: string; value: number }[]> = {
	'2025': [1.2, 1.3, 1.5, 1.6, 1.8, 1.9, 2.1, 2.2, 2.4, 2.6, 2.8, 3.0].map((value, index) => ({
		month: months[index],
		value
	})),
	'2026': [3.1, 3.4, 4.0, 4.3, 5.1, 5.4, 6.2, 6.8, 7.7, 8.2, 9.1, 9.8].map((value, index) => ({
		month: months[index],
		value
	}))
};

/** Share of planned work shipped on time, per quarter. */
export const quarters: Record<Period, { quarter: string; value: number }[]> = {
	'2025': [
		{ quarter: 'Q1', value: 34 },
		{ quarter: 'Q2', value: 47 },
		{ quarter: 'Q3', value: 58 },
		{ quarter: 'Q4', value: 71 }
	],
	'2026': [
		{ quarter: 'Q1', value: 52 },
		{ quarter: 'Q2', value: 67 },
		{ quarter: 'Q3', value: 80 },
		{ quarter: 'Q4', value: 91 }
	]
};

/** How teams rate their own planning, out of 100, a year apart. */
export const profile: Record<Period, { area: string; value: number }[]> = {
	'2025': [
		{ area: 'Clarity', value: 52 },
		{ area: 'Focus', value: 48 },
		{ area: 'Pace', value: 61 },
		{ area: 'Reporting', value: 44 },
		{ area: 'Alignment', value: 55 }
	],
	'2026': [
		{ area: 'Clarity', value: 86 },
		{ area: 'Focus', value: 79 },
		{ area: 'Pace', value: 83 },
		{ area: 'Reporting', value: 91 },
		{ area: 'Alignment', value: 84 }
	]
};

/** Planning hours a person gets back each week, by how the team plans. */
export const race: Record<Period, { name: string; value: number; own?: boolean }[]> = {
	'2025': [
		{ name: 'Meridian', value: 4.1, own: true },
		{ name: 'Legacy tracker', value: 2.2 },
		{ name: 'Docs and chat', value: 1.4 },
		{ name: 'Spreadsheets', value: 0.6 }
	],
	'2026': [
		{ name: 'Meridian', value: 6.2, own: true },
		{ name: 'Legacy tracker', value: 2.4 },
		{ name: 'Docs and chat', value: 1.5 },
		{ name: 'Spreadsheets', value: 0.7 }
	]
};

/** The number over each chart kind, per year. */
export const heroes: Record<
	'growth' | 'quarters' | 'profile' | 'race',
	{ label: string; caption: string; values: Record<Period, { value: string; trend: string }> }
> = {
	growth: {
		label: 'teams shipping weekly',
		caption: 'Teams shipping weekly, January to December, in thousands',
		values: {
			'2025': { value: '3,000', trend: '+1,800 this year' },
			'2026': { value: '9,800', trend: '+6,700 this year' }
		}
	},
	quarters: {
		label: 'of planned work shipped on time',
		caption: 'Share of planned work shipped on time, by quarter',
		values: {
			'2025': { value: '71%', trend: '+13 pts this year' },
			'2026': { value: '91%', trend: '+20 pts this year' }
		}
	},
	profile: {
		label: 'planning health score',
		caption: 'How teams rate their planning, out of 100, by area',
		values: {
			'2025': { value: '52', trend: 'Baseline survey' },
			'2026': { value: '85', trend: '+33 since 2025' }
		}
	},
	race: {
		label: 'hours back per person, every week',
		caption: 'Planning hours saved per person each week, by planning method',
		values: {
			'2025': { value: '4.1 h', trend: '1.9× the next method' },
			'2026': { value: '6.2 h', trend: '2.6× the next method' }
		}
	}
};

export const supporting = [
	{
		value: '38%',
		label: 'fewer status meetings',
		trend: '+12 pts this year',
		meter: { value: 38, max: 100 }
	},
	{
		value: '2.4×',
		label: 'faster planning cycles',
		trend: 'Median across teams',
		meter: { value: 2.4, max: 3 }
	},
	{
		value: '99.98%',
		label: 'uptime over 12 months',
		trend: 'Independently audited',
		meter: { value: 99.98, max: 100 }
	}
];
