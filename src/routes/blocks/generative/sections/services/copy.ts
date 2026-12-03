import { photoOf, type PhotoSubject } from '../content.js';

/**
 * Copy for the services sections, in the Meridian voice: the help a planning team can buy beside
 * the product, and the industries it is shaped for. Fixed: levers choose how much shows and how it
 * is laid out, never what it says. Photos come from the shared `photoSets`.
 */
export interface Offer {
	/** Icon key, resolved to an Entasis icon in the component. */
	icon: string;
	title: string;
	body: string;
	checks: string[];
	tags: string[];
	price: string;
	duration: string;
	deliverables: string[];
	photo: string;
	alt: string;
}

const pic = (subject: PhotoSubject, index: number) => photoOf(subject, index);

export const services: Offer[] = [
	{
		icon: 'compass',
		title: 'Roadmap workshop',
		body: 'Two days with your leads to turn scattered plans into one roadmap your whole company can read.',
		checks: [
			'Facilitated by a planning lead',
			'Your first quarter mapped',
			'Owners for every milestone'
		],
		tags: ['Strategy', 'On site'],
		price: '$4,800',
		duration: '2 days',
		deliverables: ['Shared roadmap', 'Decision log seeded', 'Quarterly review ritual'],
		photo: pic('workplace', 2),
		alt: 'Two colleagues reviewing a laptop screen in front of a chalkboard wall'
	},
	{
		icon: 'plugs',
		title: 'Migration',
		body: 'We move your projects, issues and history in from the tools you use today, with nothing left behind.',
		checks: ['Jira, Linear and Asana', 'History and owners kept', 'A dry run before go-live'],
		tags: ['Data', 'Remote'],
		price: '$2,400',
		duration: '1–2 weeks',
		deliverables: ['Import plan', 'Verified dry run', 'Cut-over checklist'],
		photo: pic('desk', 0),
		alt: 'Laptop, coffee mug and notepad on a wooden desk'
	},
	{
		icon: 'rocket',
		title: 'Enterprise rollout',
		body: 'A paced rollout across teams and regions, with champions trained and adoption measured weekly.',
		checks: ['Rollout plan by team', 'Champion programme', 'Weekly adoption report'],
		tags: ['Change', 'Hybrid'],
		price: 'From $18k',
		duration: '6–10 weeks',
		deliverables: ['Rollout calendar', 'Trained champions', 'Adoption dashboard'],
		photo: pic('workplace', 4),
		alt: 'A large open-plan office with rows of desks'
	},
	{
		icon: 'chalkboard',
		title: 'Team training',
		body: 'Live sessions that teach the rituals behind calm planning, not just the buttons.',
		checks: ['Live or recorded', 'Role-based tracks', 'Certificates for leads'],
		tags: ['Enablement', 'Remote'],
		price: '$900',
		duration: 'Half day',
		deliverables: ['Three live sessions', 'Recorded library', 'Ritual templates'],
		photo: pic('workplace', 0),
		alt: 'Four teammates gathered round a laptop at a long table'
	},
	{
		icon: 'code',
		title: 'Custom integrations',
		body: 'Connect Meridian to the systems only your company has, built and maintained by our engineers.',
		checks: ['Scoped in a week', 'Built on the public API', 'Maintained for a year'],
		tags: ['Engineering', 'Remote'],
		price: 'From $6k',
		duration: '3–6 weeks',
		deliverables: ['Integration spec', 'Tested connector', 'Runbook'],
		photo: pic('desk', 2),
		alt: 'A dark desk with a keyboard, tablet and notebooks under warm light'
	},
	{
		icon: 'lifebuoy',
		title: 'Planning partner',
		body: 'A named planning lead who joins your reviews every month and keeps the roadmap honest.',
		checks: ['Monthly review', 'Quarterly health check', 'Same-day answers'],
		tags: ['Advisory', 'Ongoing'],
		price: '$1,200 / mo',
		duration: 'Monthly',
		deliverables: ['Review notes', 'Health report', 'Priority support'],
		photo: pic('architecture', 2),
		alt: 'Concrete building edge against a deep blue sky'
	}
];

export const industries: Offer[] = [
	{
		icon: 'app',
		title: 'Software',
		body: 'Roadmaps that sync with issues and pull requests, so the plan always matches the code.',
		checks: ['Two-way issue sync', 'Release trains', 'Engineering capacity'],
		tags: ['SaaS', 'Platforms'],
		price: '4,200 teams',
		duration: 'Weekly releases',
		deliverables: ['Release planning', 'Capacity view', 'Changelog drafts'],
		photo: pic('workplace', 1),
		alt: 'A team working at shared desks in an open studio'
	},
	{
		icon: 'paint',
		title: 'Agencies',
		body: 'One plan per client, shared with guests who see their work and nothing else.',
		checks: ['Guest access', 'Client-ready reports', 'Retainer tracking'],
		tags: ['Studios', 'Consultancies'],
		price: '1,100 studios',
		duration: 'Per client',
		deliverables: ['Client portals', 'Status digests', 'Scope history'],
		photo: pic('desk', 1),
		alt: 'White desk with a laptop, pink flowers and a brass lamp'
	},
	{
		icon: 'heartbeat',
		title: 'Healthcare',
		body: 'Programmes with audit trails and approvals built in, for teams that answer to regulators.',
		checks: ['HIPAA-ready workspace', 'Approval steps', 'Full audit trail'],
		tags: ['Providers', 'Life sciences'],
		price: '340 organisations',
		duration: 'Audited',
		deliverables: ['Approval flows', 'Evidence exports', 'Access reviews'],
		photo: pic('architecture', 1),
		alt: 'White concrete wall with a thin staircase rising along it'
	},
	{
		icon: 'bank',
		title: 'Financial services',
		body: 'Quarterly plans tied to budgets, with every change versioned and reversible.',
		checks: ['Budget links', 'Change approvals', 'SOC 2 Type II'],
		tags: ['Banking', 'Fintech'],
		price: '280 institutions',
		duration: 'Quarterly',
		deliverables: ['Budget roll-ups', 'Board packs', 'Risk register'],
		photo: pic('architecture', 2),
		alt: 'Concrete building edge against a deep blue sky'
	},
	{
		icon: 'factory',
		title: 'Manufacturing',
		body: 'Product and plant schedules in one view, from the first prototype to the production line.',
		checks: ['Stage gates', 'Supplier milestones', 'Plant calendars'],
		tags: ['Hardware', 'Industrial'],
		price: '190 manufacturers',
		duration: 'Stage gated',
		deliverables: ['Gate reviews', 'Supplier plans', 'Line schedules'],
		photo: pic('workplace', 3),
		alt: 'Bright loft office with long desks and a steel staircase'
	},
	{
		icon: 'buildings',
		title: 'Public sector',
		body: 'Transparent programmes with public roadmaps and the controls a government team needs.',
		checks: ['Public roadmaps', 'Data residency', 'Accessibility first'],
		tags: ['Government', 'Education'],
		price: '120 agencies',
		duration: 'Multi-year',
		deliverables: ['Public roadmap', 'Residency controls', 'Procurement pack'],
		photo: pic('landscape', 1),
		alt: 'Snow-capped mountains above a pine valley under a blue sky'
	}
];

export const offersOf = (subject: unknown) => (subject === 'industries' ? industries : services);

export const servicesHeader = {
	services: {
		eyebrow: 'Services',
		title: 'Help from the people who build Meridian.',
		body: 'Workshops, migrations and rollouts run by our planning leads, so your team is calm from the first week.',
		link: 'Talk to services'
	},
	industries: {
		eyebrow: 'Industries',
		title: 'Shaped for the way your industry plans.',
		body: 'The same calm planning tool, tuned to the rules, rhythms and reviews of the work you do.',
		link: 'See every industry'
	}
};

export const headerOf = (subject: unknown) =>
	subject === 'industries' ? servicesHeader.industries : servicesHeader.services;
