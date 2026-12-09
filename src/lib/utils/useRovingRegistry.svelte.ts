/* eslint-disable svelte/prefer-svelte-reactivity -- DOM node registry is non-reactive. */

export type RovingRestoreVersion = {
	bump: () => number;
	isCurrent: (version: number) => boolean;
};

export const createRovingRestoreVersion = (): RovingRestoreVersion => {
	let value = 0;
	return { bump: () => ++value, isCurrent: (v) => v === value };
};

export type RovingRegistryOptions<Key> = {
	version?: RovingRestoreVersion;
	multiple?: boolean;
	onRelease?: (key: Key) => void;
	releaseWhen?: 'focused' | 'always';
	restoreTarget: (key: Key | undefined) => Key | null | undefined;
	onRestore?: (key: Key) => void;
};

export const useRovingRegistry = <Key>(options: RovingRegistryOptions<Key>) => {
	const version = options.version ?? createRovingRestoreVersion();
	const nodes = new Map<Key, Set<HTMLElement>>();
	const nodeFor = (key: Key) => nodes.get(key)?.values().next().value;

	return {
		register(key: Key, node: HTMLElement): () => void {
			const set = nodes.get(key) ?? new Set<HTMLElement>();
			if (!options.multiple) set.clear();
			set.add(node);
			nodes.set(key, set);
			return () => {
				if (
					options.releaseWhen !== 'focused' ||
					(typeof document !== 'undefined' && document.activeElement === node)
				) {
					options.onRelease?.(key);
				}
				set.delete(node);
				if (!set.size && (options.multiple || nodes.get(key) === set)) nodes.delete(key);
			};
		},
		get: (key: Key): HTMLElement | undefined => nodeFor(key),
		has: (key: Key): boolean => nodes.has(key),
		clear: () => nodes.clear(),
		schedule(key?: Key): void {
			const scheduled = version.bump();
			queueMicrotask(() => {
				if (!version.isCurrent(scheduled)) return;
				const target = options.restoreTarget(key);
				if (target == null) return;
				const el = nodeFor(target);
				if (!el) return;
				options.onRestore?.(target);
				el.focus();
			});
		}
	};
};

export type RovingRegistry<Key> = ReturnType<typeof useRovingRegistry<Key>>;

export const clampRovingKey = <Key>(
	previous: readonly Key[],
	key: Key,
	next: readonly Key[]
): Key | undefined => next[Math.min(Math.max(0, previous.indexOf(key)), next.length - 1)];
