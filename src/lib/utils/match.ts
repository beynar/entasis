import { createListFilter, type ListFilterOptions } from './listFilter.js';

export type MatchableItem = {
	label?: string | null;
	textValue?: string | null;
	keywords?: readonly string[] | null;
	value?: string | number | null;
};

export type ItemMatcher<Item extends MatchableItem = MatchableItem> = (
	item: Item,
	query: string
) => boolean;

export type ItemMatcherOptions = ListFilterOptions & { mode?: 'contains' | 'startsWith' };

export const getItemSearchTexts = (item: MatchableItem): string[] => {
	const texts: string[] = [];
	const label = item.textValue ?? item.label;
	if (label) texts.push(label);
	for (const kw of item.keywords ?? []) if (kw) texts.push(kw);
	if (item.value != null && item.value !== '') texts.push(String(item.value));
	return texts;
};

export const createItemMatcher = <Item extends MatchableItem = MatchableItem>(
	options: ItemMatcherOptions = {}
): ItemMatcher<Item> => {
	const { mode = 'contains', ...filterOptions } = options;
	const filter = createListFilter(filterOptions);
	return mode === 'startsWith'
		? (item, query) => !query || getItemSearchTexts(item).some((t) => filter.startsWith(t, query))
		: (item, query) => !query || filter.contains(getItemSearchTexts(item).join(' '), query);
};

let defaultMatcher: ItemMatcher | undefined;
export const matchItem: ItemMatcher = (item, query) =>
	(defaultMatcher ??= createItemMatcher())(item, query);
