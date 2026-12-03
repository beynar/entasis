import type { PhotoSubject } from '../content.js';

/**
 * The Meridian journal: twelve posts across three desks, four each, so a category filter always
 * fills the row it replaces. Dates run back across two years so an archive has something to group.
 */
export const blogHeader = {
	eyebrow: 'The Meridian journal',
	title: 'Notes on planning, from the Meridian team.',
	body: 'Essays, field reports, and engineering write-ups on how teams decide what to build — and how they keep the plan honest once it ships.',
	more: 'Read the journal'
};

export const blogListHeader = {
	eyebrow: 'Latest writing',
	title: 'From the journal.',
	body: 'Long reads on roadmaps, decisions, and delivery, published every other Tuesday.',
	more: 'All posts'
};

export const blogCategories = [
	{ id: 'planning', label: 'Planning' },
	{ id: 'product', label: 'Product' },
	{ id: 'engineering', label: 'Engineering' }
] as const;

export type BlogCategory = (typeof blogCategories)[number]['id'];

export interface Post {
	slug: string;
	title: string;
	excerpt: string;
	category: BlogCategory;
	author: string;
	role: string;
	/** ISO date for `<time datetime>`. */
	date: string;
	/** The date as a reader sees it. */
	dateLabel: string;
	year: number;
	minutes: number;
	cover: { subject: PhotoSubject; index: number };
	tags: string[];
}

export const posts: Post[] = [
	{
		slug: 'stop-writing-quarterly-plans',
		title: 'Why we stopped writing quarterly plans',
		excerpt:
			'A plan written once a quarter is out of date by week three. Here is the rolling, six-week horizon we replaced it with, and what it did to our status meetings.',
		category: 'planning',
		author: 'Maya Chen',
		role: 'Co-founder, CEO',
		date: '2026-11-18',
		dateLabel: 'Nov 18, 2026',
		year: 2026,
		minutes: 7,
		cover: { subject: 'desk', index: 0 },
		tags: ['Roadmaps', 'Rituals']
	},
	{
		slug: 'decision-log-one-year-in',
		title: 'The decision log, one year in',
		excerpt:
			'Twelve months and 4,000 recorded decisions later: which ones teams revisit, which ones they never read again, and why the second group matters more.',
		category: 'product',
		author: 'Lena Marsh',
		role: 'Product',
		date: '2026-11-04',
		dateLabel: 'Nov 4, 2026',
		year: 2026,
		minutes: 6,
		cover: { subject: 'workplace', index: 1 },
		tags: ['Decisions', 'Research']
	},
	{
		slug: 'rebuilding-sync-without-a-freeze',
		title: 'How we rebuilt sync without a code freeze',
		excerpt:
			'We moved every workspace to a new sync engine while customers kept planning. The dual-write period, the shadow reads, and the one rollback we needed.',
		category: 'engineering',
		author: 'Theo Park',
		role: 'Co-founder, CTO',
		date: '2026-10-21',
		dateLabel: 'Oct 21, 2026',
		year: 2026,
		minutes: 11,
		cover: { subject: 'architecture', index: 0 },
		tags: ['Sync', 'Migrations']
	},
	{
		slug: 'roadmaps-that-survive-customers',
		title: 'Roadmaps that survive contact with customers',
		excerpt:
			'What forty account teams taught us about sharing a roadmap outside the building without promising dates you will regret.',
		category: 'planning',
		author: 'Ana Ruiz',
		role: 'Customer Success',
		date: '2026-10-07',
		dateLabel: 'Oct 7, 2026',
		year: 2026,
		minutes: 8,
		cover: { subject: 'workplace', index: 0 },
		tags: ['Roadmaps', 'Customers']
	},
	{
		slug: 'calm-defaults',
		title: 'Calm defaults: designing for the second week',
		excerpt:
			'The first day of a tool is a demo. The second week is the product. How we design every default for the moment the novelty wears off.',
		category: 'product',
		author: 'Nora Ellis',
		role: 'Head of Design',
		date: '2026-09-23',
		dateLabel: 'Sep 23, 2026',
		year: 2026,
		minutes: 5,
		cover: { subject: 'abstract', index: 0 },
		tags: ['Design', 'Onboarding']
	},
	{
		slug: 'instant-search-ten-million-items',
		title: 'Making search feel instant at ten million items',
		excerpt:
			'A local index, a tiny ranking model, and a budget of 40 milliseconds. The trade-offs behind Meridian’s new command bar.',
		category: 'engineering',
		author: 'Idris Okafor',
		role: 'Engineering',
		date: '2026-09-02',
		dateLabel: 'Sep 2, 2026',
		year: 2026,
		minutes: 9,
		cover: { subject: 'abstract', index: 3 },
		tags: ['Search', 'Performance']
	},
	{
		slug: 'field-guide-friday-review',
		title: 'A field guide to the Friday review',
		excerpt:
			'Thirty minutes, one shared screen, no slides. The weekly review format we use internally, with the agenda template you can copy.',
		category: 'planning',
		author: 'Ravi Shah',
		role: 'Operations',
		date: '2026-08-12',
		dateLabel: 'Aug 12, 2026',
		year: 2026,
		minutes: 4,
		cover: { subject: 'workplace', index: 3 },
		tags: ['Rituals', 'Templates']
	},
	{
		slug: 'public-api-v2',
		title: 'Designing the v2 API around the plan, not the database',
		excerpt:
			'Our first API mirrored our tables. The second one mirrors how people talk about their work, and integrations got four times shorter.',
		category: 'engineering',
		author: 'Jonas Berg',
		role: 'Engineering',
		date: '2026-06-30',
		dateLabel: 'Jun 30, 2026',
		year: 2026,
		minutes: 10,
		cover: { subject: 'architecture', index: 1 },
		tags: ['API', 'Integrations']
	},
	{
		slug: 'four-hundred-planning-interviews',
		title: 'What we learned from 400 planning interviews',
		excerpt:
			'Every team believes its planning is unusually messy. After 400 interviews, the mess turned out to follow five very predictable patterns.',
		category: 'product',
		author: 'Lena Marsh',
		role: 'Product',
		date: '2025-12-09',
		dateLabel: 'Dec 9, 2025',
		year: 2025,
		minutes: 12,
		cover: { subject: 'desk', index: 1 },
		tags: ['Research', 'Teams']
	},
	{
		slug: 'remote-planning-eleven-time-zones',
		title: 'Planning across eleven time zones',
		excerpt:
			'Our team spans Oslo to Auckland. The asynchronous planning cycle that lets everyone shape the roadmap without a single 6 a.m. call.',
		category: 'planning',
		author: 'Maya Chen',
		role: 'Co-founder, CEO',
		date: '2025-10-14',
		dateLabel: 'Oct 14, 2025',
		year: 2025,
		minutes: 7,
		cover: { subject: 'architecture', index: 2 },
		tags: ['Remote', 'Rituals']
	},
	{
		slug: 'changelog-people-read',
		title: 'Writing a changelog people actually read',
		excerpt:
			'Release notes are a product surface. The three rules we follow, and why every entry now starts with the problem it solves.',
		category: 'product',
		author: 'Nora Ellis',
		role: 'Head of Design',
		date: '2025-08-26',
		dateLabel: 'Aug 26, 2025',
		year: 2025,
		minutes: 5,
		cover: { subject: 'desk', index: 2 },
		tags: ['Writing', 'Releases']
	},
	{
		slug: 'offline-first-timeline',
		title: 'An offline-first timeline in 900 lines',
		excerpt:
			'How the timeline keeps working on a train with no signal, and the conflict rules that decide whose drag wins when it reconnects.',
		category: 'engineering',
		author: 'Theo Park',
		role: 'Co-founder, CTO',
		date: '2025-06-17',
		dateLabel: 'Jun 17, 2025',
		year: 2025,
		minutes: 8,
		cover: { subject: 'abstract', index: 1 },
		tags: ['Offline', 'Timeline']
	}
];

export const categoryLabel = (id: BlogCategory) =>
	blogCategories.find((category) => category.id === id)?.label ?? id;

/** The posts of one desk (or all of them), newest first, capped at `count`. */
export const postsIn = (category: BlogCategory | 'all', count: number) =>
	(category === 'all' ? posts : posts.filter((post) => post.category === category)).slice(0, count);

export const blogNewsletter = {
	title: 'The Monday brief',
	body: 'One email a week with the newest post and a planning pattern worth stealing.',
	done: 'You are on the list. The next brief lands Monday.'
};

export const popularTags = ['Roadmaps', 'Rituals', 'Decisions', 'Research', 'Sync', 'Templates'];
