// What a component keeps in localStorage between visits, with the version it was written in.
export const STORAGE_VERSION = 1;

/** What was stored under `key`; null when nothing readable of this version is there. */
export const readStoredState = (key: string): Record<string, unknown> | null => {
	try {
		// The property itself throws where storage is blocked, and there is no window on a server.
		const stored: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null');
		return typeof stored === 'object' &&
			stored !== null &&
			(stored as Record<string, unknown>).version === STORAGE_VERSION
			? (stored as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
};

/** Whether the state could be stored: storage may be blocked or full. */
export const writeStoredState = (key: string, state: object): boolean => {
	try {
		window.localStorage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, ...state }));
		return true;
	} catch {
		return false;
	}
};

/** A value written inside an inline script: nothing in it can close the script. */
export const serializeForInlineScript = (value: unknown): string =>
	JSON.stringify(value)
		.replace(/</g, '\\u003c')
		.replace(/\u2028/g, '\\u2028')
		.replace(/\u2029/g, '\\u2029');
