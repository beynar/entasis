const RUNS_CODE: ReadonlySet<string> = new Set(['javascript:', 'vbscript:']);
const DATA_DOCUMENT = /^[^,;]*(?:html|xml)/i;

export const safeHref = (href: unknown): string | undefined => {
	if (typeof href !== 'string') return undefined;
	try {
		const { protocol, pathname } = new URL(href, 'https://probe.invalid/');
		if (RUNS_CODE.has(protocol)) return undefined;
		return protocol === 'data:' && DATA_DOCUMENT.test(pathname) ? undefined : href;
	} catch {
		return href;
	}
};

/** Whether an anchor `target` opens outside the current browsing context (e.g. `_blank`, named window). */
export const targetOpensElsewhere = (target: string | null | undefined): boolean => {
	const value = target?.trim().toLowerCase();
	return Boolean(value && value !== '_self');
};

/**
 * Whether a click on a link leaves the current page untouched — because the click was already
 * cancelled, used a non-primary button or modifier (Cmd/Ctrl/Shift/Alt), targets another browsing
 * context (`_blank`, named window), or downloads the resource.
 */
export const linkClickStaysOnPage = (
	event: MouseEvent,
	options?: { target?: string; allowDefaultPrevented?: boolean }
): boolean => {
	if (!options?.allowDefaultPrevented && event.defaultPrevented) return true;
	if (event.button !== 0) return true;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return true;
	const anchor =
		event.currentTarget instanceof HTMLAnchorElement
			? event.currentTarget
			: event.target instanceof Element
				? event.target.closest('a[href]')
				: null;
	const target =
		options?.target ?? (anchor instanceof HTMLAnchorElement ? anchor.target : undefined);
	if (targetOpensElsewhere(target)) return true;
	if (anchor instanceof HTMLAnchorElement && anchor.hasAttribute('download')) return true;
	return false;
};
