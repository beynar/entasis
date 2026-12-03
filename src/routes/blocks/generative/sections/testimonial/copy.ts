import { testimonials } from '../content.js';

/** Copy for the testimonial sections, in the Meridian voice of `content.ts`. */
export const wallHeader = {
	eyebrow: 'Wall of love',
	title: 'Teams that stopped dreading planning.',
	body: 'Hear it from the people who run their roadmap in Meridian every week.',
	more: 'Read every story'
};

export interface Voice {
	quote: string;
	name: string;
	role: string;
	/** Handle on the network the quote was posted to, for the source-icon cards. */
	handle: string;
	network: 'x' | 'linkedin';
	/** Index into `photoSets.portrait` when a portrait of this speaker exists. */
	portrait?: number;
}

const portraits: Record<string, number> = {
	'Maya Chen': 0,
	'Theo Park': 1,
	'Nora Ellis': 2,
	'Idris Okafor': 3,
	'Lena Marsh': 4
};

const handles = ['mayachen', 'theopark', 'noraellis', 'idris.ok', 'lenamarsh', 'ravishah'];

/** Twelve customer voices: the six of the shared deck, then six more for walls and marquees. */
export const voices: Voice[] = [
	...testimonials.map((item, index) => ({
		...item,
		handle: handles[index],
		network: (index % 2 === 0 ? 'x' : 'linkedin') as Voice['network'],
		portrait: portraits[item.name]
	})),
	{
		quote:
			'Our Monday sync went from an hour to fifteen minutes. The roadmap does the talking now.',
		name: 'Clara Vidal',
		role: 'Product Manager, Orbitly',
		handle: 'claravidal',
		network: 'x',
		portrait: 5
	},
	{
		quote: 'Every decision links back to the work it shaped. Audits stopped being archaeology.',
		name: 'Marcus Lee',
		role: 'Head of Platform, Cobalt',
		handle: 'marcuslee',
		network: 'linkedin'
	},
	{
		quote: 'The daily digest is the only notification I never mute.',
		name: 'Sofia Laine',
		role: 'Engineering Manager, Waypoint',
		handle: 'sofialaine',
		network: 'x'
	},
	{
		quote:
			'We plan three products from one workspace, and each team still feels like it has its own tool.',
		name: 'Jonas Berg',
		role: 'CTO, Brightline',
		handle: 'jonasberg',
		network: 'linkedin'
	},
	{
		quote: 'Clients stopped asking for status updates. They just open the shared roadmap.',
		name: 'Amara Diallo',
		role: 'Partner, Atlas&Co',
		handle: 'amaradiallo',
		network: 'x'
	},
	{
		quote: 'Calm is the right word. Planning feels like thinking again, not chasing.',
		name: 'Hugo Martin',
		role: 'Design Lead, Saltwater',
		handle: 'hugomartin',
		network: 'linkedin'
	}
];

/** The speakers a portrait exists for: the accordion and portrait layouts draw from these. */
export const portraitVoices = voices.filter((voice) => voice.portrait !== undefined);
