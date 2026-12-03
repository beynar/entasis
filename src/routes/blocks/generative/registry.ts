import { findDirection } from './engine/directions.js';
import { directedSpace, seededVariant, validateParams } from './engine/space.js';
import type { PageSpec, SectionCategory, SectionType } from './engine/types.js';

/**
 * The generative catalogue: the marketing and informational categories of the shadcnblocks audit
 * (GENERATIVE_BLOCKS_PLAN.md), two section types each. Categories are listed in the order a
 * landing page usually reads, grouped by the job they do on it; that is also the library order in
 * the composer.
 */
export const sectionCategories: SectionCategory[] = [
	{
		slug: 'banner',
		title: 'Banner',
		description: 'Announcement bars and floating notices above the page.',
		group: 'Site chrome',
		order: 0
	},
	{
		slug: 'navbar',
		title: 'Navbar',
		description: 'Site headers that pin to the top of a page.',
		group: 'Site chrome',
		order: 1
	},
	{
		slug: 'hero',
		title: 'Hero',
		description: 'The opening statement: headline, actions, and media.',
		group: 'Openers',
		order: 2
	},
	{
		slug: 'masthead',
		title: 'Masthead',
		description: 'Magazine openings: a masthead, a statement in serif, a name under a portrait.',
		group: 'Editorial',
		order: 3
	},
	{
		slug: 'essay',
		title: 'Photo essay',
		description: 'Photography in sequence: alternating rows and captioned mosaics.',
		group: 'Editorial',
		order: 4
	},
	{
		slug: 'stories',
		title: 'Stories',
		description:
			'Editor’s picks and indexes: a lead story with a list, topics and honours set as tables.',
		group: 'Editorial',
		order: 5
	},
	{
		slug: 'issues',
		title: 'Issues',
		description: 'Covers and issues: fanned covers, a shelf of numbers, a subscription.',
		group: 'Editorial',
		order: 6
	},
	{
		slug: 'logos',
		title: 'Logos',
		description: 'Customer, backer, and press proof, as a strip or a wall.',
		group: 'Proof',
		order: 7
	},
	{
		slug: 'awards',
		title: 'Awards',
		description: 'Honours and recognition, as an index or a showcase.',
		group: 'Proof',
		order: 8
	},
	{
		slug: 'case-studies',
		title: 'Case studies',
		description: 'Customer stories led by the numbers they measured.',
		group: 'Proof',
		order: 9
	},
	{
		slug: 'testimonial',
		title: 'Testimonial',
		description: 'Customer voices, one at a time or as a wall.',
		group: 'Proof',
		order: 10
	},
	{
		slug: 'stats',
		title: 'Stats',
		description: 'Numbers that carry the argument.',
		group: 'Proof',
		order: 11
	},
	{
		slug: 'compliance',
		title: 'Compliance',
		description: 'Certifications and the security story behind them.',
		group: 'Proof',
		order: 12
	},
	{
		slug: 'incentives',
		title: 'Incentives',
		description: 'Guarantees, perks, and trust signals in a row.',
		group: 'Proof',
		order: 13
	},
	{
		slug: 'feature',
		title: 'Feature',
		description: 'What the product does, as a grid or a spotlight.',
		group: 'Product',
		order: 14
	},
	{
		slug: 'bento',
		title: 'Bento',
		description: 'Mosaics of product vignettes or photographs.',
		group: 'Product',
		order: 15
	},
	{
		slug: 'process',
		title: 'Process',
		description: 'How it works, step by step.',
		group: 'Product',
		order: 16
	},
	{
		slug: 'integration',
		title: 'Integration',
		description: 'The tools it connects to, as a catalogue or a hub.',
		group: 'Product',
		order: 17
	},
	{
		slug: 'compare',
		title: 'Compare',
		description: 'Side-by-side comparisons with the alternatives.',
		group: 'Product',
		order: 18
	},
	{
		slug: 'code-example',
		title: 'Code example',
		description: 'Snippets and files for developers.',
		group: 'Product',
		order: 19
	},
	{
		slug: 'download',
		title: 'Download',
		description: 'Apps, platforms, and install commands.',
		group: 'Product',
		order: 20
	},
	{
		slug: 'pricing',
		title: 'Pricing',
		description: 'Plans side by side, or a full comparison.',
		group: 'Decision',
		order: 21
	},
	{
		slug: 'faq',
		title: 'FAQ',
		description: 'Answers before the questions are asked.',
		group: 'Decision',
		order: 22
	},
	{
		slug: 'about',
		title: 'About',
		description: 'The story and the people behind the product.',
		group: 'Company',
		order: 23
	},
	{
		slug: 'team',
		title: 'Team',
		description: 'The people, as a grid or a directory.',
		group: 'Company',
		order: 24
	},
	{
		slug: 'careers',
		title: 'Careers',
		description: 'Why join, and the roles that are open.',
		group: 'Company',
		order: 25
	},
	{
		slug: 'services',
		title: 'Services',
		description: 'What a studio offers, and the industries it serves.',
		group: 'Company',
		order: 26
	},
	{
		slug: 'timeline',
		title: 'Timeline',
		description: 'Milestones and phases over time.',
		group: 'Company',
		order: 27
	},
	{
		slug: 'projects',
		title: 'Projects',
		description: 'Selected work, as a grid or an index.',
		group: 'Company',
		order: 28
	},
	{
		slug: 'gallery',
		title: 'Gallery',
		description: 'Photographs in grids, carousels, and flows.',
		group: 'Company',
		order: 29
	},
	{
		slug: 'blog',
		title: 'Blog',
		description: 'Latest posts, as cards or a list.',
		group: 'Content',
		order: 30
	},
	{
		slug: 'resources',
		title: 'Resources',
		description: 'Guides, courses, and reports.',
		group: 'Content',
		order: 31
	},
	{
		slug: 'changelog',
		title: 'Changelog',
		description: 'What shipped, release by release.',
		group: 'Content',
		order: 32
	},
	{
		slug: 'community',
		title: 'Community',
		description: 'Where the community gathers.',
		group: 'Content',
		order: 33
	},
	{
		slug: 'contact',
		title: 'Contact',
		description: 'Forms, channels, and booking a call.',
		group: 'Conversion',
		order: 34
	},
	{
		slug: 'launch',
		title: 'Launch',
		description: 'Waitlists and countdowns.',
		group: 'Conversion',
		order: 35
	},
	{
		slug: 'newsletter',
		title: 'Newsletter',
		description: 'Email capture, inline or as a card.',
		group: 'Conversion',
		order: 36
	},
	{
		slug: 'cta',
		title: 'CTA',
		description: 'The closing call to action.',
		group: 'Closers',
		order: 37
	},
	{
		slug: 'footer',
		title: 'Footer',
		description: 'Site footers that close a page.',
		group: 'Closers',
		order: 38
	}
];

const definitionModules = import.meta.glob<{ sectionTypes: SectionType[] }>(
	'./sections/*/definitions.ts',
	{ eager: true }
);

export const sectionTypes: SectionType[] = sectionCategories.flatMap(
	(category) => definitionModules[`./sections/${category.slug}/definitions.ts`]?.sectionTypes ?? []
);

const typesById = new Map(sectionTypes.map((type) => [type.id, type]));

export const lookupSection = (id: string): SectionType | undefined => typesById.get(id);

export const typesInCategory = (slug: string) =>
	sectionTypes.filter((type) => type.category === slug);

export const findCategory = (slug: string) =>
	sectionCategories.find((category) => category.slug === slug);

const aliasesById = new Map(
	sectionTypes.flatMap((type) =>
		Object.entries(type.aliases ?? {}).map(([old, map]) => [old, { type, map }] as const)
	)
);

/**
 * Bring a spec saved under older type ids or levers up to date: a slot whose type was merged or
 * moved takes its new id and mapped params; params that no longer place (a mapping's leftovers, or
 * a surviving type whose levers changed) become a seeded legal variant, so an old link always opens
 * a valid page.
 */
export function migrateSpec(spec: PageSpec | null): PageSpec | null {
	if (!spec) return spec;
	let changed = false;
	const direction = findDirection(spec.direction);
	const sections = spec.sections.map((slot) => {
		const current = typesById.get(slot.type);
		const alias = current ? undefined : aliasesById.get(slot.type);
		const type = current ?? alias?.type;
		if (!type) return slot;
		// A surviving type whose levers changed snaps too, so an old link never shows an error.
		const directed = directedSpace(type, direction);
		const mapped = alias ? alias.map(slot.params) : slot.params;
		if (current && validateParams(directed, mapped).ok) return slot;
		changed = true;
		const params = validateParams(directed, mapped).ok
			? mapped
			: seededVariant(directed, spec.seed, slot.id, slot.nonce);
		return { ...slot, type: type.id, params };
	});
	return changed ? { ...spec, sections } : spec;
}
