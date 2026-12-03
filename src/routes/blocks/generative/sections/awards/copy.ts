import type { Snippet } from 'svelte';
import { certificateIconFill } from 'entasis/icons/certificate';
import { crownSimpleIconFill } from 'entasis/icons/crownSimple';
import { medalIconFill } from 'entasis/icons/medal';
import { shieldStarIconFill } from 'entasis/icons/shieldStar';
import { starFourIconFill } from 'entasis/icons/starFour';
import { trophyIconFill } from 'entasis/icons/trophy';
import type { PhotoSubject } from '../content.js';

/**
 * The honours Meridian has collected, for the awards sections. Issuers are illustrative juries and
 * publications; each award names the release or team it recognised and a picture from the shared
 * photo sets for previews.
 */
export interface Issuer {
	name: string;
	icon: Snippet;
	/** Weight, family and case that make the issuer's name read as its own mark. */
	type: string;
}

export const issuers = {
	guild: {
		name: 'The Software Guild',
		icon: crownSimpleIconFill,
		type: 'font-semibold tracking-tight'
	},
	interface: {
		name: 'Interface Prize',
		icon: starFourIconFill,
		type: 'font-bold uppercase tracking-wider'
	},
	northern: { name: 'Northern Design Awards', icon: medalIconFill, type: 'font-serif font-medium' },
	craft: { name: 'Craft Awards', icon: trophyIconFill, type: 'font-black tracking-tight' },
	review: { name: 'Workflow Review', icon: shieldStarIconFill, type: 'font-medium italic' },
	circle: { name: 'Product Circle', icon: certificateIconFill, type: 'font-semibold lowercase' }
} satisfies Record<string, Issuer>;

export interface Award {
	id: string;
	title: string;
	/** The two or three words a laurel can hold. */
	short: string;
	issuer: Issuer;
	project: string;
	year: number;
	/** One line on why it was given, for featured tiles. */
	note: string;
	photo: [PhotoSubject, number];
}

export const awards: Award[] = [
	{
		id: 'guild-26',
		title: 'Product of the year',
		short: 'Product of the year',
		issuer: issuers.guild,
		project: 'Meridian 3.0',
		year: 2026,
		note: 'For a planning tool that teams open without being asked.',
		photo: ['workplace', 0]
	},
	{
		id: 'interface-26',
		title: 'Best interaction design',
		short: 'Best interaction',
		issuer: issuers.interface,
		project: 'Decision log',
		year: 2026,
		note: 'For turning every decision into a page people actually reread.',
		photo: ['desk', 0]
	},
	{
		id: 'northern-26',
		title: 'Calm technology award',
		short: 'Calm technology',
		issuer: issuers.northern,
		project: 'Focus mode',
		year: 2026,
		note: 'For software that lowers the volume of a working week.',
		photo: ['landscape', 0]
	},
	{
		id: 'craft-25',
		title: 'Gold, productivity tools',
		short: 'Gold · Productivity',
		issuer: issuers.craft,
		project: 'Living roadmaps',
		year: 2025,
		note: 'For roadmaps that update themselves from the work.',
		photo: ['architecture', 0]
	},
	{
		id: 'review-25',
		title: "Editors' choice",
		short: "Editors' choice",
		issuer: issuers.review,
		project: 'Meridian 2.4',
		year: 2025,
		note: 'Chosen by the editors after a quarter of daily use.',
		photo: ['desk', 1]
	},
	{
		id: 'circle-25',
		title: 'Best place to work, under 100',
		short: 'Best place to work',
		issuer: issuers.circle,
		project: 'The Meridian team',
		year: 2025,
		note: 'Voted by the people who build Meridian every day.',
		photo: ['workplace', 1]
	},
	{
		id: 'interface-24',
		title: 'Honourable mention, accessibility',
		short: 'Accessibility',
		issuer: issuers.interface,
		project: 'Guest access',
		year: 2024,
		note: 'For guest views that work with every screen reader we tried.',
		photo: ['abstract', 0]
	},
	{
		id: 'guild-24',
		title: 'Rising startup',
		short: 'Rising startup',
		issuer: issuers.guild,
		project: 'Meridian 2.0',
		year: 2024,
		note: 'For the release that moved planning off the whiteboard.',
		photo: ['architecture', 1]
	}
];

export const awardsCopy = {
	eyebrow: 'Recognition',
	title: 'Recognised for building calm software.',
	body: 'Juries, editors and our own team have noticed what customers feel every week: planning without the noise.',
	featured: 'Featured award'
};
