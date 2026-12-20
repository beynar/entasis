import { isCompositionKey } from './keyboard.js';
export interface TypeaheadOptions<Item> {
	getItems: () => Item[];
	getText: (item: Item) => string;
	getCurrentIndex: () => number;
	onMatch: (index: number, item: Item) => void;
	isItemDisabled?: (item: Item) => boolean;
	timeout?: number;
}

const NON_TEXT = new Set(['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'image']);

export const isTextEntry = (target: EventTarget | null): target is HTMLElement =>
	typeof HTMLElement !== 'undefined' &&
	target instanceof HTMLElement &&
	(target.isContentEditable ||
		target.tagName === 'TEXTAREA' ||
		(target.tagName === 'INPUT' && !NON_TEXT.has((target as HTMLInputElement).type)));

export function createTypeahead<Item>(options: TypeaheadOptions<Item>) {
	let buffer = '';
	let timer: ReturnType<typeof setTimeout> | null = null;

	const reset = () => {
		buffer = '';
		if (timer) clearTimeout(timer);
		timer = null;
	};

	const handleKey = (event: KeyboardEvent): boolean => {
		if (
			isCompositionKey(event) ||
			event.key.length !== 1 ||
			event.ctrlKey ||
			event.metaKey ||
			event.altKey
		)
			return false;
		if (isTextEntry(event.target) || (event.key === ' ' && !buffer)) return false;

		const items = options.getItems();
		if (!items.length) return false;

		if (timer) clearTimeout(timer);
		timer = setTimeout(reset, options.timeout ?? 1000);

		buffer += event.key.toLowerCase();
		const repeated = buffer.length > 1 && [...buffer].every((c) => c === buffer[0]);
		const needle = repeated ? buffer[0] : buffer;
		const cur = options.getCurrentIndex();
		const start = repeated || buffer.length === 1 ? cur + 1 : cur;

		for (let step = 0; step < items.length; step++) {
			const i = (((start + step) % items.length) + items.length) % items.length;
			const item = items[i];
			if (options.isItemDisabled?.(item)) continue;
			if (options.getText(item).trim().toLowerCase().startsWith(needle)) {
				options.onMatch(i, item);
				return true;
			}
		}
		return true;
	};

	return {
		handleKey,
		reset,
		get isTyping() {
			return buffer !== '';
		}
	};
}
