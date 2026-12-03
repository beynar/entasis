import type { Snippet } from 'svelte';
import { arrowCounterClockwiseIconBold } from 'entasis/icons/arrowCounterClockwise';
import { clockCountdownIconFill } from 'entasis/icons/clockCountdown';
import { cloudCheckIconFill } from 'entasis/icons/cloudCheck';
import { handshakeIconFill } from 'entasis/icons/handshake';
import { headsetIconFill } from 'entasis/icons/headset';
import { shieldCheckIconFill } from 'entasis/icons/shieldCheck';
import { starFourIconFill } from 'entasis/icons/starFour';
import { chartLineUpIconFill } from 'entasis/icons/chartLineUp';
import { usersThreeIconFill } from 'entasis/icons/usersThree';

/** The promises Meridian makes to a team deciding to try it. */
export interface Perk {
	title: string;
	body: string;
	icon: Snippet;
}

export const perks: Perk[] = [
	{
		title: '14-day free trial',
		body: 'Every feature on every plan, no card needed to start.',
		icon: clockCountdownIconFill
	},
	{
		title: 'Free migration',
		body: 'We move your roadmap from spreadsheets or your old tool for you.',
		icon: handshakeIconFill
	},
	{
		title: 'Cancel any time',
		body: 'Monthly plans, a full export, and no call to leave.',
		icon: arrowCounterClockwiseIconBold
	},
	{
		title: 'Humans on support',
		body: 'A real person replies within the hour, around the clock.',
		icon: headsetIconFill
	},
	{
		title: 'SOC 2 Type II',
		body: 'Audited every year, so your plans stay yours.',
		icon: shieldCheckIconFill
	},
	{
		title: '99.98% uptime',
		body: 'Twelve months running, monitored independently.',
		icon: cloudCheckIconFill
	}
];

/** Illustrative review platforms and the scores Meridian holds on them. */
export const ratings = [
	{ platform: 'Stackwise', score: 4.9, reviews: '1,240 reviews', icon: starFourIconFill },
	{ platform: 'ReviewGrid', score: 4.8, reviews: '860 reviews', icon: chartLineUpIconFill },
	{ platform: 'Crowdscore', score: 4.8, reviews: '2,100 reviews', icon: usersThreeIconFill },
	{ platform: 'AppLedger', score: 4.7, reviews: '540 reviews', icon: shieldCheckIconFill }
];

export const aggregate = { score: 4.9, reviews: '4,700 reviews', label: 'Rated 4.9 out of 5' };

/** Lines from the press, keyed by masthead in the logo roster. */
export const pressQuotes = [
	{ outlet: 'The Margin', quote: 'The calmest planning tool we have used.' },
	{ outlet: 'Product Weekly', quote: 'Roadmaps that finally match the work.' },
	{ outlet: 'Build Review', quote: 'Quietly the best decision log around.' },
	{ outlet: 'Northern Post', quote: 'Planning without the panic.' }
];

export const trustCopy = {
	title: 'Teams switch to Meridian and stay.',
	body: 'Rated highly by the people who plan in it every week, and audited by the people who check.',
	primary: 'Start free',
	secondary: 'Read the reviews'
};
