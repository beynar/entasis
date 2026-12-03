import {
	alignMeta,
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	booleanValues,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, Rule, SectionType } from '../../engine/types.js';

const compactHeadline: Rule = {
	id: 'compact-h3',
	text: 'Compact padding pairs with an H3 heading',
	test: (p) => p.density !== 'compact' || p.headline === 'h3'
};

const canonicalBackdrop = { backdrop: 'none', fade: 'center' };

export const newsletterInline: SectionType = {
	id: 'newsletter-inline',
	category: 'newsletter',
	title: 'Inline signup',
	description:
		'A heading and an email field beside each other, stacked, or run as one ruled band, open on the section or boxed in a panel.',
	file: 'newsletter/NewsletterInline.svelte',
	dims: {
		layout: ['inline', 'stacked', 'band'],
		arrangement: ['open', 'boxed'],
		align: ['start', 'center'],
		headline: ['h2', 'h3'],
		consent: [false, true],
		proof: ['none', 'count', 'avatars'],
		perks: [false, true],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['compact', 'normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { inline: 'Beside the form', stacked: 'Above the form', band: 'One band' },
			hint: 'A band runs a mark, a short title and the form along a single ruled strip.'
		},
		arrangement: {
			label: 'Form',
			values: { open: 'On the section', boxed: 'Boxed panel' },
			hint: 'Boxed sets the form, or the whole band, on a panel one surface step off the section.'
		},
		align: alignMeta,
		headline: headlineMeta,
		consent: { label: 'Consent checkbox', values: booleanValues },
		proof: {
			label: 'Proof',
			values: { none: 'None', count: 'Reader count', avatars: 'Reader avatars' }
		},
		perks: { label: 'Perks row', values: booleanValues },
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'side-by-side-start',
			text: 'Copy beside the form reads from the start edge (canonical: start when inline or a band)',
			test: (p) => p.layout === 'stacked' || p.align === 'start'
		},
		{
			id: 'fine-print',
			text: 'Beside the copy, the form column holds one line of fine print: consent or proof, not both',
			test: (p) => p.layout === 'stacked' || !(p.consent && p.proof !== 'none')
		},
		{
			id: 'band-lean',
			text: 'A band is one line tall: no perks row (canonical: off) and an H3 title',
			test: (p) => p.layout !== 'band' || (p.perks === false && p.headline === 'h3')
		},
		{
			id: 'extras-two',
			text: 'Under a stacked form, at most two extras among consent, proof and perks',
			test: (p) => Number(p.consent) + Number(p.proof !== 'none') + Number(p.perks) <= 2
		},
		{
			id: 'band-rules-colour',
			text: 'An open band is drawn by hairlines, which vanish on a tint or brand surface: there it is boxed',
			test: (p) =>
				p.layout !== 'band' ||
				p.arrangement === 'boxed' ||
				(p.tone !== 'tint' && p.tone !== 'brand')
		},
		compactHeadline,
		{
			id: 'consent-brand',
			text: 'A checked consent box fills with the primary colour: on a brand surface it needs the boxed panel',
			test: (p) => !p.consent || p.tone !== 'brand' || p.arrangement === 'boxed'
		},
		...backdropRules
	]
};

const holderAsides: Record<string, readonly string[]> = {
	open: ['photo', 'pattern', 'issues', 'covers', 'featured', 'quotes', 'crowd'],
	inset: ['none', 'photo', 'pattern', 'issues', 'quotes', 'crowd'],
	split: ['none', 'photo', 'issues', 'quotes', 'crowd'],
	framed: ['none', 'crowd', 'quotes', 'covers']
};

/** The aside sits on a side of the form; framed, centred-crowd and narrow cards have none. */
const hasSide = (p: Params) =>
	p.layout !== 'framed' &&
	!(p.layout === 'open' && p.aside === 'crowd') &&
	!(p.layout === 'inset' && p.aside === 'none');

const isArchive = (aside: unknown) =>
	aside === 'issues' || aside === 'covers' || aside === 'featured';

export const newsletterCard: SectionType = {
	id: 'newsletter-card',
	category: 'newsletter',
	title: 'Signup card',
	description:
		'The signup with something beside or around it — a photo, recent issues, reader quotes or the readership itself — open on the section, inset in a card, split into flush panes, or framed.',
	file: 'newsletter/NewsletterCard.svelte',
	dims: {
		layout: ['inset', 'split', 'open', 'framed'],
		aside: ['none', 'photo', 'pattern', 'issues', 'covers', 'featured', 'quotes', 'crowd'],
		mediaSide: ['end', 'start'],
		cards: ['solid', 'outline', 'soft', 'ghost'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['normal', 'comfortable', 'compact'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: { inset: 'Inset card', split: 'Split panes', open: 'Open', framed: 'Framed' },
			hint: 'Open sets the signup on the section; framed centres it in a raised card over dots.'
		},
		aside: {
			label: 'Aside',
			values: {
				none: 'None',
				photo: 'Photo',
				pattern: 'Pattern',
				issues: 'Issue index',
				covers: 'Issue covers',
				featured: 'Featured issue',
				quotes: 'Reader quotes',
				crowd: 'Reader crowd'
			},
			hint: 'What accompanies the form: media, the recent issues, or the readership.'
		},
		mediaSide: {
			label: 'Aside side',
			values: { start: 'Start', end: 'End' },
			hint: 'Only when the aside sits beside the form.'
		},
		cards: {
			label: 'Cards',
			values: { ghost: 'Ghost', outline: 'Outline', soft: 'Soft', solid: 'Solid' },
			hint: 'The holding card; open, the issue and quote cards, or the form panel when there are none.'
		},
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	// Traits read `media` to tell side media from none: the aside only counts when it has a side.
	derive: (p: Params) => ({ media: hasSide(p) ? 'aside' : 'none' }),
	rules: [
		{
			id: 'aside-fits-layout',
			text: 'Open needs an aside; an inset card holds no cover grid; a split pane is flush, so no framed pattern or cover grid; a framed card centres the form with readers, quotes or covers only',
			test: (p) => holderAsides[String(p.layout)].includes(String(p.aside))
		},
		{
			id: 'side-canonical',
			text: 'Aside side only applies when the aside sits beside the form (canonical: end)',
			test: (p) => hasSide(p) || p.mediaSide === 'end'
		},
		{
			id: 'holder-visible',
			text: 'A holding card needs an edge or a fill: ghost only applies to the open layout',
			test: (p) => p.layout === 'open' || p.cards !== 'ghost'
		},
		{
			id: 'colour-solid',
			text: 'On a tint or brand surface soft fills and hairlines vanish: cards are solid, or ghost when open',
			test: (p) =>
				(p.tone !== 'tint' && p.tone !== 'brand') || p.cards === 'solid' || p.cards === 'ghost'
		},
		{
			id: 'soft-contrast',
			text: 'A soft card fades into a muted surface',
			test: (p) => p.cards !== 'soft' || p.tone !== 'muted'
		},
		{
			id: 'tint-index',
			text: 'An open issue index is ruled by hairlines, which vanish on a tint',
			test: (p) => p.layout !== 'open' || p.aside !== 'issues' || p.tone !== 'tint'
		},
		{
			id: 'archive-brand',
			text: 'An issue archive reads on a neutral surface: on brand it sits inside a card',
			test: (p) => p.layout !== 'open' || !isArchive(p.aside) || p.tone !== 'brand'
		},
		{
			id: 'cloud-air',
			text: 'A reader cloud needs air around the statement: never compact',
			test: (p) =>
				p.aside !== 'crowd' ||
				(p.layout !== 'open' && p.layout !== 'framed') ||
				p.density !== 'compact'
		},
		{
			id: 'framed-quiet',
			text: 'A framed card carries its own surface: it sits on a quiet section, never inverse',
			test: (p) => p.layout !== 'framed' || p.tone !== 'inverse'
		},
		{
			id: 'framed-backdrop',
			text: 'A framed card already carries a dotted field: behind it only a glow or a mesh',
			test: (p) =>
				p.layout !== 'framed' ||
				p.backdrop === 'none' ||
				p.backdrop === 'glow' ||
				p.backdrop === 'mesh'
		},
		compactHeadline,
		...backdropRules
	],
	aliases: {
		'newsletter-issues': (p) => ({
			layout: 'open',
			aside:
				p.issues === 'cards' || (p.issues === 'list' && p.tone === 'tint')
					? 'covers'
					: p.issues === 'featured'
						? 'featured'
						: 'issues',
			mediaSide: 'end',
			cards: p.tone === 'muted' || p.tone === 'tint' ? 'solid' : 'outline',
			headline: p.density === 'compact' ? 'h3' : p.headline,
			tone: p.tone,
			density: p.density,
			...canonicalBackdrop
		}),
		'newsletter-community': (p) => {
			const framed = p.layout === 'framed';
			const aside =
				p.layout === 'split'
					? 'quotes'
					: p.crowd === 'cloud' || Number(p.quotes) === 0
						? 'crowd'
						: 'quotes';
			return {
				layout: framed ? 'framed' : 'open',
				aside: framed && aside === 'crowd' && p.crowd !== 'cloud' ? 'none' : aside,
				mediaSide: 'end',
				// Open, a cloud keeps the form on the section; quote cards step off the surface.
				cards: framed
					? 'solid'
					: aside === 'crowd'
						? 'ghost'
						: p.tone === 'plain' || p.tone === 'inverse'
							? 'soft'
							: 'solid',
				headline: p.density === 'compact' ? 'h3' : p.headline,
				tone: p.tone,
				// A reader cloud needs air: compact steps up to normal.
				density: p.density === 'compact' && aside === 'crowd' ? 'normal' : p.density,
				...canonicalBackdrop
			};
		}
	}
};

export const sectionTypes = [newsletterInline, newsletterCard];
