// Plain collections in a `.svelte.ts` file, on purpose: nothing reads them reactively.
export const plainMap = <K, V>(entries?: Iterable<readonly [K, V]>): Map<K, V> => new Map(entries);
export const plainSet = <T>(values?: Iterable<T>): Set<T> => new Set(values);
