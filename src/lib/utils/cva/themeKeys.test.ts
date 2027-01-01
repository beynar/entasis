// `set<Component>Theme` writes a context the component reads under the same name. Thirteen of
// them once wrote `segmented-control` where the component read `segmentedControl`: the setter was
// accepted and did nothing, like the documented name under `<Theme components>`.
import { expect, test } from 'vitest';

const sources = import.meta.glob<string>('../../components/**/*.theme.ts', {
	query: '?raw',
	import: 'default',
	eager: true
});

const keys = (source: string, call: string) =>
	[...source.matchAll(new RegExp(`\\b${call}(?:<[^>]*>)?\\(\\s*'([^']+)'`, 'g'))].map((m) => m[1]!);

test('every theme setter writes the name its component reads', () => {
	const setters = Object.entries(sources).flatMap(([file, source]) =>
		keys(source, 'setComponentTheme').map((key) => ({
			file,
			key,
			read: keys(source, 'useComponentTheme').includes(key)
		}))
	);
	expect(setters.length).toBeGreaterThan(80);
	expect(setters.filter((setter) => !setter.read)).toEqual([]);
});
