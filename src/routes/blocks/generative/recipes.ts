import { SPEC_VERSION } from './engine/spec.js';
import type { PageSpec } from './engine/types.js';

/**
 * Page outlines: which section types a page is made of, in order. The engine fills in every
 * section's levers from the seed; the outline itself is the composer's starting point.
 */
export interface Recipe {
	id: string;
	label: string;
	description: string;
	types: string[];
}

export const recipes: Recipe[] = [
	{
		id: 'landing',
		label: 'Landing page',
		description: 'The full argument: proof, features, numbers, voices, plans, answers.',
		types: [
			'navbar-bar',
			'hero-split',
			'logos-strip',
			'feature-grid',
			'stats-row',
			'testimonial-quote',
			'pricing-tiers',
			'faq-split',
			'cta-band',
			'footer-columns'
		]
	},
	{
		id: 'product',
		label: 'Product tour',
		description: 'The product up close: a bento, how it works, what it connects to.',
		types: [
			'banner-bar',
			'navbar-floating',
			'hero-centered',
			'bento-product',
			'process-steps',
			'integration-hub',
			'feature-split',
			'testimonial-wall',
			'cta-split',
			'footer-statement'
		]
	},
	{
		id: 'company',
		label: 'Company page',
		description: 'Who is behind it, how they got here, and why it matters.',
		types: [
			'navbar-bar',
			'hero-centered',
			'about-story',
			'stats-chart',
			'timeline-milestones',
			'team-grid',
			'logos-grid',
			'newsletter-inline',
			'footer-columns'
		]
	},
	{
		id: 'careers',
		label: 'Careers page',
		description: 'Why join, who you would work with, and what is open.',
		types: [
			'navbar-floating',
			'careers-intro',
			'about-profile',
			'gallery-grid',
			'team-directory',
			'careers-openings',
			'faq-grid',
			'footer-statement'
		]
	},
	{
		id: 'docs',
		label: 'Docs front door',
		description: 'Search, code, downloads, and where the community gathers.',
		types: [
			'navbar-bar',
			'hero-split',
			'code-tabs',
			'download-platforms',
			'resources-grid',
			'changelog-cards',
			'community-channels',
			'faq-split',
			'footer-columns'
		]
	},
	{
		id: 'agency',
		label: 'Studio portfolio',
		description: 'Selected work, services, the industries served, and how to get in touch.',
		types: [
			'navbar-floating',
			'hero-centered',
			'projects-grid',
			'services-grid',
			'awards-list',
			'case-studies-grid',
			'process-sticky',
			'contact-form',
			'footer-statement'
		]
	},
	{
		id: 'launch',
		label: 'Launch page',
		description: 'A countdown, the waitlist, and the proof that it is worth the wait.',
		types: [
			'banner-floating',
			'navbar-floating',
			'launch-countdown',
			'feature-grid',
			'bento-media',
			'testimonial-quote',
			'launch-waitlist',
			'footer-statement'
		]
	},
	{
		id: 'updates',
		label: 'Updates and stories',
		description: 'What shipped, what customers measured, and the latest writing.',
		types: [
			'navbar-bar',
			'changelog-feed',
			'case-studies-carousel',
			'blog-grid',
			'resources-report',
			'newsletter-card',
			'footer-columns'
		]
	},
	{
		id: 'pricing',
		label: 'Pricing page',
		description: 'Plans, the full comparison, guarantees, and the answers that close the deal.',
		types: [
			'navbar-bar',
			'pricing-tiers',
			'pricing-compare',
			'compare-table',
			'compliance-badges',
			'incentives-row',
			'faq-split',
			'contact-booking',
			'footer-columns'
		]
	},
	{
		id: 'journal',
		label: 'Journal',
		description:
			'A magazine front: masthead, editor’s picks, a photo essay, the index, and the next issue.',
		types: [
			'navbar-floating',
			'masthead-cover',
			'stories-picks',
			'essay-rows',
			'testimonial-quote',
			'stories-index',
			'essay-mosaic',
			'issues-subscribe',
			'footer-statement'
		]
	},
	{
		id: 'studio',
		label: 'Studio monograph',
		description: 'A studio in its own words: a statement, the work, the honours, and the covers.',
		types: [
			'navbar-bar',
			'masthead-statement',
			'projects-index',
			'essay-mosaic',
			'awards-list',
			'issues-covers',
			'contact-form',
			'footer-statement'
		]
	},
	{
		id: 'minimal',
		label: 'Minimal launch',
		description: 'A headline, three reasons, and a sign-up.',
		types: ['navbar-floating', 'hero-split', 'feature-grid', 'newsletter-card', 'footer-statement']
	}
];

/** An outline as an ungenerated spec: slots with stable ids and empty levers. */
export function specFromRecipe(recipe: Recipe, seed: string, direction: string): PageSpec {
	return {
		version: SPEC_VERSION,
		seed,
		direction,
		sections: recipe.types.map((type, index) => ({
			id: `s${index + 1}`,
			type,
			params: {},
			locked: false,
			nonce: 0
		}))
	};
}
