export const focusableSelector =
	'a[href],area[href],button,input:not([type="hidden"]),select,textarea,iframe,object,embed,audio[controls],video[controls],summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';

const isVisibleEnabled = (el: HTMLElement): boolean => {
	if (
		el.matches(':disabled') ||
		el.closest('[inert], [hidden], [aria-hidden="true"]') ||
		el.getClientRects().length === 0
	) {
		return false;
	}
	const v = getComputedStyle(el).visibility;
	return v !== 'hidden' && v !== 'collapse';
};

export const isFocusable = (el: HTMLElement): boolean =>
	el.isConnected && el.matches(focusableSelector) && isVisibleEnabled(el);

export const isTabbable = (el: HTMLElement): boolean => el.tabIndex >= 0 && isVisibleEnabled(el);

/** Whether the focus on `target` shows a ring. Where the browser cannot tell, every focus does. */
export const isFocusVisible = (target: EventTarget | null): boolean => {
	if (!(target instanceof Element)) return false;
	try {
		return target.matches(':focus-visible');
	} catch {
		return true;
	}
};

export function getDeepActiveElement(root: Document | ShadowRoot = document): Element | null {
	let active: Element | null = root.activeElement;
	while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
	return active;
}

/**
 * Whether focus may follow an item that moved: it was lost with it, or is still on one of its kind.
 * Focus somebody has put elsewhere, in a field or on a button, stays there.
 */
export function canMoveFocus(items: string): boolean {
	const active = getDeepActiveElement();
	return !active || active === document.body || active.closest(items) !== null;
}

export function composedContains(container: Node, node: Node | null): boolean {
	for (let cur: Node | null = node; cur; cur = cur.parentNode ?? (cur as ShadowRoot).host ?? null) {
		if (cur === container) return true;
	}
	return false;
}

export const isWebKit = (): boolean =>
	typeof navigator !== 'undefined' && /Apple/i.test(navigator.vendor ?? '');

const TEXT_INPUT_TYPES = new Set([
	'text',
	'search',
	'email',
	'url',
	'tel',
	'password',
	'number',
	''
]);

export function isTextField(el: Element | null): el is HTMLElement {
	if (!(el instanceof HTMLElement)) return false;
	if (el instanceof HTMLTextAreaElement) return true;
	if (el instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(el.type);
	return (
		el.isContentEditable === true || el.matches('[contenteditable]:not([contenteditable="false"])')
	);
}

export function getTabbableElements(node: HTMLElement): HTMLElement[] {
	const visible = Array.from(node.querySelectorAll<HTMLElement>(focusableSelector)).filter(
		isTabbable
	);
	const radios = new Map<HTMLFormElement | null, Map<string, HTMLInputElement>>();
	for (const el of visible) {
		if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) continue;
		let grp = radios.get(el.form);
		if (!grp) radios.set(el.form, (grp = new Map()));
		if (!grp.has(el.name) || el.checked) grp.set(el.name, el);
	}
	const elements = visible.filter(
		(el) =>
			!(el instanceof HTMLInputElement) ||
			el.type !== 'radio' ||
			!el.name ||
			radios.get(el.form)?.get(el.name) === el
	);
	return [
		...elements.filter((el) => el.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex),
		...elements.filter((el) => el.tabIndex === 0)
	];
}

export const getFirstTabbable = (node: HTMLElement) => getTabbableElements(node)[0] ?? null;

export function resolveInitialFocus(node: HTMLElement): HTMLElement {
	const explicit = node.querySelector<HTMLElement>('[autofocus], [data-autofocus]');
	if (explicit && isTabbable(explicit)) return explicit;
	const tabbable = getTabbableElements(node);
	return tabbable.find((el) => !el.closest('[data-autofocus-skip]')) ?? tabbable[0] ?? node;
}

export function getTabbableAfter(
	reference: HTMLElement,
	{
		exclude,
		boundary = reference.ownerDocument.body
	}: { exclude?: HTMLElement | null; boundary?: HTMLElement | null } = {}
): HTMLElement | null {
	if (!boundary) return null;
	let next: HTMLElement | null = null;
	for (const el of getTabbableElements(boundary)) {
		if (exclude && composedContains(exclude, el)) continue;
		const pos = reference.compareDocumentPosition(el);
		if (pos & Node.DOCUMENT_POSITION_CONTAINED_BY || !(pos & Node.DOCUMENT_POSITION_FOLLOWING)) {
			continue;
		}
		if (!next || next.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) next = el;
	}
	return next;
}
