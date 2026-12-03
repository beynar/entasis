import type { Snippet } from 'svelte';
import { deviceMobileIcon } from 'entasis/icons/deviceMobile';
import { giftIcon } from 'entasis/icons/gift';
import { sparkleIcon } from 'entasis/icons/sparkle';
import { tagIcon } from 'entasis/icons/tag';
import { videoCameraIcon } from 'entasis/icons/videoCamera';
import { wrenchIcon } from 'entasis/icons/wrench';
import { photoOf } from '../content.js';

export type BarContent = 'release' | 'promo' | 'webinar' | 'maintenance' | 'app';

export interface BarCopy {
	icon: Snippet;
	/** The full line on a wide bar. */
	text: string;
	/** The line on a phone. */
	short: string;
	link: string;
	button: string;
	/** What the countdown counts down to, when the bar shows one. */
	countdown?: string;
	/** The email action's button. */
	email?: string;
}

/** What an announcement bar says, per subject, in the Meridian voice. */
export const barCopy: Record<BarContent, BarCopy> = {
	release: {
		icon: sparkleIcon,
		text: 'Meridian 3.0 is here: plans that span every team, with a decision log built in.',
		short: 'Meridian 3.0 is here.',
		link: "See what's new",
		button: 'Read the notes',
		email: 'Send me the notes'
	},
	promo: {
		icon: tagIcon,
		text: 'Plan the year ahead: 30% off annual Team plans this week.',
		short: '30% off annual plans.',
		link: 'Claim the offer',
		button: 'Claim offer',
		countdown: 'Ends in'
	},
	webinar: {
		icon: videoCameraIcon,
		text: 'Live: how Kestrel plans a quarter in one afternoon. Thursday, 17:00 CET.',
		short: 'Live session Thursday.',
		link: 'Save a seat',
		button: 'Register',
		countdown: 'Starts in',
		email: 'Remind me'
	},
	maintenance: {
		icon: wrenchIcon,
		text: 'Scheduled maintenance Sunday 02:00–03:00 UTC. Sync pauses; nothing is lost.',
		short: 'Maintenance Sunday.',
		link: 'Status page',
		button: 'Status page',
		countdown: 'Starts in'
	},
	app: {
		icon: deviceMobileIcon,
		text: 'Meridian for iPhone and Android is out: today’s plan, in your pocket.',
		short: 'Meridian is on your phone.',
		link: 'Get the app',
		button: 'Download'
	}
};

/** The promo code a bar can offer to copy. */
export const promoCode = 'PLAN30';

/** The people a bar's badge shows: speakers, or the team behind the release. */
export const bannerPeople = ['Maya Chen', 'Theo Park', 'Nora Ellis'].map((name, index) => ({
	name,
	src: photoOf('portrait', index)
}));

export type FloatingContent = 'release' | 'promo' | 'webinar' | 'app';

/** A floating banner's title, line and actions. */
export const floatingCopy: Record<
	FloatingContent,
	{
		icon: Snippet;
		title: string;
		/** The pill's title on a phone, where it shares one line with the button. */
		short: string;
		body: string;
		button: string;
		link: string;
	}
> = {
	release: {
		icon: sparkleIcon,
		title: 'Meridian 3.0 is here',
		short: 'Meridian 3.0 is here',
		body: 'Plans that span every team, with a decision log built in.',
		button: "See what's new",
		link: 'Release notes'
	},
	promo: {
		icon: giftIcon,
		title: 'Invite two, get a month free',
		short: 'A month free',
		body: 'Your workspace is two invites away from a free month of Team.',
		button: 'Invite teammates',
		link: 'How it works'
	},
	webinar: {
		icon: videoCameraIcon,
		title: 'Live Thursday: plan in an afternoon',
		short: 'Live on Thursday',
		body: 'Kestrel’s delivery lead walks through their quarterly ritual.',
		button: 'Save a seat',
		link: 'Add to calendar'
	},
	app: {
		icon: deviceMobileIcon,
		title: 'Meridian is on your phone',
		short: 'Now on your phone',
		body: 'Check today’s plan and approve decisions on the go.',
		button: 'Get the app',
		link: 'Learn more'
	}
};
