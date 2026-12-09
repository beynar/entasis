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
