import { createChoiceTool, type WebMCPChoiceSource } from './webmcp.choices.js';

export type WebMCPLink = {
	key?: unknown;
	href: string | undefined;
	label: unknown;
	description?: unknown;
	disabled?: boolean;
	target?: string;
	surface?: string;
	exposedTo?: string[];
};

const navigateTool = createChoiceTool({
	name: 'navigate',
	consequentialName: 'navigate_consequential',
	title: 'Go to a page',
	description: 'Goes to another page of this site, as following one of its links would.',
	consequentialDescription:
		'Goes to another page of this site, which the user may need to confirm.',
	param: 'to',
	doneStatus: 'navigating',
	limit: 300
});

export function siteAddress(href: string | undefined, target?: string): string | null {
	if (!href || (target && target !== '_self')) return null;
	try {
		const url = new URL(href, location.href);
		if (url.origin !== location.origin || url.pathname.startsWith('//')) return null;
		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return null;
	}
}

export function followLink(href: string): void {
	const a = document.createElement('a');
	a.href = href;
	a.hidden = true;
	document.body.append(a);
	a.click();
	a.remove();
}

export function contributeLinks(links: () => WebMCPLink[]): WebMCPChoiceSource {
	return navigateTool.contribute(() =>
		links().flatMap(({ key, href, label, description, disabled, target, surface, exposedTo }) => {
			const to = disabled ? null : siteAddress(href, target);
			return !to || typeof label !== 'string'
				? []
				: [
						{
							key: key ?? to,
							id: to,
							label,
							description: typeof description === 'string' ? description : undefined,
							surface,
							exposedTo,
							run: () => followLink(to)
						}
					];
		})
	);
}
