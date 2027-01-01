import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import manifest from '../../package.json' with { type: 'json' };

const root = fileURLToPath(new URL('../../', import.meta.url));

/**
 * The `#` imports of package.json name built files, the only ones an app has. Here, where the docs
 * and the tests compile the library itself, they go to the source of the same files, by the same
 * conditions.
 *
 * `default` is an object there, and has to stay one: svelte-package takes an entry whose `default`
 * is a path for an alias, and writes that one path in place of the `#` import.
 */
export const sourceImports = (): Plugin => ({
	name: 'entasis-source-imports',
	enforce: 'pre',
	resolveId(id) {
		if (!Object.hasOwn(manifest.imports, id)) return;
		const target = manifest.imports[id as keyof typeof manifest.imports];
		const built = this.environment.config.resolve.conditions.includes('browser')
			? target.browser
			: target.default.default;
		return root + built.replace('./dist/', 'src/lib/').replace(/\.js$/, '.ts');
	}
});
