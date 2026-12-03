import { footerColumns } from '../content.js';

/** Copy for the footer sections, in the same Meridian voice as `content.ts`. */
const product = footerColumns[0];
const company = footerColumns[1];
const resources = footerColumns[2];
const legal = footerColumns[3];
const solutions = {
	title: 'Solutions',
	links: ['Product teams', 'Agencies', 'Engineering', 'Enterprise']
};

/** The link groups a footer shows for each column count; Legal only joins as the fifth column. */
export const columnSets: Record<number, Array<{ title: string; links: string[] }>> = {
	2: [product, company],
	3: [product, resources, company],
	4: [product, solutions, resources, company],
	5: [product, solutions, resources, company, legal]
};

export const legalLinks = ['Privacy', 'Terms', 'Security', 'Cookies'];

export const languages = [
	{ value: 'en', label: 'English' },
	{ value: 'fr', label: 'Français' },
	{ value: 'de', label: 'Deutsch' },
	{ value: 'ja', label: '日本語' }
];

export const contact = { email: 'hello@meridian.app', label: 'Questions? Write to us' };

export const bandCopy = {
	cta: 'Plan the next quarter with Meridian.',
	newsletter: 'Product notes, once a month.',
	field: 'Product notes, once a month'
};

export const appBadges = [
	{ store: 'App Store', kicker: 'Download on the' },
	{ store: 'Google Play', kicker: 'Get it on' }
];

export const studio = {
	city: 'Lisbon',
	timeZone: 'Europe/Lisbon',
	address: 'Rua das Flores 28, 1200-195 Lisbon',
	status: 'All systems normal'
};
