import type { Snippet } from 'svelte';
import { briefcaseIcon } from 'entasis/icons/briefcase';
import { buildingsIcon } from 'entasis/icons/buildings';
import { chartLineUpIcon } from 'entasis/icons/chartLineUp';
import { codeIcon } from 'entasis/icons/code';
import { kanbanIcon } from 'entasis/icons/kanban';
import { lightningIcon } from 'entasis/icons/lightning';
import { mapTrifoldIcon } from 'entasis/icons/mapTrifold';
import { plugsIcon } from 'entasis/icons/plugs';
import { rocketLaunchIcon } from 'entasis/icons/rocketLaunch';
import { sparkleIcon } from 'entasis/icons/sparkle';
import { squaresFourIcon } from 'entasis/icons/squaresFour';
import { tagIcon } from 'entasis/icons/tag';
import { treeStructureIcon } from 'entasis/icons/treeStructure';
import { userPlusIcon } from 'entasis/icons/userPlus';
import { usersThreeIcon } from 'entasis/icons/usersThree';

export interface MenuEntry {
	title: string;
	body: string;
	icon: Snippet;
}

/** What the menus open: the product's parts and who it is for, in the Meridian voice. */
export const menuGroups: Array<{ value: string; label: string; entries: MenuEntry[] }> = [
	{
		value: 'product',
		label: 'Product',
		entries: [
			{ title: 'Roadmaps', body: 'Plans that move when the work does.', icon: mapTrifoldIcon },
			{
				title: 'Decision log',
				body: 'Why every call was made, linked to the work.',
				icon: treeStructureIcon
			},
			{ title: 'Reporting', body: 'Progress that rolls up from real work.', icon: chartLineUpIcon },
			{ title: 'Integrations', body: 'Two-way sync with the tools you use.', icon: plugsIcon },
			{
				title: 'Automations',
				body: 'Rituals and digests that run themselves.',
				icon: lightningIcon
			},
			{ title: 'Guest access', body: 'Share one project and nothing else.', icon: userPlusIcon }
		]
	},
	{
		value: 'solutions',
		label: 'Solutions',
		entries: [
			{ title: 'Product teams', body: 'Discovery to delivery in one plan.', icon: kanbanIcon },
			{ title: 'Engineering', body: 'Issues and pull requests kept in step.', icon: codeIcon },
			{ title: 'Agencies', body: 'Client-ready roadmaps, no extra deck.', icon: briefcaseIcon },
			{ title: 'Leadership', body: 'One honest view across every team.', icon: buildingsIcon },
			{ title: 'Startups', body: 'Free while you find your rhythm.', icon: rocketLaunchIcon },
			{ title: 'Enterprise', body: 'SSO, audit trail, and data residency.', icon: squaresFourIcon }
		]
	}
];

/** The search bar's section tabs, docs-site style. */
export const docsTabs = ['Overview', 'Roadmaps', 'Decisions', 'Integrations', 'Reporting', 'Admin'];

/** The utility row: the release note on the start side, quiet links on the end. */
export const utilityNote = 'Meridian 3.0 is here: plans that span every team';
export const utilityLinks = ['Docs', 'Status', 'Sign in'];

/** A dock shows each top-level link as an icon; the label is its accessible name and tooltip. */
export const dockIcons: Record<string, Snippet> = {
	Product: squaresFourIcon,
	Solutions: kanbanIcon,
	Pricing: tagIcon,
	Customers: usersThreeIcon,
	Changelog: sparkleIcon
};

/** The floating bar's live line: the studio clock, or the status of the service. */
export const metaCopy = {
	city: 'Lisbon',
	timeZone: 'Europe/Lisbon',
	status: 'All systems normal'
};
