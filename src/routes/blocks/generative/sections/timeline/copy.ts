import type { PhotoSubject } from '../content.js';

/** What a milestone timeline tells: the company's years, the product's releases, or a career. */
export type MilestoneSubject = 'company' | 'product' | 'career';

export interface Milestone {
	when: string;
	/** The figure a ruler or ledger sets large: a count, a version, or an employer. */
	value: string;
	unit: string;
	title: string;
	caption: string;
	photo: { subject: PhotoSubject; index: number; alt: string };
}

export const timelineHeaders: Record<
	MilestoneSubject,
	{ eyebrow: string; title: string; body: string; latest: string }
> = {
	company: {
		eyebrow: 'Our story',
		title: 'Six years of calmer planning.',
		body: 'From a spreadsheet replacement for one team to the place nearly ten thousand teams plan their work.',
		latest: 'Today'
	},
	product: {
		eyebrow: 'Release history',
		title: 'How Meridian grew up.',
		body: 'Every major release, from the first shared roadmap to plans that report on themselves.',
		latest: 'Latest'
	},
	career: {
		eyebrow: 'Experience',
		title: 'Fifteen years of shipping plans.',
		body: 'Maya Chen, co-founder and CEO: the teams, products and lessons that led to Meridian.',
		latest: 'Now'
	}
};

export const milestoneSets: Record<MilestoneSubject, Milestone[]> = {
	company: [
		{
			when: '2021',
			value: '1',
			unit: 'team',
			title: 'Founded inside a studio',
			caption: 'Meridian starts as an internal tool at a 12-person studio.',
			photo: {
				subject: 'workplace',
				index: 2,
				alt: 'Two founders working through a plan at a desk'
			}
		},
		{
			when: '2022',
			value: '400',
			unit: 'teams',
			title: 'Public beta',
			caption: 'The decision log ships and becomes the reason people stay.',
			photo: { subject: 'desk', index: 0, alt: 'A notebook and laptop on a tidy desk' }
		},
		{
			when: '2023',
			value: '2,100',
			unit: 'teams',
			title: 'Agencies arrive',
			caption: 'Two-way sync and guest access open Meridian to agencies.',
			photo: { subject: 'workplace', index: 0, alt: 'A team gathered around a laptop' }
		},
		{
			when: '2024',
			value: '5,600',
			unit: 'teams',
			title: 'Ready for enterprise',
			caption: 'SOC 2, SSO, and the first organisations above a thousand seats.',
			photo: {
				subject: 'architecture',
				index: 2,
				alt: 'A modern office building against a blue sky'
			}
		},
		{
			when: '2025',
			value: '48',
			unit: 'people',
			title: 'A home in Lisbon',
			caption: 'The team doubles and opens a studio by the river.',
			photo: {
				subject: 'workplace',
				index: 3,
				alt: 'A bright studio with a staircase and long desks'
			}
		},
		{
			when: '2026',
			value: '9,800',
			unit: 'teams',
			title: 'Meridian 3.0',
			caption: 'Living roadmaps that report on themselves.',
			photo: { subject: 'workplace', index: 4, alt: 'A large office floor with teams at work' }
		}
	],
	product: [
		{
			when: 'Mar 2022',
			value: 'v1.0',
			unit: 'Beta',
			title: 'Shared roadmaps',
			caption: 'One plan the whole team edits, with owners and dates on every milestone.',
			photo: { subject: 'desk', index: 1, alt: 'A laptop open on a desk by a window' }
		},
		{
			when: 'Oct 2022',
			value: 'v1.4',
			unit: 'Decisions',
			title: 'The decision log',
			caption: 'Capture why, not just what; every decision links to the work it shaped.',
			photo: { subject: 'desk', index: 0, alt: 'A notebook and laptop on a tidy desk' }
		},
		{
			when: 'Jun 2023',
			value: 'v2.0',
			unit: 'Sync',
			title: 'Two-way sync',
			caption: 'Issues, pull requests and docs stay current across the tools teams use.',
			photo: { subject: 'abstract', index: 0, alt: 'Soft overlapping waves of colour' }
		},
		{
			when: 'Feb 2024',
			value: 'v2.3',
			unit: 'Guests',
			title: 'Guest access',
			caption: 'Clients see one project, and nothing else in the workspace.',
			photo: { subject: 'abstract', index: 1, alt: 'A gradient of blue and violet light' }
		},
		{
			when: 'Nov 2024',
			value: 'v2.6',
			unit: 'Digest',
			title: 'Calm notifications',
			caption: 'One digest a day, tuned to what each person owns.',
			photo: { subject: 'abstract', index: 3, alt: 'Smooth folds of pale colour' }
		},
		{
			when: 'Sep 2026',
			value: 'v3.0',
			unit: 'Reports',
			title: 'Living roadmaps',
			caption: 'Progress rolls up from real work; status meetings become optional.',
			photo: { subject: 'desk', index: 2, alt: 'A planning board on a desk' }
		}
	],
	career: [
		{
			when: '2011 – 2013',
			value: 'Fieldnote',
			unit: 'Lisbon',
			title: 'Product designer',
			caption:
				'Designed booking flows for travel clients; learned to plan with people outside the team.',
			photo: { subject: 'workplace', index: 1, alt: 'An open studio with long shared desks' }
		},
		{
			when: '2013 – 2015',
			value: 'Kestrel',
			unit: 'Berlin',
			title: 'Senior designer',
			caption: 'Led the redesign of the developer console used by forty thousand teams.',
			photo: {
				subject: 'workplace',
				index: 2,
				alt: 'Two people talking through a change at a desk'
			}
		},
		{
			when: '2015 – 2017',
			value: 'Northwind',
			unit: 'London',
			title: 'Product manager',
			caption: 'Ran the first quarterly planning that finished in a single afternoon.',
			photo: { subject: 'architecture', index: 0, alt: 'The curved white facade of a building' }
		},
		{
			when: '2017 – 2019',
			value: 'Halcyon',
			unit: 'Remote',
			title: 'Head of product',
			caption: 'Grew the product team from four to thirty, across six time zones.',
			photo: { subject: 'desk', index: 1, alt: 'A laptop on a desk by a window' }
		},
		{
			when: '2019 – 2021',
			value: 'Parallel',
			unit: 'London',
			title: 'VP Product',
			caption: 'Rebuilt how four hundred people planned, and wrote down every decision.',
			photo: { subject: 'architecture', index: 1, alt: 'A white stairway rising through an atrium' }
		},
		{
			when: '2021 – today',
			value: 'Meridian',
			unit: 'Lisbon',
			title: 'Co-founder, CEO',
			caption: 'Building the calm planning tool she wished she had at every step.',
			photo: { subject: 'workplace', index: 3, alt: 'A bright studio with a staircase' }
		}
	]
};

export const phasesHeader = {
	eyebrow: 'Rollout plan',
	title: 'From first call to the whole company.',
	body: 'How a Meridian rollout runs, phase by phase — the same plan we share with every new team.'
};

export const phases = [
	{
		title: 'Discover',
		when: 'Week 1',
		body: 'We map how your teams plan today: the tools, the rituals, and where the plan goes stale.',
		deliverables: ['Planning audit', 'Stakeholder map', 'Success measures'],
		photo: {
			subject: 'workplace' as PhotoSubject,
			index: 0,
			alt: 'A team mapping its plan around a laptop'
		}
	},
	{
		title: 'Plan',
		when: 'Weeks 2–3',
		body: 'Your first roadmap moves into Meridian, with owners, dates and the decisions behind them.',
		deliverables: ['Workspace setup', 'Roadmap import', 'Decision log seeded'],
		photo: { subject: 'desk' as PhotoSubject, index: 0, alt: 'A notebook and laptop on a desk' }
	},
	{
		title: 'Pilot',
		when: 'Weeks 4–6',
		body: 'Two teams run their rituals from Meridian while we tune templates and integrations.',
		deliverables: ['Two pilot teams', 'Sync with your tools', 'Ritual templates'],
		photo: {
			subject: 'workplace' as PhotoSubject,
			index: 2,
			alt: 'Two people reviewing a change together'
		}
	},
	{
		title: 'Launch',
		when: 'Weeks 7–8',
		body: 'Every team moves over in waves, with live training and a channel for questions.',
		deliverables: ['Rollout waves', 'Live training', 'Admin handover'],
		photo: { subject: 'workplace' as PhotoSubject, index: 4, alt: 'A full office floor at work' }
	},
	{
		title: 'Grow',
		when: 'Quarter 2',
		body: 'Quarterly reviews keep the plan honest, and we measure against the goals set in week one.',
		deliverables: ['Quarterly review', 'Usage report', 'Roadmap health check'],
		photo: {
			subject: 'architecture' as PhotoSubject,
			index: 2,
			alt: 'A building rising into a blue sky'
		}
	}
];
