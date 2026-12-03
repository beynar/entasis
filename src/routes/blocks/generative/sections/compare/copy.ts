import type { Snippet } from 'svelte';
import { buildingsIcon } from 'entasis/icons/buildings';
import { compassIcon } from 'entasis/icons/compass';
import { tableIcon } from 'entasis/icons/table';

/**
 * The contenders: Meridian against the two ways teams plan without it. They are kinds of tool,
 * never real products, so a comparison stays fair without naming anyone.
 */
export interface Contender {
	id: 'us' | 'sheets' | 'suite';
	name: string;
	/** The name a phone's narrow table column can hold on one or two lines. */
	short: string;
	tagline: string;
	icon: Snippet;
}

export const contenders: Contender[] = [
	{
		id: 'us',
		name: 'Meridian',
		short: 'Meridian',
		tagline: 'Planning that keeps itself current',
		icon: compassIcon
	},
	{
		id: 'sheets',
		name: 'Spreadsheets',
		short: 'Sheets',
		tagline: 'Flexible, until the plan moves',
		icon: tableIcon
	},
	{
		id: 'suite',
		name: 'Legacy PM suite',
		short: 'PM suite',
		tagline: 'Powerful, and heavy to run',
		icon: buildingsIcon
	}
];

/** Columns shown for each count: two keeps the suite, the closest alternative. */
export const contendersFor = (columns: number) =>
	columns === 2 ? [contenders[0], contenders[2]] : contenders;

export type Cell = boolean | string;

export interface CompareRow {
	feature: string;
	hint: string;
	/** Values in `contenders` order: Meridian, spreadsheets, suite. */
	values: [Cell, Cell, Cell];
}

export const compareRows: CompareRow[] = [
	{
		feature: 'Living roadmaps',
		hint: 'Dates, owners and status move together when a milestone shifts.',
		values: [true, false, 'Manual']
	},
	{
		feature: 'Decision log',
		hint: 'Every decision links back to the work it shaped.',
		values: [true, false, false]
	},
	{
		feature: 'Two-way sync with GitHub and Slack',
		hint: 'Status follows merged code and posts where the team talks.',
		values: [true, false, 'Add-on']
	},
	{
		feature: 'Guest access per project',
		hint: 'Invite a client to one project and nothing else.',
		values: [true, 'Share the file', true]
	},
	{
		feature: 'One daily digest',
		hint: 'A single summary of what changed in the work you own.',
		values: [true, false, false]
	},
	{
		feature: 'Audit trail with undo',
		hint: 'Every change is versioned, attributed and reversible.',
		values: [true, 'Version history', true]
	},
	{
		feature: 'Time to set up',
		hint: 'From sign-up to the first plan the whole team trusts.',
		values: ['An afternoon', 'Instant', '6 to 8 weeks']
	}
];

export interface Metric {
	label: string;
	hint: string;
	unit: string;
	/** Values in `contenders` order. */
	values: [number, number, number];
	/** Whether a smaller number wins, which decides how the bars read. */
	lowerWins: boolean;
}

export const metrics: Metric[] = [
	{
		label: 'Planning a quarter',
		hint: 'From first draft to a plan everyone signs off.',
		unit: 'days',
		values: [2, 6, 9],
		lowerWins: true
	},
	{
		label: 'Status meetings',
		hint: 'Recurring syncs held only to share progress.',
		unit: 'per week',
		values: [1, 4, 5],
		lowerWins: true
	},
	{
		label: 'Releases on the planned date',
		hint: 'Share of releases that shipped when the roadmap said.',
		unit: '%',
		values: [94, 61, 72],
		lowerWins: false
	},
	{
		label: 'Onboarding a new lead',
		hint: 'Hours until a new lead can run their own plan.',
		unit: 'hours',
		values: [3, 8, 14],
		lowerWins: true
	}
];

export const tableHeader = {
	eyebrow: 'Compare',
	title: 'Why teams move their planning to Meridian.',
	body: 'The same work, three ways to run it. Here is what changes when the plan keeps itself current.'
};

export const metricsFootnote = 'Median across 1,200 teams in their first quarter, 2025 survey.';

/** The two sides of a before-and-after story. */
export const versus = {
	header: {
		eyebrow: 'Before and after',
		title: 'Planning used to be a second job.',
		body: 'Meridian replaces the spreadsheet, the status meeting and the chase for updates with one plan that moves with the work.'
	},
	before: {
		label: 'Without Meridian',
		title: 'The plan lives in five places',
		items: [
			{
				title: 'Status by chasing',
				body: 'Someone pings every owner each Friday and pastes replies into a sheet.'
			},
			{
				title: 'Dates drift in silence',
				body: 'A slipped milestone surfaces two weeks later, in a meeting.'
			},
			{
				title: 'Decisions get lost',
				body: 'Why a call was made lives in a thread nobody can find.'
			},
			{
				title: 'Reports take a day',
				body: 'Leadership updates are assembled by hand from four tools.'
			}
		]
	},
	after: {
		label: 'With Meridian',
		title: 'One plan that moves with the work',
		items: [
			{
				title: 'Status rolls up itself',
				body: 'Progress comes from merged code and finished tasks, not from asking.'
			},
			{
				title: 'Drift shows the same day',
				body: 'Dependents re-date the moment a milestone moves, and owners hear once.'
			},
			{
				title: 'Every decision has a home',
				body: 'The log links each call to the work it shaped, searchable for good.'
			},
			{
				title: 'Reports write themselves',
				body: 'A live summary is ready whenever someone asks for one.'
			}
		]
	}
};
