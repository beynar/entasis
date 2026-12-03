/** Copy for the launch sections, in the same Meridian voice as `content.ts`. */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const waitlistCopy = {
	eyebrow: 'Private beta · Meridian Spaces',
	title: 'Plan in the open, with the whole company.',
	body: 'Spaces turns a roadmap into a shared room: decisions, owners and dates in one place everyone can read. We let a new cohort in every Thursday.',
	cta: 'Join the waitlist',
	note: 'No spam. One email when your invite is ready.',
	success: 'You’re on the list. We’ll write when your cohort opens.',
	countdownLabel: 'Next cohort opens in',
	position: 'You’d be #2,419',
	count: '2,418',
	countLabel: 'teams already waiting',
	cohort: { label: 'Cohort 7 is filling', value: 82 },
	perks: [
		'Early pricing, locked for life',
		'A planning session with our team',
		'Shape the roadmap'
	],
	features: [
		{ title: 'Shared rooms per initiative', tag: 'New' },
		{ title: 'Decision threads with owners', tag: 'New' },
		{ title: 'Read-only links for the company', tag: 'Beta' }
	],
	/** Fixed remaining time: server and first client render read the same clock. */
	remaining: 2 * DAY + 9 * HOUR + 41 * 60_000 + 18_000
};

export const waitlistReaders = ['Maya Chen', 'Theo Park', 'Nora Ellis', 'Ravi Shah', 'Ana Ruiz'];

export type CountdownSubject = 'launch' | 'webinar' | 'sale' | 'conference';

export interface SubjectCopy {
	eyebrow: string;
	title: string;
	body: string;
	/** What the clock counts down to, for the timer's accessible name. */
	event: string;
	/** When it happens, as plain text (the page never reads the real date). */
	when: string;
	/** Fixed remaining time, so the server and the first client render read the same clock. */
	remaining: number;
	/** The full window, so rings and bars know how much has elapsed. */
	span: number;
	primary: string;
	secondary: string;
	email: string;
	success: string;
	stock: { label: string; taken: number; total: number; unit: string };
}

export const subjects: Record<CountdownSubject, SubjectCopy> = {
	launch: {
		eyebrow: 'Launch week',
		title: 'Meridian 4.0 opens to everyone.',
		body: 'Spaces, decision threads and the new planning board leave beta on the same morning. Be there when the doors open.',
		event: 'Meridian 4.0 launch',
		when: 'Thursday · 10:00 CET',
		remaining: 6 * DAY + 14 * HOUR + 22 * 60_000 + 47_000,
		span: 21 * DAY,
		primary: 'Get early access',
		secondary: 'Read the preview',
		email: 'Notify me',
		success: 'Done. We’ll email you the minute 4.0 is live.',
		stock: { label: 'Early-access invites', taken: 1_640, total: 2_000, unit: 'invites' }
	},
	webinar: {
		eyebrow: 'Live session',
		title: 'Plan a quarter in one afternoon.',
		body: 'A 45-minute working session with the people who run planning at Halcyon and Fieldnote. Bring your messiest roadmap.',
		event: 'Live session: plan a quarter in one afternoon',
		when: 'Wednesday · 17:00 CET · 45 min',
		remaining: 1 * DAY + 5 * HOUR + 8 * 60_000 + 12_000,
		span: 14 * DAY,
		primary: 'Save my seat',
		secondary: 'See the agenda',
		email: 'Save my seat',
		success: 'Your seat is saved. The link arrives an hour before we start.',
		stock: { label: 'Seats', taken: 412, total: 500, unit: 'seats' }
	},
	sale: {
		eyebrow: 'Founders’ offer',
		title: 'Annual plans, 40% off. This week only.',
		body: 'Lock in founders’ pricing for as long as you stay. Every plan, every seat, no feature held back.',
		event: 'End of the founders’ offer',
		when: 'Ends Sunday · midnight CET',
		remaining: 3 * DAY + 7 * HOUR + 51 * 60_000 + 4_000,
		span: 7 * DAY,
		primary: 'Claim 40% off',
		secondary: 'Compare plans',
		email: 'Send me the code',
		success: 'Your code is on its way. It holds until Sunday midnight.',
		stock: { label: 'Founders’ seats', taken: 168, total: 250, unit: 'seats' }
	},
	conference: {
		eyebrow: 'Field Day 2027 · Lisbon',
		title: 'One day for the people who plan.',
		body: 'Talks, workshops and long lunches with product leads from 40 countries. In Lisbon, and streamed for everyone else.',
		event: 'Field Day 2027',
		when: 'March 18 · LX Factory, Lisbon',
		remaining: 27 * DAY + 3 * HOUR + 16 * 60_000 + 30_000,
		span: 90 * DAY,
		primary: 'Get your ticket',
		secondary: 'See the programme',
		email: 'Send me updates',
		success: 'You’re on the list. Speakers land in your inbox first.',
		stock: { label: 'Early-bird tickets', taken: 318, total: 400, unit: 'tickets' }
	}
};

export const launchHighlights = ['Spaces', 'Decision threads', 'Planning board', 'Read-only links'];

export const webinarHosts = [
	{ name: 'Lena Marsh', role: 'Design Director, Halcyon' },
	{ name: 'Idris Okafor', role: 'Founder, Fieldnote Studio' }
];

export const salePrice = { was: '$14', now: '$8.40', per: 'per seat / month, billed yearly' };

export const conferenceSessions = [
	{ time: '09:30', title: 'The calm roadmap', speaker: 'Maya Chen' },
	{ time: '11:00', title: 'Decisions that stay made', speaker: 'Theo Park' },
	{ time: '14:00', title: 'Workshop: one-page plans', speaker: 'Nora Ellis' }
];
