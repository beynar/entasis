import { photoOf } from '../content.js';

/**
 * Copy for the process and showcase sections, in the same Meridian voice as `content.ts`. Fixed:
 * levers choose how much of it shows, never what it says.
 */
export const steps = [
	{
		when: 'Day 1',
		title: 'Connect your tools',
		body: 'Bring issues, docs, and calendars in. Meridian maps them onto one plan in minutes.'
	},
	{
		when: 'Week 1',
		title: 'Shape the roadmap',
		body: 'Drag milestones into place; owners, dates, and dependencies follow on their own.'
	},
	{
		when: 'Every week',
		title: 'Decide in the open',
		body: 'Log the why beside the work, so nobody relitigates last quarter.'
	},
	{
		when: 'Every release',
		title: 'Ship and report',
		body: 'Progress rolls up from real work. The status update writes itself.'
	},
	{
		when: 'Every quarter',
		title: 'Review and refine',
		body: 'Compare what shipped with what was planned, then set the next quarter in one sitting.'
	}
];

export const stepsHeader = {
	eyebrow: 'How it works',
	title: 'From scattered tools to one calm plan.',
	body: 'Most teams are planning in Meridian within a day. Here is the path from the first import to the first report.'
};

export const stickyHeader = {
	eyebrow: 'The Meridian method',
	title: 'Step by step to a plan that stays true.',
	body: 'Each step builds on the one before. Most teams finish the first two in a week.'
};

/** One photograph per step, for the sticky, tab and hover layouts. */
export const stepPhotos = [
	{ src: photoOf('desk', 0), alt: 'A laptop, a mug and a notebook on a wooden desk' },
	{ src: photoOf('workplace', 2), alt: 'Two colleagues sketching a plan in front of a chalkboard' },
	{ src: photoOf('workplace', 0), alt: 'Four colleagues gathered around a laptop' },
	{ src: photoOf('workplace', 3), alt: 'Long shared desks in a bright loft office' }
];

/** Three proof points per step, shown in the open tab. */
export const stepPoints = [
	[
		'Imports from trackers and sheets',
		'Calendars sync both ways',
		'Nothing moves without a preview'
	],
	['Dependencies follow the drag', 'Owners see their dates', 'Milestones roll up progress'],
	['Decisions link to tasks', 'Comments stay with the work', 'History is searchable'],
	['Status pages update live', 'Digests go out each morning', 'Reports export in a click']
];
