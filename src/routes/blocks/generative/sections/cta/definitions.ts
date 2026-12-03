import {
	backdropDims,
	backdropLeverMeta,
	backdropRules,
	densityMeta,
	headlineMeta,
	toneMeta
} from '../../engine/levers.js';
import type { Params, SectionType } from '../../engine/types.js';

const panels = ['tint', 'brand', 'inverse'];
const lined = ['rule', 'stripe', 'bordered', 'dashed'];
const framed = [...panels, 'bordered', 'dashed'];
const isPaths = (aside: unknown) => aside === 'pair' || aside === 'trio';

export const ctaBand: SectionType = {
	id: 'cta-band',
	category: 'cta',
	title: 'Action band',
	description:
		'The closing call to action: open on the section, ruled, striped, framed or in a coloured panel, with links, a checklist, a crowd, or two or three path cards beside or below it.',
	file: 'cta/CtaBand.svelte',
	dims: {
		layout: ['stacked', 'inline', 'centered', 'split'],
		container: ['bleed', 'rule', 'stripe', 'tint', 'brand', 'inverse', 'bordered', 'dashed'],
		aside: ['none', 'checklist', 'links', 'avatars', 'pair', 'trio'],
		buttons: [2, 1],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'tint', 'inverse', 'brand'],
		density: ['compact', 'normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				stacked: 'Actions below',
				inline: 'Actions beside',
				centered: 'Centred',
				split: 'Aside beside'
			},
			hint: 'Beside the aside, the copy takes the start columns and the aside the rest.'
		},
		container: {
			label: 'Container',
			values: {
				bleed: 'Full bleed',
				rule: 'Top rule',
				stripe: 'Hatched stripes',
				tint: 'Tint panel',
				brand: 'Brand panel',
				inverse: 'Inverse panel',
				bordered: 'Bordered',
				dashed: 'Dashed frame'
			},
			hint: 'Full bleed paints the section tone; a panel is a rounded colour block on it; rules, stripes and frames are hairlines.'
		},
		aside: {
			label: 'Aside',
			values: {
				none: 'None',
				checklist: 'Checklist',
				links: 'Links',
				avatars: 'Crowd',
				pair: 'Two paths',
				trio: 'Three paths'
			},
			hint: 'Path cards carry their own actions; three highlight the first.'
		},
		buttons: { label: 'Buttons', hint: 'One button adds a line of small print.' },
		headline: headlineMeta,
		tone: toneMeta,
		density: densityMeta,
		...backdropLeverMeta
	},
	rules: [
		{
			id: 'split-aside',
			text: 'Beside the copy there is an aside to show',
			test: (p) => p.layout !== 'split' || p.aside !== 'none'
		},
		{
			id: 'paths-not-inline',
			text: 'Path cards carry the actions, so they never sit under copy with actions beside it',
			test: (p) => p.layout !== 'inline' || !isPaths(p.aside)
		},
		{
			id: 'paths-buttons',
			text: 'Path cards replace the buttons (canonical: one)',
			test: (p) => !isPaths(p.aside) || p.buttons === 1
		},
		{
			id: 'panel-quiet',
			text: 'A coloured panel sits on a quiet section: plain, muted or tint',
			test: (p) =>
				!panels.includes(String(p.container)) || ['plain', 'muted', 'tint'].includes(String(p.tone))
		},
		{
			id: 'panel-differs',
			text: 'The panel colour differs from the section tone it sits on',
			test: (p) => p.container !== p.tone
		},
		{
			id: 'frame-padding',
			text: 'A panel or frame pads itself, so the section around it is never comfortable',
			test: (p) => !framed.includes(String(p.container)) || p.density !== 'comfortable'
		},
		{
			id: 'lines-surface',
			text: 'Rules, stripes and frames are neutral hairlines: they vanish on a tint or brand surface',
			test: (p) => !lined.includes(String(p.container)) || (p.tone !== 'tint' && p.tone !== 'brand')
		},
		{
			id: 'tint-index',
			text: 'On a tint the hairlines of a ruled link index vanish: links stay a row below there',
			test: (p) =>
				!(p.layout === 'split' && p.aside === 'links') ||
				(panels.includes(String(p.container)) ? p.container : p.tone) !== 'tint'
		},
		{
			id: 'trio-room',
			text: 'Three path cards in a row need comfortable room: a compact band holds two, or stacks them beside the copy',
			test: (p) => !(p.aside === 'trio' && p.layout !== 'split' && p.density === 'compact')
		},
		{
			id: 'backdrop-open',
			text: 'A backdrop shows around open content: a coloured panel would cover it',
			test: (p) => p.backdrop === 'none' || !panels.includes(String(p.container))
		},
		{
			id: 'lines-backdrop',
			text: 'A hairline frame, rule or stripe over grid or dot lines reads as one more line of the pattern: it sits over a glow or a mesh',
			test: (p) =>
				!lined.includes(String(p.container)) || (p.backdrop !== 'grid' && p.backdrop !== 'dots')
		},
		...backdropRules
	],
	aliases: {
		// The old next-steps section: path cards in a row, beside the heading, or a ruled list.
		'cta-paths': (p: Params) => ({
			layout: p.layout === 'row' ? (p.align === 'center' ? 'centered' : 'stacked') : 'split',
			container: 'bleed',
			aside: Number(p.paths) === 2 ? 'pair' : 'trio',
			buttons: 1,
			headline: p.headline ?? 'h2',
			tone: p.tone ?? 'plain',
			density: p.density ?? 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	}
};

const photoLayouts = ['background', 'contained'];
const overPhoto = (p: Params) => photoLayouts.includes(String(p.layout));

export const ctaSplit: SectionType = {
	id: 'cta-split',
	category: 'cta',
	title: 'Media call to action',
	description:
		'The closing pitch with media: beside it in a raised card, over a veiled photo full bleed or framed, above a cropped product screenshot, or beside a fan of plan covers.',
	file: 'cta/CtaSplit.svelte',
	dims: {
		layout: ['side', 'background', 'contained', 'screenshot', 'covers'],
		media: ['photo', 'product', 'pattern'],
		veil: ['gradient', 'solid', 'vignette'],
		position: ['start', 'end', 'center', 'bottom'],
		buttons: [2, 1, 'email'],
		headline: ['h2', 'h3'],
		tone: ['plain', 'muted', 'inverse', 'brand'],
		density: ['compact', 'normal', 'comfortable'],
		...backdropDims
	},
	meta: {
		layout: {
			label: 'Layout',
			values: {
				side: 'Card beside media',
				background: 'Photo behind',
				contained: 'Framed photo',
				screenshot: 'Cropped screenshot',
				covers: 'Fanned covers'
			},
			hint: 'Over a photo the copy reads on a veil of the section tone; a screenshot runs into the bottom edge.'
		},
		media: {
			label: 'Media',
			values: { photo: 'Photo', product: 'Product', pattern: 'Pattern' },
			hint: 'Beside the card, or on each fanned cover. Photo layouts show a photo; a screenshot shows the product.'
		},
		veil: {
			label: 'Veil',
			values: { gradient: 'Gradient', solid: 'Even', vignette: 'Vignette' },
			hint: 'The section tone over the photo: a fade from the copy side, an even wash, or a soft pool under the copy.'
		},
		position: {
			label: 'Copy position',
			values: { start: 'Start', end: 'End', center: 'Centre', bottom: 'Bottom start' },
			hint: 'Beside media, start puts the media at the end. Centred stacks the pitch above it.'
		},
		buttons: {
			label: 'Actions',
			values: { '2': 'Two buttons', '1': 'One button', email: 'Email capture' }
		},
		headline: headlineMeta,
		tone: {
			...toneMeta,
			hint: 'Over a photo, the veil colour: the copy always reads on the section tone, never on the bare picture.'
		},
		density: densityMeta,
		...backdropLeverMeta
	},
	derive: (p: Params) => {
		const beside = (p.layout === 'side' || p.layout === 'covers') && p.position !== 'center';
		return {
			textCols: p.layout === 'side' ? (p.media === 'product' ? 6 : 7) : 6,
			mediaSide: beside ? (p.position === 'end' ? 'start' : 'end') : 'none'
		};
	},
	rules: [
		{
			id: 'photo-behind',
			text: 'Copy laid over media needs a quiet picture: a photo, never a product mock or a pattern',
			test: (p) => !overPhoto(p) || p.media === 'photo'
		},
		{
			id: 'screenshot-product',
			text: 'A screenshot is the product (canonical: product)',
			test: (p) => p.layout !== 'screenshot' || p.media === 'product'
		},
		{
			id: 'veil-canonical',
			text: 'Only a photo behind the copy takes a veil (canonical: gradient)',
			test: (p) => overPhoto(p) || p.veil === 'gradient'
		},
		{
			id: 'bottom-photo',
			text: 'Only copy over a photo sits at the bottom; beside media it is centred vertically',
			test: (p) => overPhoto(p) || p.position !== 'bottom'
		},
		{
			id: 'screenshot-above',
			text: 'A screenshot runs out of the bottom edge, so the pitch sits above it: start or centre',
			test: (p) => p.layout !== 'screenshot' || p.position === 'start' || p.position === 'center'
		},
		{
			id: 'centre-even',
			text: 'Centred copy sits in the middle of the picture: a gradient has no side to fade from',
			test: (p) => !overPhoto(p) || p.position !== 'center' || p.veil !== 'gradient'
		},
		{
			id: 'brand-even',
			text: 'A brand veil is a colour wash: an even one keeps the photo a texture instead of a muddy fade',
			test: (p) => !overPhoto(p) || p.tone !== 'brand' || p.veil === 'solid'
		},
		{
			id: 'framed-padding',
			text: 'A framed photo pads itself, so the section around it is never comfortable',
			test: (p) => p.layout !== 'contained' || p.density !== 'comfortable'
		},
		{
			id: 'compact-h3',
			text: 'Compact padding over a photo pairs with an H3 heading',
			test: (p) => !overPhoto(p) || p.density !== 'compact' || p.headline === 'h3'
		},
		{
			id: 'h2-room',
			text: 'Beside a product mock the pitch keeps 6 columns of the card: an H3 fits it',
			test: (p) => p.headline !== 'h2' || Number(p.textCols) >= 7 || p.layout !== 'side'
		},
		{
			id: 'brand-pattern',
			text: 'A brand surface already carries the primary colour: its media is a photo or product, not the primary pattern',
			test: (p) => p.tone !== 'brand' || p.media !== 'pattern'
		},
		{
			id: 'backdrop-photo',
			text: 'A photo fills the section or its frame: no backdrop behind it',
			test: (p) => !overPhoto(p) || p.backdrop === 'none'
		},
		...backdropRules
	],
	aliases: {
		// The old photo call to action: full bleed or framed, over a veiled photograph.
		'cta-image': (p: Params) => ({
			layout: p.container === 'framed' ? 'contained' : 'background',
			media: 'photo',
			veil: p.veil === 'solid' || p.position === 'center' ? 'solid' : 'gradient',
			position: p.position ?? 'start',
			buttons: p.input ? 'email' : (p.buttons ?? 2),
			headline: p.headline ?? 'h2',
			tone: p.tone === 'tint' ? 'plain' : (p.tone ?? 'inverse'),
			density: p.density ?? 'normal',
			backdrop: 'none',
			fade: 'center'
		})
	}
};

export const sectionTypes = [ctaBand, ctaSplit];
