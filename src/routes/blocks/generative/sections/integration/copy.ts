import type { Snippet } from 'svelte';
import { discordLogoIconFill } from 'entasis/icons/discordLogo';
import { dropboxLogoIconFill } from 'entasis/icons/dropboxLogo';
import { figmaLogoIconFill } from 'entasis/icons/figmaLogo';
import { framerLogoIconFill } from 'entasis/icons/framerLogo';
import { githubLogoIconFill } from 'entasis/icons/githubLogo';
import { gitlabLogoIconFill } from 'entasis/icons/gitlabLogo';
import { googleDriveLogoIconFill } from 'entasis/icons/googleDriveLogo';
import { microsoftTeamsLogoIconFill } from 'entasis/icons/microsoftTeamsLogo';
import { notionLogoIconFill } from 'entasis/icons/notionLogo';
import { sketchLogoIconFill } from 'entasis/icons/sketchLogo';
import { slackLogoIconFill } from 'entasis/icons/slackLogo';
import { webhooksLogoIconFill } from 'entasis/icons/webhooksLogo';

/** The four shelves of the catalogue, in the order the filters list them. */
export const integrationCategories = [
	{ id: 'communication', name: 'Communication' },
	{ id: 'engineering', name: 'Engineering' },
	{ id: 'design', name: 'Design' },
	{ id: 'docs', name: 'Docs & files' }
] as const;

export type IntegrationCategory = (typeof integrationCategories)[number]['id'];

export interface Integration {
	id: string;
	name: string;
	category: IntegrationCategory;
	icon: Snippet;
	body: string;
	/** What the pairing card says Meridian and the tool do together. */
	pairing: string;
}

/**
 * The tools Meridian connects to. Ordered so any prefix mixes the four categories: a section that
 * shows six still reads as a whole stack, not one shelf.
 */
export const integrations: Integration[] = [
	{
		id: 'slack',
		name: 'Slack',
		category: 'communication',
		icon: slackLogoIconFill,
		body: 'Post decisions and the daily digest to the channels that own the work.',
		pairing: 'Decisions land in the channel that owns them, with the context one click away.'
	},
	{
		id: 'github',
		name: 'GitHub',
		category: 'engineering',
		icon: githubLogoIconFill,
		body: 'Link pull requests to milestones; status moves on its own as code merges.',
		pairing: 'Milestones close themselves when the last linked pull request merges.'
	},
	{
		id: 'figma',
		name: 'Figma',
		category: 'design',
		icon: figmaLogoIconFill,
		body: 'Embed live frames in specs, so reviews happen right beside the plan.',
		pairing: 'Live frames sit inside each spec, so a review never leaves the plan.'
	},
	{
		id: 'notion',
		name: 'Notion',
		category: 'docs',
		icon: notionLogoIconFill,
		body: 'Turn a page into a project and keep its decisions linked both ways.',
		pairing: 'A page becomes a project, and its decisions stay linked in both places.'
	},
	{
		id: 'drive',
		name: 'Google Drive',
		category: 'docs',
		icon: googleDriveLogoIconFill,
		body: 'Attach docs and sheets that stay current inside every project.',
		pairing: 'Briefs and sheets stay current inside the projects that rely on them.'
	},
	{
		id: 'teams',
		name: 'Microsoft Teams',
		category: 'communication',
		icon: microsoftTeamsLogoIconFill,
		body: 'Bring roadmap changes into the threads your team already reads.',
		pairing: 'Roadmap changes arrive in the threads your team already reads.'
	},
	{
		id: 'gitlab',
		name: 'GitLab',
		category: 'engineering',
		icon: gitlabLogoIconFill,
		body: 'Sync merge requests and pipelines with every planned release.',
		pairing: 'Pipelines report into the release they belong to, green or red.'
	},
	{
		id: 'framer',
		name: 'Framer',
		category: 'design',
		icon: framerLogoIconFill,
		body: 'Attach prototypes to milestones and keep launch pages in step.',
		pairing: 'Prototypes ride along with their milestone from first draft to launch.'
	},
	{
		id: 'webhooks',
		name: 'Webhooks',
		category: 'engineering',
		icon: webhooksLogoIconFill,
		body: 'Send every change to your own services, signed and retried.',
		pairing: 'Every change reaches your own services, signed and retried for you.'
	},
	{
		id: 'discord',
		name: 'Discord',
		category: 'communication',
		icon: discordLogoIconFill,
		body: 'Share release notes with your community the moment they ship.',
		pairing: 'Release notes reach your community the moment a release ships.'
	},
	{
		id: 'dropbox',
		name: 'Dropbox',
		category: 'docs',
		icon: dropboxLogoIconFill,
		body: 'Keep briefs and assets beside the milestones that need them.',
		pairing: 'Assets sit beside the milestones that need them, never in a lost folder.'
	},
	{
		id: 'sketch',
		name: 'Sketch',
		category: 'design',
		icon: sketchLogoIconFill,
		body: 'Pin artboards to tasks so handoff starts from the latest version.',
		pairing: 'Artboards pin to tasks, so handoff always starts from the latest one.'
	}
];

/** Connected out of the box in the demo, so toggles and buttons show both states. */
export const connectedByDefault = ['slack', 'github'];

export const catalogHeader = {
	eyebrow: 'Integrations',
	title: 'Connect the tools your team already trusts.',
	body: 'Meridian syncs both ways with the apps where work happens, so the plan stays true without anyone copying status by hand.'
};

export const hubHeader = {
	eyebrow: 'Integrations',
	title: 'One plan, wired into every tool.',
	body: 'Meridian sits in the middle of your stack: changes flow in from the tools where work happens and out to the places people read.'
};

export const hubPoints = [
	'Two-way sync, never a nightly import',
	'Set up in minutes with a single sign-in',
	'Scoped permissions per workspace'
];

export const hubStats = [
	{ value: '60+', label: 'integrations' },
	{ value: '2-way', label: 'sync on every one' },
	{ value: '< 5 min', label: 'median setup' }
];

export const requestCopy = {
	title: 'Missing a tool?',
	body: 'Tell us what to connect next. We build the most requested ones first.',
	placeholder: 'Tool name, e.g. Linear',
	action: 'Request',
	thanks: 'Thanks. We read every request and reply when it ships.'
};
