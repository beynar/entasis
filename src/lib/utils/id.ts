const randomSegment = (): string => {
	let s = '';
	while (s.length < 10) s += Math.random().toString(36).slice(2);
	return s.slice(0, 10);
};

export const createId = (prefix?: string): string => {
	const id =
		typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
			? crypto.randomUUID()
			: `${Date.now().toString(36)}-${randomSegment()}`;
	return prefix ? `${prefix}-${id}` : id;
};

export const elementById = (from: Node | null | undefined, id: string): HTMLElement | null => {
	const root = from?.getRootNode?.();
	if (root && 'getElementById' in root) {
		const found = (root as Document | ShadowRoot).getElementById(id);
		if (found) return found;
	}
	return typeof document === 'undefined' ? null : document.getElementById(id);
};
