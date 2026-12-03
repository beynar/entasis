import type { PhotoSubject } from '../content.js';

/** Meridian's release notes, newest first: every release leads with the problem it solves. */
export const changelogHeader = {
	eyebrow: 'Changelog',
	title: 'What shipped in Meridian.',
	body: 'New features, improvements, and fixes, every other Thursday. Subscribe and the notes come to you.',
	more: 'Full changelog',
	capture: 'One email per release. No marketing.',
	captured: 'Subscribed — the next release notes come to you.'
};

export type ChangeKind = 'new' | 'improved' | 'fixed';

export const changeKinds: Record<
	ChangeKind,
	{ label: string; color: 'success' | 'info' | 'warning' }
> = {
	new: { label: 'New', color: 'success' },
	improved: { label: 'Improved', color: 'info' },
	fixed: { label: 'Fixed', color: 'warning' }
};

export interface Release {
	version: string;
	date: string;
	dateLabel: string;
	title: string;
	summary: string;
	changes: { kind: ChangeKind; text: string }[];
	author: string;
	role: string;
	/** What the release's picture shows: a product vignette, or a photo. */
	vignette: 'scenarios' | 'search' | 'calendar' | 'import';
	photo: { subject: PhotoSubject; index: number };
}

export const releases: Release[] = [
	{
		version: '3.4',
		date: '2026-11-19',
		dateLabel: 'Nov 19, 2026',
		title: 'Scenario planning',
		summary:
			'Roadmaps rarely have one future. Branch a plan into up to three scenarios, compare their dates side by side, and promote the one you choose.',
		changes: [
			{ kind: 'new', text: 'Branch any roadmap into up to three scenarios.' },
			{ kind: 'new', text: 'Side-by-side comparison of delivery dates and capacity.' },
			{ kind: 'improved', text: 'Timeline drags snap to sprint boundaries.' },
			{ kind: 'fixed', text: 'Milestones no longer jump when a dependency is removed.' }
		],
		author: 'Lena Marsh',
		role: 'Product',
		vignette: 'scenarios',
		photo: { subject: 'abstract', index: 0 }
	},
	{
		version: '3.3',
		date: '2026-11-05',
		dateLabel: 'Nov 5, 2026',
		title: 'Decision log search',
		summary:
			'Every decision your team has recorded is now one keystroke away, with filters for owner, project, and the date it was made.',
		changes: [
			{ kind: 'new', text: 'Search the decision log from the command bar.' },
			{ kind: 'improved', text: 'Results rank by how often a decision is referenced.' },
			{ kind: 'fixed', text: 'Long decision titles wrap instead of truncating.' }
		],
		author: 'Idris Okafor',
		role: 'Engineering',
		vignette: 'search',
		photo: { subject: 'abstract', index: 3 }
	},
	{
		version: '3.2',
		date: '2026-10-22',
		dateLabel: 'Oct 22, 2026',
		title: 'Calendar sync for milestones',
		summary:
			'Milestones appear in Google Calendar and Outlook, and move there when they move in Meridian — no more stale invites.',
		changes: [
			{ kind: 'new', text: 'Two-way sync with Google Calendar and Outlook.' },
			{ kind: 'improved', text: 'Milestone reminders respect each person’s time zone.' },
			{ kind: 'fixed', text: 'Recurring reviews keep their attendees after a reschedule.' }
		],
		author: 'Jonas Berg',
		role: 'Engineering',
		vignette: 'calendar',
		photo: { subject: 'architecture', index: 0 }
	},
	{
		version: '3.1',
		date: '2026-10-08',
		dateLabel: 'Oct 8, 2026',
		title: 'Faster imports from Jira and Linear',
		summary:
			'Bring a whole backlog across in minutes. Imports now run in the background and keep links between issues intact.',
		changes: [
			{ kind: 'improved', text: 'Imports run four times faster, in the background.' },
			{ kind: 'new', text: 'Issue links and epics are preserved on import.' },
			{ kind: 'fixed', text: 'Custom fields with emoji names import correctly.' }
		],
		author: 'Theo Park',
		role: 'Co-founder, CTO',
		vignette: 'import',
		photo: { subject: 'abstract', index: 1 }
	}
];
