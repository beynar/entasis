export const AGENT_OFF_ATTRIBUTE = 'data-webmcp-off';
export const AGENT_OFF_SELECTOR = `[${AGENT_OFF_ATTRIBUTE}]:not([${AGENT_OFF_ATTRIBUTE}="false"])`;

const asElement = (node: Node | null | undefined): Element | null =>
	!node ? null : node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;

export const isAgentOff = (node: Node | null | undefined): boolean =>
	asElement(node)?.closest(AGENT_OFF_SELECTOR) != null;

const DECORATIVE = '[aria-hidden="true"]:not([data-aria-hidden])';
export const isDecorative = (node: Node | null | undefined): boolean =>
	asElement(node)?.closest(DECORATIVE) != null;

export const isReachableNow = (node: Node | null | undefined): boolean =>
	asElement(node)?.closest('[inert], [aria-hidden="true"]') == null;

const SKIPPED = 'script, style, template, [hidden], [aria-hidden="true"]';
const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

function textOf(node: Node, parts: string[], named: boolean) {
	if (node.nodeType === Node.TEXT_NODE) return void parts.push(node.textContent ?? '');
	if (node.nodeType !== Node.ELEMENT_NODE) return;
	const el = node as Element;
	if (el.matches(SKIPPED)) return;
	if (named) {
		if (el instanceof HTMLElement && el.checkVisibility?.() === false) return;
		const label = collapse(el.getAttribute('aria-label') ?? '');
		if (label) return void parts.push(` ${label} `);
		if (el instanceof HTMLImageElement) return void parts.push(` ${el.alt} `);
	}
	for (const child of el.childNodes) textOf(child, parts, named);
}

const collectText = (root: Node, named: boolean) => {
	const parts: string[] = [];
	for (const child of root.childNodes) textOf(child, parts, named);
	return collapse(parts.join(''));
};

export const readableText = (root: Node): string => collectText(root, false);

export function accessibleName(element: Element): string {
	const ids = collapse(element.getAttribute('aria-labelledby') ?? '');
	if (ids) {
		const root = element.getRootNode() as Document | ShadowRoot;
		const named = ids
			.split(' ')
			.map((id) => root.getElementById?.(id))
			.map((el) =>
				el ? collapse(el.getAttribute('aria-label') ?? '') || collectText(el, true) : ''
			)
			.filter(Boolean);
		if (named.length) return named.join(' ');
	}
	return collapse(element.getAttribute('aria-label') ?? '') || collectText(element, true);
}
