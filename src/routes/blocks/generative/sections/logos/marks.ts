import type { Snippet } from 'svelte';
import { birdIconFill } from 'entasis/icons/bird';
import { dropIconFill } from 'entasis/icons/drop';
import { equalsIconBold } from 'entasis/icons/equals';
import { featherIconFill } from 'entasis/icons/feather';
import { globeHemisphereWestIconFill } from 'entasis/icons/globeHemisphereWest';
import { hexagonIconFill } from 'entasis/icons/hexagon';
import { lightningIconFill } from 'entasis/icons/lightning';
import { mapPinIconFill } from 'entasis/icons/mapPin';
import { planetIconFill } from 'entasis/icons/planet';
import { sunIconFill } from 'entasis/icons/sun';
import { wavesIconBold } from 'entasis/icons/waves';
import { windIconBold } from 'entasis/icons/wind';
import { anchorIconFill } from 'entasis/icons/anchor';
import { butterflyIconFill } from 'entasis/icons/butterfly';
import { compassRoseIconFill } from 'entasis/icons/compassRose';
import { cubeIconFill } from 'entasis/icons/cube';
import { diamondIconFill } from 'entasis/icons/diamond';
import { lighthouseIconFill } from 'entasis/icons/lighthouse';
import { mountainsIconFill } from 'entasis/icons/mountains';
import { newspaperIconFill } from 'entasis/icons/newspaper';
import { penNibIconFill } from 'entasis/icons/penNib';
import { sailboatIconFill } from 'entasis/icons/sailboat';
import { spiralIconBold } from 'entasis/icons/spiral';
import { treeEvergreenIconFill } from 'entasis/icons/treeEvergreen';
import { logoNames } from '../content.js';

/**
 * Illustrative customer marks. Each name from the copy deck gets a glyph and its own type
 * treatment, so a row reads as a dozen different companies rather than one font repeated. Sizes
 * and ink come from the section rendering the mark, never from here.
 */
export interface LogoMark {
	name: string;
	icon: Snippet;
	/** Weight, family, case and tracking — the part that makes a wordmark look like a logo. */
	type: string;
}

/** A mark from another roster: investors and publications. Mastheads are type alone. */
export interface WordMark {
	name: string;
	icon?: Snippet;
	type: string;
	/** A second, quieter line a pill can carry: the round a backer led. */
	note?: string;
}

const treatments: Array<[Snippet, string]> = [
	[windIconBold, 'font-semibold tracking-tight'],
	[sunIconFill, 'font-light tracking-wide'],
	[birdIconFill, 'font-bold'],
	[globeHemisphereWestIconFill, 'font-serif font-medium italic'],
	[featherIconFill, 'font-medium tracking-tight'],
	[wavesIconBold, 'font-semibold tracking-widest uppercase'],
	[equalsIconBold, 'font-black tracking-tighter'],
	[planetIconFill, 'font-semibold lowercase'],
	[dropIconFill, 'font-serif'],
	[hexagonIconFill, 'font-bold tracking-tight uppercase'],
	[mapPinIconFill, 'font-medium'],
	[lightningIconFill, 'font-bold italic']
];

export const logoMarks: LogoMark[] = logoNames.map((name, index) => ({
	name,
	icon: treatments[index % treatments.length][0],
	type: treatments[index % treatments.length][1]
}));

/** The mark of the company a testimonial role names (`'VP Product, Northwind'`). */
export const markForRole = (role: string): LogoMark | undefined => {
	const company = role.split(', ').at(-1) ?? '';
	return logoMarks.find((mark) => company.startsWith(mark.name));
};

/** Illustrative investors, each with the round it took part in. */
export const backerMarks: WordMark[] = [
	{
		name: 'Harbor Ventures',
		icon: anchorIconFill,
		type: 'font-semibold tracking-tight',
		note: 'Series B lead'
	},
	{
		name: 'Northstar',
		icon: compassRoseIconFill,
		type: 'font-bold uppercase tracking-wider',
		note: 'Series A lead'
	},
	{ name: 'Evergreen', icon: treeEvergreenIconFill, type: 'font-serif font-medium', note: 'Seed' },
	{
		name: 'Granite & Co',
		icon: mountainsIconFill,
		type: 'font-black tracking-tighter',
		note: 'Series B'
	},
	{
		name: 'Lighthouse',
		icon: lighthouseIconFill,
		type: 'font-medium tracking-wide',
		note: 'Series A'
	},
	{ name: 'Tidewater', icon: sailboatIconFill, type: 'font-semibold lowercase', note: 'Seed lead' },
	{
		name: 'Foundry',
		icon: cubeIconFill,
		type: 'font-bold tracking-tight uppercase',
		note: 'Series A'
	},
	{ name: 'Meadowlark', icon: butterflyIconFill, type: 'font-serif italic', note: 'Angel' },
	{ name: 'Quarry', icon: diamondIconFill, type: 'font-semibold', note: 'Series B' },
	{ name: 'Spiral Labs', icon: spiralIconBold, type: 'font-light tracking-wide', note: 'Seed' },
	{ name: 'Cedar Growth', icon: treeEvergreenIconFill, type: 'font-bold italic', note: 'Series B' },
	{
		name: 'Keel',
		icon: anchorIconFill,
		type: 'font-black uppercase tracking-widest',
		note: 'Angel'
	}
];

/** Illustrative publications: mastheads set in their own type, a few with a glyph. */
export const pressMarks: WordMark[] = [
	{ name: 'The Margin', type: 'font-serif font-bold tracking-tight' },
	{ name: 'Product Weekly', icon: newspaperIconFill, type: 'font-semibold tracking-tight' },
	{ name: 'SIGNAL', type: 'font-black tracking-[0.3em]' },
	{ name: 'Northern Post', type: 'font-serif italic' },
	{ name: 'Build Review', icon: penNibIconFill, type: 'font-medium uppercase tracking-wider' },
	{ name: 'the workday', type: 'font-bold lowercase tracking-tighter' },
	{ name: 'Ledger', type: 'font-serif font-black uppercase' },
	{ name: 'Quarterly Craft', type: 'font-light italic tracking-wide' },
	{ name: 'Interface', icon: newspaperIconFill, type: 'font-bold' },
	{ name: 'Field Journal', type: 'font-serif font-medium tracking-wide' },
	{ name: 'TEMPO', type: 'font-semibold tracking-[0.25em]' },
	{ name: 'Daily Standup', icon: penNibIconFill, type: 'font-black italic tracking-tight' }
];
