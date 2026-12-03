import type { RuntimeThemePresetName } from '../../runtimeThemePlayground.svelte.js';
import type { RuntimeColorPaletteName } from '../../playground/runtimeColorPalettes.js';
import { findDirection } from './engine/directions.js';
import { kitType } from './engine/kit.js';
import { rngFor } from './engine/random.js';
import { directedSpace, seededVariant, variantAt } from './engine/space.js';
import { SPEC_VERSION } from './engine/spec.js';
import type { PageSpec, Params, SectionType } from './engine/types.js';

/**
 * Example pages: finished compositions the composer can open whole — a direction, the theme it
 * was designed under, a component kit, and an outline whose sections pin the levers that make the
 * page what it is. Unpinned levers are filled from the legal space with a fixed seed, so an
 * example always opens the same way and stays legal when the catalogue grows.
 */
export interface PageExample {
	id: string;
	label: string;
	description: string;
	direction: string;
	/** The docs theme the example was designed under, applied when it opens. */
	preset: RuntimeThemePresetName;
	palette: RuntimeColorPaletteName;
	kit: Params;
	sections: Array<{ type: string; pins?: Params }>;
}

export const pageExamples: PageExample[] = [
	{
		id: 'jungle-stays',
		label: 'Jungle stays · travel directory',
		description:
			'A curated travel directory: a full-bleed photo opening, why it exists, destinations in alternating rows, kinds of stay, a featured stay on a green band, when to go, news, and how places are chosen.',
		direction: 'hospitality',
		preset: 'editorial',
		palette: 'forest',
		kit: {
			size: 'normal',
			accent: 'primary',
			primary: 'solid',
			secondary: 'link',
			chip: 'outline',
			display: 'classic'
		},
		sections: [
			{
				type: 'navbar-bar',
				pins: {
					arrangement: 'single',
					layout: 'spread',
					menu: 'links',
					search: 'none',
					links: 5,
					actions: 1,
					tabs: false,
					badge: false,
					border: true,
					tone: 'plain'
				}
			},
			{
				type: 'hero-centered',
				pins: {
					layout: 'fullscreen',
					type: 'standard',
					media: 'photo',
					align: 'start',
					meta: 'stats',
					action: 'buttons',
					tone: 'inverse'
				}
			},
			{
				type: 'about-story',
				pins: { layout: 'columns', media: 'none', voice: 'none', align: 'center', tone: 'plain' }
			},
			{
				type: 'essay-rows',
				pins: {
					layout: 'halves',
					flow: 'zigzag',
					count: 4,
					caption: 'credit',
					rules: true,
					intro: 'top',
					tone: 'plain'
				}
			},
			{
				type: 'services-media',
				pins: { layout: 'cards', media: 'photo', count: 4, tone: 'muted' }
			},
			{
				type: 'cta-split',
				pins: {
					layout: 'background',
					media: 'photo',
					veil: 'solid',
					position: 'end',
					buttons: 1,
					tone: 'brand'
				}
			},
			{ type: 'timeline-phases', pins: { layout: 'tabs', tone: 'plain' } },
			{
				type: 'stories-picks',
				pins: { layout: 'row', count: 3, marker: 'thumb', headline: 'h2', tone: 'plain' }
			},
			{
				type: 'process-steps',
				pins: { layout: 'rail', count: 3, marker: 'number', tone: 'muted' }
			},
			{ type: 'footer-columns', pins: { layout: 'split', action: 'none', tone: 'brand' } }
		]
	},
	{
		id: 'saas-landing',
		label: 'SaaS landing',
		description:
			'The product argument end to end: proof, a living bento, numbers, voices, plans and answers.',
		direction: 'neutral',
		preset: 'balanced',
		palette: 'default',
		kit: {
			size: 'normal',
			accent: 'primary',
			primary: 'solid',
			secondary: 'outline',
			chip: 'soft',
			display: 'sans'
		},
		sections: [
			{ type: 'navbar-bar', pins: { menu: 'mega', arrangement: 'single', tone: 'plain' } },
			{ type: 'hero-split', pins: { layout: 'split', media: 'product', tone: 'plain' } },
			{ type: 'logos-strip', pins: { motion: 'marquee', tone: 'plain' } },
			{ type: 'bento-product', pins: { tone: 'muted' } },
			{ type: 'stats-row', pins: { tone: 'plain' } },
			{ type: 'testimonial-wall', pins: { tone: 'muted' } },
			{ type: 'pricing-tiers', pins: { tone: 'plain' } },
			{ type: 'faq-split', pins: { tone: 'muted' } },
			{ type: 'cta-band', pins: { tone: 'inverse' } },
			{ type: 'footer-columns', pins: { tone: 'plain' } }
		]
	},
	{
		id: 'quarterly-journal',
		label: 'Quarterly journal',
		description:
			'A magazine front: masthead, editor’s picks, a photo essay, the index, and the next issue.',
		direction: 'magazine',
		preset: 'editorial',
		palette: 'graphite',
		kit: {
			size: 'normal',
			accent: 'neutral',
			primary: 'solid',
			secondary: 'link',
			chip: 'outline',
			display: 'serif'
		},
		sections: [
			{ type: 'navbar-floating', pins: { tone: 'plain' } },
			{ type: 'masthead-cover', pins: { layout: 'cover', tone: 'muted' } },
			{ type: 'stories-picks', pins: { layout: 'lead-list', headline: 'h2', tone: 'plain' } },
			{ type: 'essay-rows', pins: { tone: 'muted' } },
			{ type: 'stories-index', pins: { tone: 'plain' } },
			{ type: 'essay-mosaic', pins: { tone: 'muted' } },
			{ type: 'issues-subscribe', pins: { tone: 'inverse' } },
			{ type: 'footer-statement', pins: { tone: 'plain' } }
		]
	},
	{
		id: 'design-studio',
		label: 'Design studio',
		description:
			'A studio in its own words: a statement, the work, what it offers, and its honours.',
		direction: 'swiss',
		preset: 'editorial',
		palette: 'graphite',
		kit: {
			size: 'normal',
			accent: 'neutral',
			primary: 'solid',
			secondary: 'link',
			chip: 'outline',
			display: 'sans'
		},
		sections: [
			{ type: 'navbar-bar', pins: { tone: 'plain' } },
			{ type: 'masthead-statement', pins: { tone: 'muted' } },
			{ type: 'projects-grid', pins: { tone: 'plain' } },
			{ type: 'services-grid', pins: { tone: 'muted' } },
			{ type: 'awards-list', pins: { tone: 'plain' } },
			{ type: 'testimonial-quote', pins: { tone: 'muted' } },
			{ type: 'contact-form', pins: { tone: 'inverse' } },
			{ type: 'footer-statement', pins: { tone: 'plain' } }
		]
	},
	{
		id: 'product-launch',
		label: 'Product launch',
		description: 'A countdown, the waitlist, and the proof that it is worth the wait.',
		direction: 'playful',
		preset: 'rounded',
		palette: 'rose',
		kit: {
			size: 'large',
			accent: 'primary',
			primary: 'solid',
			secondary: 'ghost',
			chip: 'soft',
			display: 'sans'
		},
		sections: [
			{ type: 'banner-bar', pins: { tone: 'muted' } },
			{ type: 'navbar-floating', pins: { tone: 'plain' } },
			{ type: 'launch-countdown', pins: { tone: 'tint' } },
			{ type: 'feature-grid', pins: { tone: 'plain' } },
			{ type: 'bento-media', pins: { tone: 'muted' } },
			{ type: 'testimonial-quote', pins: { tone: 'brand' } },
			{ type: 'launch-waitlist', pins: { tone: 'plain' } },
			{ type: 'footer-statement', pins: { tone: 'muted' } }
		]
	}
];

const matches = (variant: Params, pins: Params = {}) =>
	Object.entries(pins).every(([lever, value]) => variant[lever] === value);

/**
 * The example as a page spec. Each section takes a seeded variant among those matching its pins
 * under the example's direction; `misses` lists the sections (or the kit) whose pins matched no
 * legal variant and fell back to an unpinned pick, which the tests keep empty.
 */
export function exampleSpec(
	example: PageExample,
	lookup: (id: string) => SectionType | undefined
): { spec: PageSpec; misses: string[] } {
	const direction = findDirection(example.direction);
	const misses: string[] = [];
	const pick = (type: SectionType, pins: Params | undefined, ...seed: Array<string | number>) => {
		const directed = directedSpace(type, direction);
		const candidates: number[] = [];
		for (const index of directed.indices) {
			if (matches(variantAt(directed.space, index), pins)) candidates.push(index);
		}
		if (candidates.length === 0) {
			misses.push(type.id);
			return seededVariant(directed, ...seed);
		}
		const position = Math.floor(rngFor(...seed)() * candidates.length);
		return variantAt(directed.space, candidates[position]);
	};
	const sections = example.sections.flatMap((section, index) => {
		const type = lookup(section.type);
		if (!type) {
			misses.push(section.type);
			return [];
		}
		return [
			{
				id: `s${index + 1}`,
				type: type.id,
				params: pick(type, section.pins, example.id, index),
				locked: false,
				nonce: 0
			}
		];
	});
	return {
		spec: {
			version: SPEC_VERSION,
			seed: example.id,
			direction: direction.id,
			kit: { params: pick(kitType, example.kit, example.id, 'kit'), locked: true, nonce: 0 },
			sections
		},
		misses
	};
}
