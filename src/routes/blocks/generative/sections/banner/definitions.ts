import { booleanValues, densityMeta, toneMeta } from '../../engine/levers.js';
import type { SectionType } from '../../engine/types.js';

const contentValues = {
	release: 'Release',
	promo: 'Offer',
	webinar: 'Live session',
	maintenance: 'Maintenance',
	app: 'App'
};

export const bannerBar: SectionType = {
	id: 'banner-bar',
	category: 'banner',
	title: 'Announcement bar',
	description:
		'A full-width bar above or under the navbar: a release, an offer, a live session, a maintenance window or the app, with a badge or faces, a countdown, and a link, a button, a code to copy or an email field.',
	file: 'banner/BannerBar.svelte',
	placement: 'top',
	dims: {
		content: ['release', 'promo', 'webinar', 'maintenance', 'app'],
		layout: ['centered', 'spread'],
		action: ['link', 'button', 'code', 'email'],
		badge: ['none', 'new', 'avatars'],
		countdown: [false, true],
		dismiss: [false, true],
		tone: ['plain', 'muted', 'brand', 'inverse'],
		density: ['compact', 'normal']
	},
	meta: {
		content: { label: 'Content', values: contentValues },
		layout: {
			label: 'Layout',
			values: { centered: 'Centred', spread: 'Spread' },
			hint: 'Centred: the line and its action together in the middle. Spread: the line at the start, the action at the end.'
		},
		action: {
			label: 'Action',
			values: { link: 'Link', button: 'Button', code: 'Promo code', email: 'Email field' },
			hint: 'A code copies to the clipboard; the email field subscribes in place.'
		},
		badge: {
			label: 'Lead',
			values: { none: 'Icon', new: 'New badge', avatars: 'Faces' }
		},
		countdown: {
			label: 'Countdown',
			values: booleanValues,
			hint: 'A live clock to the end of the offer or the start of the session.'
		},
		dismiss: {
			label: 'Dismiss',
			values: booleanValues,
			hint: 'A close button that hides the bar.'
		},
		tone: toneMeta,
		density: densityMeta
	},
	rules: [
		{
			id: 'code-offer',
			text: 'Only an offer has a code to copy',
			test: (p) => p.action !== 'code' || p.content === 'promo'
		},
		{
			id: 'email-reminder',
			text: 'The email field signs you up for something: release notes or a session reminder',
			test: (p) => p.action !== 'email' || p.content === 'release' || p.content === 'webinar'
		},
		{
			id: 'maintenance-quiet',
			text: 'A maintenance notice informs, it does not sell: a link to the status page, no badge, never on brand colour',
			test: (p) =>
				p.content !== 'maintenance' ||
				(p.action === 'link' && p.badge === 'none' && p.tone !== 'brand')
		},
		{
			id: 'countdown-moment',
			text: 'A countdown needs a moment: the end of an offer, the start of a session or a maintenance window',
			test: (p) =>
				!p.countdown ||
				p.content === 'promo' ||
				p.content === 'webinar' ||
				p.content === 'maintenance'
		},
		{
			id: 'countdown-room',
			text: 'A countdown leaves room for a short action: a link, a button or a code, not an email field',
			test: (p) => !p.countdown || p.action !== 'email'
		},
		{
			id: 'faces-people',
			text: 'Faces lead a release (the team behind it) or a session (its speakers)',
			test: (p) => p.badge !== 'avatars' || p.content === 'release' || p.content === 'webinar'
		},
		{
			id: 'faces-room',
			text: 'Faces and a countdown both claim the eye: one or the other',
			test: (p) => p.badge !== 'avatars' || !p.countdown
		},
		{
			id: 'new-fresh',
			text: 'A New badge marks something that just shipped: a release, the app or a session',
			test: (p) => p.badge !== 'new' || p.content !== 'promo'
		},
		{
			id: 'email-spread',
			text: 'An email field needs the end of the bar: spread layout',
			test: (p) => p.action !== 'email' || p.layout === 'spread'
		}
	]
};

export const bannerFloating: SectionType = {
	id: 'banner-floating',
	category: 'banner',
	title: 'Floating notice',
	description:
		'A notice that floats over the top of the page: a card with a picture, an icon, faces or progress toward a reward, or a slim pill, centred or held to one edge, on the raised surface, the opposite scheme or the brand colour.',
	file: 'banner/BannerFloating.svelte',
	placement: 'top',
	dims: {
		shape: ['card', 'pill'],
		position: ['center', 'start', 'end'],
		media: ['icon', 'none', 'avatars', 'progress', 'image'],
		content: ['release', 'promo', 'webinar', 'app'],
		action: ['button', 'link', 'both'],
		fill: ['raised', 'contrast', 'brand'],
		dismiss: [true, false],
		tone: ['plain', 'muted', 'tint', 'inverse'],
		density: ['compact', 'normal']
	},
	meta: {
		shape: { label: 'Shape', values: { card: 'Card', pill: 'Pill' } },
		position: {
			label: 'Position',
			values: { center: 'Centre', start: 'Start', end: 'End' },
			hint: 'A centred card lies in one row; at an edge it stacks like a toast.'
		},
		media: {
			label: 'Media',
			values: {
				icon: 'Icon',
				none: 'None',
				avatars: 'Faces',
				progress: 'Progress',
				image: 'Picture'
			},
			hint: 'Progress: how close the workspace is to the reward.'
		},
		content: {
			label: 'Content',
			values: { release: 'Release', promo: 'Referral', webinar: 'Live session', app: 'App' }
		},
		action: {
			label: 'Action',
			values: { button: 'Button', link: 'Link', both: 'Button + link' }
		},
		fill: {
			label: 'Fill',
			values: { raised: 'Raised', contrast: 'Opposite scheme', brand: 'Brand' },
			hint: 'The notice’s own surface, independent of the band under it.'
		},
		dismiss: { label: 'Dismiss', values: booleanValues },
		tone: toneMeta,
		density: densityMeta
	},
	rules: [
		{
			id: 'pill-slim',
			text: 'A pill holds one line: an icon or faces at most, and a single action',
			test: (p) =>
				p.shape !== 'pill' ||
				((p.media === 'none' || p.media === 'icon' || p.media === 'avatars') && p.action !== 'both')
		},
		{
			id: 'progress-reward',
			text: 'Progress counts toward the referral reward, on a fill where the bar shows: raised or opposite scheme',
			test: (p) => p.media !== 'progress' || (p.content === 'promo' && p.fill !== 'brand')
		},
		{
			id: 'faces-people',
			text: 'Faces belong to a release team or a session’s speakers',
			test: (p) => p.media !== 'avatars' || p.content === 'release' || p.content === 'webinar'
		},
		{
			id: 'contrast-band',
			text: 'The opposite scheme stands out from a light band: on an inverse band it would match it',
			test: (p) => p.fill !== 'contrast' || p.tone !== 'inverse'
		},
		{
			id: 'brand-band',
			text: 'A brand notice needs a neutral band: on a tint the two primaries blur',
			test: (p) => p.fill !== 'brand' || p.tone !== 'tint'
		},
		{
			id: 'raised-tint',
			text: 'On a tint the hairline of a raised notice vanishes: it takes the opposite scheme or the brand colour',
			test: (p) => p.fill !== 'raised' || p.tone !== 'tint'
		}
	]
};

export const sectionTypes = [bannerBar, bannerFloating];
