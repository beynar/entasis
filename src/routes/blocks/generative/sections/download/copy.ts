import type { Snippet } from 'svelte';
import { appleLogoIconFill } from 'entasis/icons/appleLogo';
import { deviceMobileIcon } from 'entasis/icons/deviceMobile';
import { linuxLogoIconFill } from 'entasis/icons/linuxLogo';
import { windowsLogoIconFill } from 'entasis/icons/windowsLogo';

export interface Platform {
	id: string;
	name: string;
	icon: Snippet;
	file: string;
	size: string;
	requirement: string;
	cta: string;
	/** Other builds of the same platform, offered as quiet links. */
	alternates: string[];
	command: { manager: string; line: string };
}

export const release = { version: '3.0.2', date: 'Nov 18, 2026' };

export const platforms: Platform[] = [
	{
		id: 'mac',
		name: 'macOS',
		icon: appleLogoIconFill,
		file: 'Meridian-3.0.2-universal.dmg',
		size: '142 MB',
		requirement: 'macOS 13 or later · Apple silicon and Intel',
		cta: 'Download for Mac',
		alternates: ['Intel only', 'Homebrew'],
		command: { manager: 'Homebrew', line: 'brew install --cask meridian' }
	},
	{
		id: 'windows',
		name: 'Windows',
		icon: windowsLogoIconFill,
		file: 'Meridian-Setup-3.0.2.exe',
		size: '128 MB',
		requirement: 'Windows 10 (21H2) or later · x64 and ARM64',
		cta: 'Download for Windows',
		alternates: ['ARM64', 'MSI for IT'],
		command: { manager: 'winget', line: 'winget install Meridian.Meridian' }
	},
	{
		id: 'linux',
		name: 'Linux',
		icon: linuxLogoIconFill,
		file: 'meridian_3.0.2_amd64.deb',
		size: '118 MB',
		requirement: 'Ubuntu 22.04, Fedora 39 or later · x64',
		cta: 'Download for Linux',
		alternates: ['.rpm', 'AppImage'],
		command: { manager: 'Shell', line: 'curl -fsSL https://get.meridian.app | sh' }
	},
	{
		id: 'mobile',
		name: 'iOS & Android',
		icon: deviceMobileIcon,
		file: 'App Store · Google Play',
		size: '38 MB',
		requirement: 'iOS 16 or Android 11 and later',
		cta: 'Get the mobile app',
		alternates: ['App Store', 'Google Play'],
		command: { manager: 'Shell', line: 'curl -fsSL https://get.meridian.app | sh' }
	}
];

export const previousVersions = [
	{ version: '3.0.1', date: 'Nov 4, 2026' },
	{ version: '3.0.0', date: 'Oct 21, 2026' },
	{ version: '2.9.4', date: 'Sep 30, 2026' }
];

export const platformsHeader = {
	eyebrow: `Version ${release.version}`,
	title: 'Meridian, on every desk you work from.',
	body: 'Native apps that open in a blink, work offline and sync the moment you are back. Free with every plan.'
};

export const appHeader = {
	mobile: {
		eyebrow: 'Meridian for mobile',
		title: 'The plan in your pocket.',
		body: 'Check the digest on the way in, approve a decision between meetings, and move a date without opening a laptop.'
	},
	cli: {
		eyebrow: 'Meridian CLI',
		title: 'Plan from the terminal.',
		body: 'Create projects, move milestones and sync your repos without leaving the shell. Scriptable, and friendly to CI.'
	}
};

export const appSteps = {
	mobile: [
		{ title: 'Download the app', body: 'From the App Store or Google Play.' },
		{ title: 'Sign in once', body: 'Use your work email; SSO carries over.' },
		{ title: 'Turn on the digest', body: 'One calm summary a day, nothing more.' }
	],
	cli: [
		{ title: 'Install', body: 'npm i -g @meridian/cli' },
		{ title: 'Authenticate', body: 'meridian login' },
		{ title: 'Sync a repo', body: 'meridian sync --repo .' }
	]
};

export const packageManagers = [
	{ id: 'npm', line: 'npm install -g @meridian/cli' },
	{ id: 'pnpm', line: 'pnpm add -g @meridian/cli' },
	{ id: 'yarn', line: 'yarn global add @meridian/cli' },
	{ id: 'brew', line: 'brew install meridian' }
];

export const terminalSession = [
	{ kind: 'command', text: 'meridian init' },
	{ kind: 'ok', text: 'Signed in as maya@northwind.com' },
	{ kind: 'ok', text: 'Linked workspace northwind' },
	{ kind: 'command', text: 'meridian milestones --project q3-launch' },
	{ kind: 'row', text: 'Public beta     May 12   on track   92%' },
	{ kind: 'row', text: 'Billing v2      Jun 3    at risk    64%' },
	{ kind: 'row', text: 'Mobile app      Jul 21   on track   38%' },
	{ kind: 'command', text: 'meridian move "Billing v2" --to jun-10' },
	{ kind: 'ok', text: 'Moved Billing v2 · 2 dependents re-dated' }
] as const;

export const phoneScreens = {
	today: [
		{ title: 'Public beta', meta: 'May 12 · Maya', status: 'On track', color: 'success' as const },
		{ title: 'Billing v2', meta: 'Jun 3 · Ravi', status: 'At risk', color: 'warning' as const },
		{ title: 'SSO rollout', meta: 'Jul 2 · Theo', status: 'On track', color: 'success' as const }
	],
	digest: [
		{ title: 'Billing v2 moved', body: 'Jun 3 → Jun 10, 2 dependents re-dated.' },
		{ title: 'Decision recorded', body: 'Ship the beta without SSO.' },
		{ title: 'Review on Friday', body: 'Q3 roadmap with 12 people.' }
	]
};
