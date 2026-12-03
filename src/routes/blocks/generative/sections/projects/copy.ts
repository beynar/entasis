import { photoOf, type PhotoSubject } from '../content.js';

/**
 * Selected work for the projects sections, in the Meridian voice: launches and programmes that
 * customer teams planned and shipped in Meridian. Every cover comes from the shared `photoSets`.
 */
export interface Project {
	title: string;
	client: string;
	category: 'Launch' | 'Rollout' | 'Programme' | 'Redesign';
	year: number;
	tags: string[];
	summary: string;
	result: string;
	cover: string;
	alt: string;
}

const cover = (subject: PhotoSubject, index: number) => photoOf(subject, index);

export const projects: Project[] = [
	{
		title: 'One roadmap for 40 squads',
		client: 'Northwind',
		category: 'Rollout',
		year: 2026,
		tags: ['Roadmaps', 'Enterprise'],
		summary:
			'Forty squads moved from spreadsheets to a single living roadmap in six weeks, without a freeze.',
		result: '6 weeks to full rollout',
		cover: cover('workplace', 1),
		alt: 'A team working at shared desks in an open studio'
	},
	{
		title: 'Launching Lumen 2.0',
		client: 'Lumen',
		category: 'Launch',
		year: 2026,
		tags: ['Launch plan', 'Decision log'],
		summary:
			'A cross-team launch planned in the open, with every date and decision traceable to its owner.',
		result: 'Shipped 3 weeks early',
		cover: cover('abstract', 0),
		alt: 'Flowing waves of violet, blue and orange colour'
	},
	{
		title: 'The quiet quarter',
		client: 'Halcyon',
		category: 'Programme',
		year: 2025,
		tags: ['Rituals', 'Reporting'],
		summary:
			'Status meetings replaced by a weekly digest. The design team got back a day every week.',
		result: '38% fewer meetings',
		cover: cover('desk', 1),
		alt: 'White desk with a laptop, pink flowers and a brass lamp'
	},
	{
		title: 'A new home for Kestrel',
		client: 'Kestrel',
		category: 'Redesign',
		year: 2025,
		tags: ['Web', 'Guest access'],
		summary:
			'An agency and an in-house team shared one plan, with clients invited to the parts that were theirs.',
		result: '2 teams, 1 plan',
		cover: cover('architecture', 0),
		alt: 'Curved white facade with rows of square tiles'
	},
	{
		title: 'Fieldnote goes global',
		client: 'Fieldnote',
		category: 'Launch',
		year: 2025,
		tags: ['Localisation', 'Two-way sync'],
		summary:
			'Nine markets launched in a single season, each with its own plan rolled up into one view.',
		result: '9 markets in one season',
		cover: cover('landscape', 6),
		alt: 'Coastal road winding through dunes towards the sea'
	},
	{
		title: 'Shipping weekly, again',
		client: 'Parallel',
		category: 'Programme',
		year: 2024,
		tags: ['Delivery', 'Integrations'],
		summary:
			'A platform team went from quarterly drops back to weekly releases, with the roadmap kept honest.',
		result: '2.4× faster cycles',
		cover: cover('workplace', 3),
		alt: 'Bright loft office with long desks and a steel staircase'
	},
	{
		title: 'Atlas field operations',
		client: 'Atlas&Co',
		category: 'Rollout',
		year: 2024,
		tags: ['Operations', 'Mobile'],
		summary:
			'Field crews and planners in one schedule, updated from the road instead of on Monday.',
		result: '400 people in two weeks',
		cover: cover('landscape', 1),
		alt: 'Snow-capped mountains above a pine valley under a blue sky'
	},
	{
		title: 'Saltwater rebrand',
		client: 'Saltwater',
		category: 'Redesign',
		year: 2024,
		tags: ['Brand', 'Decision log'],
		summary: 'A rebrand with two hundred decisions, each one logged with the reason it was made.',
		result: '212 decisions logged',
		cover: cover('abstract', 2),
		alt: 'Soft gradient of pink, amber and blue light'
	}
];

export const projectCategories = ['All', 'Launch', 'Rollout', 'Programme', 'Redesign'] as const;

export const projectsHeader = {
	eyebrow: 'Selected work',
	title: 'Shipped with Meridian.',
	body: 'Launches, rollouts and long programmes that teams planned in one calm place, and the numbers they came back with.',
	link: 'All case studies'
};

export const indexHeader = {
	eyebrow: 'Index',
	title: 'Work, in order.',
	body: 'Every project our customers have let us write about, from the first rollout to last month’s launch.',
	link: 'View the archive'
};
