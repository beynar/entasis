import type { PhotoSubject } from '../content.js';

/**
 * The Meridian library: guides to read, courses to take, and reports to download, four of each so
 * every layout fills from any shelf. Reports also feed the white-paper section.
 */
export const resourcesHeader = {
	eyebrow: 'Resources',
	title: 'Learn to plan the Meridian way.',
	body: 'Field-tested guides, short courses, and research from teams that ship on a calm cadence.',
	capture: 'New guides, once a month.',
	captured: 'Thanks — the next guide lands in your inbox first.'
};

export type ResourceKind = 'guides' | 'courses' | 'reports';

export const resourceKinds: { id: ResourceKind; label: string; action: string }[] = [
	{ id: 'guides', label: 'Guides', action: 'Read the guide' },
	{ id: 'courses', label: 'Courses', action: 'Start the course' },
	{ id: 'reports', label: 'Reports', action: 'Download' }
];

export interface Resource {
	title: string;
	summary: string;
	topic: string;
	/** The facts a reader weighs before opening it: read time, lessons, or pages. */
	facts: string[];
	/** Courses: level; reports: the file. */
	badge: string;
	author: string;
	cover: { subject: PhotoSubject; index: number };
}

export const resources: Record<ResourceKind, Resource[]> = {
	guides: [
		{
			title: 'The six-week roadmap: a field guide',
			summary:
				'Replace the quarterly plan with a rolling horizon your team can actually keep current, step by step.',
			topic: 'Planning',
			facts: ['14 min read'],
			badge: 'Guide',
			author: 'Maya Chen',
			cover: { subject: 'desk', index: 0 }
		},
		{
			title: 'Writing decisions people will find again',
			summary:
				'Templates and examples for a decision log that answers “why did we do this?” a year later.',
			topic: 'Decisions',
			facts: ['9 min read'],
			badge: 'Guide',
			author: 'Lena Marsh',
			cover: { subject: 'workplace', index: 2 }
		},
		{
			title: 'Running a thirty-minute Friday review',
			summary:
				'The agenda, the dashboard, and the three questions that keep a weekly review short and useful.',
			topic: 'Rituals',
			facts: ['7 min read'],
			badge: 'Guide',
			author: 'Ravi Shah',
			cover: { subject: 'workplace', index: 4 }
		},
		{
			title: 'Sharing a roadmap with customers',
			summary:
				'What to publish, what to keep internal, and how to talk about dates without making promises.',
			topic: 'Customers',
			facts: ['11 min read'],
			badge: 'Guide',
			author: 'Ana Ruiz',
			cover: { subject: 'architecture', index: 1 }
		}
	],
	courses: [
		{
			title: 'Meridian fundamentals',
			summary: 'Set up a workspace, import your backlog, and run your first planning cycle.',
			topic: 'Getting started',
			facts: ['6 lessons', '48 min'],
			badge: 'Beginner',
			author: 'Ana Ruiz',
			cover: { subject: 'abstract', index: 0 }
		},
		{
			title: 'Planning for product leads',
			summary:
				'Capacity, trade-offs, and saying no gracefully, with exercises on a sample roadmap.',
			topic: 'Leadership',
			facts: ['9 lessons', '1 h 40 min'],
			badge: 'Intermediate',
			author: 'Lena Marsh',
			cover: { subject: 'abstract', index: 2 }
		},
		{
			title: 'Automations and the API',
			summary: 'Connect Meridian to your delivery tools and keep the plan updating itself.',
			topic: 'Developers',
			facts: ['7 lessons', '1 h 15 min'],
			badge: 'Advanced',
			author: 'Jonas Berg',
			cover: { subject: 'abstract', index: 3 }
		},
		{
			title: 'Facilitating a planning offsite',
			summary: 'Two days, one plan everybody signed. The facilitation kit we use with customers.',
			topic: 'Rituals',
			facts: ['5 lessons', '55 min'],
			badge: 'Intermediate',
			author: 'Maya Chen',
			cover: { subject: 'abstract', index: 4 }
		}
	],
	reports: [
		{
			title: 'The State of Planning 2026',
			summary:
				'How 2,400 teams plan, re-plan, and report progress — and what the fastest ones do differently.',
			topic: 'Research',
			facts: ['48 pages', 'Nov 2026'],
			badge: 'PDF',
			author: 'Meridian Research',
			cover: { subject: 'architecture', index: 0 }
		},
		{
			title: 'The cost of a status meeting',
			summary: 'A time study across 180 teams, with a calculator for your own calendar.',
			topic: 'Research',
			facts: ['22 pages', 'Aug 2026'],
			badge: 'PDF',
			author: 'Meridian Research',
			cover: { subject: 'desk', index: 1 }
		},
		{
			title: 'Roadmap security and governance',
			summary: 'Access models, audit trails, and retention for regulated planning teams.',
			topic: 'Security',
			facts: ['16 pages', 'Jun 2026'],
			badge: 'PDF',
			author: 'Meridian Security',
			cover: { subject: 'architecture', index: 2 }
		},
		{
			title: 'Planning templates workbook',
			summary: 'Twelve printable canvases for discovery, sizing, and quarterly reviews.',
			topic: 'Templates',
			facts: ['36 pages', 'Mar 2026'],
			badge: 'Workbook',
			author: 'Meridian Design',
			cover: { subject: 'desk', index: 2 }
		}
	]
};

/** The white paper the report section leads with, and the shelf it sits on. */
export const report = {
	eyebrow: 'Annual report · 2026',
	title: 'The State of Planning 2026',
	body: 'We surveyed 2,400 product and engineering teams on how they plan, re-plan, and report progress. Here is what separates the teams that ship on time from the ones that re-plan every month.',
	inside: [
		'Five planning patterns, and the one that predicts on‑time delivery',
		'Benchmarks for cadence, team size, and meeting load',
		'A twelve-week playbook to move your team up a pattern'
	],
	file: 'PDF · 48 pages · 6.2 MB',
	updated: 'Published Nov 18, 2026',
	action: 'Download the report',
	gated: 'Get the report',
	sent: 'On its way — check your inbox for the download link.',
	coverTitle: ['The State', 'of Planning'],
	coverYear: '2026',
	coverKicker: 'Meridian Research'
};

export const reportStats = [
	{ value: '2,400', label: 'teams surveyed across 31 countries' },
	{ value: '71%', label: 're-plan at least once a month' },
	{ value: '3.2×', label: 'more likely to ship on time with a rolling roadmap' },
	{ value: '5 h', label: 'a week spent in status meetings, on average' }
];

export const libraryHeader = {
	eyebrow: 'Research library',
	title: 'Reports and white papers.',
	body: 'Original research on how teams plan and deliver, free to download and share.'
};
