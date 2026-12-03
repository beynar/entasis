/**
 * Where the Meridian community gathers: six channels, each with the number that matters there and
 * what is happening right now, plus the spotlights a community section can lead with.
 */
export const communityHeader = {
	eyebrow: 'Community',
	title: 'Plan in good company.',
	body: 'Eighteen thousand planners, product leads, and engineers trade templates, answer questions, and shape what Meridian builds next.'
};

export type ChannelId = 'discord' | 'github' | 'forum' | 'youtube' | 'x' | 'linkedin';

export interface Channel {
	id: ChannelId;
	name: string;
	handle: string;
	description: string;
	count: string;
	countLabel: string;
	status: string;
	/** Whether the status is live right now, which earns it a pulsing dot. */
	live: boolean;
	action: string;
}

export const channels: Channel[] = [
	{
		id: 'discord',
		name: 'Discord',
		handle: 'Meridian Community',
		description: 'Ask questions, share templates, and drop into office hours with the team.',
		count: '12.4k',
		countLabel: 'members',
		status: '312 online now',
		live: true,
		action: 'Join the server'
	},
	{
		id: 'github',
		name: 'GitHub',
		handle: 'meridian-hq',
		description:
			'The SDK, the API clients, and our open planning templates. Issues and PRs welcome.',
		count: '4.8k',
		countLabel: 'stars',
		status: '27 PRs merged this week',
		live: false,
		action: 'Star the repo'
	},
	{
		id: 'forum',
		name: 'Forum',
		handle: 'community.meridian.app',
		description: 'Long-form threads on planning rituals, with answers from staff and power users.',
		count: '8.9k',
		countLabel: 'members',
		status: '18 new threads today',
		live: false,
		action: 'Browse the forum'
	},
	{
		id: 'youtube',
		name: 'YouTube',
		handle: '@meridianhq',
		description: 'Walkthroughs, customer sessions, and the monthly Planning Office Hours.',
		count: '9.2k',
		countLabel: 'subscribers',
		status: 'Live Thursday, 5 pm CET',
		live: false,
		action: 'Subscribe'
	},
	{
		id: 'x',
		name: 'X',
		handle: '@meridian',
		description: 'Release notes the day they ship, and the occasional planning hot take.',
		count: '26k',
		countLabel: 'followers',
		status: 'Posts every weekday',
		live: false,
		action: 'Follow'
	},
	{
		id: 'linkedin',
		name: 'LinkedIn',
		handle: 'Meridian',
		description: 'Hiring news, customer stories, and essays from the journal.',
		count: '14k',
		countLabel: 'followers',
		status: 'New essay every Tuesday',
		live: false,
		action: 'Follow'
	}
];

export const communityStats = [
	{ value: '18,400', label: 'members' },
	{ value: '1,250', label: 'contributors' },
	{ value: '92', label: 'countries' }
];

export const repo = {
	name: 'meridian-hq/meridian-sdk',
	description: 'Typed clients for the Meridian API, webhooks, and the plan sync protocol.',
	language: 'TypeScript',
	stars: '4,812',
	forks: '312',
	release: 'v2.6.0',
	updated: 'Updated 2 hours ago',
	commits: [4, 6, 5, 9, 7, 12, 8, 11, 14, 10, 16, 13, 18, 15],
	contributors: ['Jonas Berg', 'Theo Park', 'Idris Okafor', 'Priya Nair', 'Sam Okoro']
};

export const event = {
	kind: 'Live session',
	title: 'Planning Office Hours: scenario planning',
	body: 'Lena walks through scenario planning on a real roadmap, then takes your questions.',
	month: 'Dec',
	day: '4',
	time: 'Thursday · 5:00 pm CET · 45 min',
	hosts: ['Lena Marsh', 'Ana Ruiz'],
	going: '214 going',
	attendees: ['Maya Chen', 'Theo Park', 'Nora Ellis', 'Idris Okafor'],
	action: 'Save my seat',
	saved: 'Seat saved — the link is in your calendar.'
};

export const threads = [
	{
		title: 'How do you run planning across two time zones?',
		author: 'Priya Nair',
		tag: 'Rituals',
		replies: 34,
		solved: true
	},
	{
		title: 'Template: quarterly review with scenario comparison',
		author: 'Sam Okoro',
		tag: 'Templates',
		replies: 21,
		solved: false
	},
	{
		title: 'Syncing milestones to Outlook — best practices?',
		author: 'Elena Duarte',
		tag: 'Integrations',
		replies: 12,
		solved: true
	}
];

export const forum = {
	title: 'Latest from the forum',
	meta: '18 new threads today'
};
