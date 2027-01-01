import type { BackgroundProps } from './src/lib/components/Background/background.props.js';
import type { FormInputs } from './src/lib/components/Form/Form/form.js';
import type { ThemeDesignTokenMap } from './src/lib/components/Theme/theme.designTokens.js';
import font from '@svelte-plugin/font';
import tailwindcss from '@tailwindcss/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import type { BrowserCommandContext } from 'vitest/node';
import { entasisPropsDocs } from './tooling/props-docs/plugin.js';
import { sourceImports } from './tooling/source-imports/plugin.js';
import { entasisStructureDocs } from './tooling/structure-docs/plugin.js';
import { componentAliases } from './src/lib/generated/componentAliases.js';
import { svelteOptions } from './svelte.options.js';

// The config is typechecked without Node's types, so the environment is read structurally.
const env =
	(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

// Test file kinds. jsdom has no layout, so focus order, tabbability, positioning and real pointer
// or keyboard input are tested in `*.browser.test.ts` files, which run in Chromium and WebKit.
const browserTests = 'src/**/*.browser.{test,spec}.{js,ts}';
const componentTests = 'src/**/*.svelte.{test,spec}.{js,ts}';
// Benchmarks run only through `npm run bench` (Chromium); see src/benchmarks/fixture.ts.
const benchmarks = 'src/benchmarks/**/*.bench.ts';

// The docs dev server and build never use the browser provider, so only Vitest (modes test,
// benchmark and baseline) imports it; loading it costs about a second.
const browserProvider = async (mode: string) =>
	mode === 'development' || mode === 'production'
		? undefined
		: (await import('@vitest/browser-playwright')).playwright();

const browserMode = (
	provider: Awaited<ReturnType<typeof browserProvider>>,
	...browsers: ('chromium' | 'webkit')[]
) => ({
	enabled: true,
	provider,
	headless: true,
	// A fixed viewport keeps positioning assertions identical on every machine.
	viewport: { width: 1280, height: 800 },
	// Failure screenshots would land in __screenshots__ next to the test file.
	screenshotFailures: false,
	instances: browsers.map((browser) => ({ browser }))
});

export default defineConfig(async ({ mode }) => ({
	plugins: [
		font({
			autoDetect: false,
			fonts: [
				{
					family: 'Fira Mono',
					cssVariable: '--font-mono'
				},
				{
					family: 'Noto Sans',
					cssVariable: '--font-sans'
				},
				{
					family: 'Playfair Display',
					cssVariable: '--font-serif'
				},
				// The editorial display serif the generative blocks' Serif kit sets headings in.
				{ family: 'Instrument Serif', cssVariable: '--font-display' },
				// The classic book serif of the Classic display kit (travel and hospitality pages).
				{ family: 'Cormorant Garamond', cssVariable: '--font-classic' },
				// The fonts the brand theme presets name (`themeBrandPresets`): loaded under their own
				// variables, so they reach the page only through a preset's font stack.
				{ family: 'Inter', cssVariable: '--font-inter' },
				{ family: 'Geist', cssVariable: '--font-geist' },
				{ family: 'Geist Mono', cssVariable: '--font-geist-mono' }
			]
		}),
		tailwindcss(),
		sourceImports(),
		sveltekit({
			...svelteOptions,
			adapter: adapter(),
			// SvelteKit 3 dropped the built-in `$lib`; the library keeps it as an alias, which
			// `svelte-package` rewrites to relative paths in `dist`. The public subpaths resolve to
			// source in the docs app.
			alias: { $lib: 'src/lib', ...componentAliases },
			experimental: {
				remoteFunctions: true
			}
		}),
		entasisPropsDocs(),
		entasisStructureDocs()
	],

	optimizeDeps: {
		include: ['@floating-ui/dom', 'edytor/core', 'edytor/collab', 'edytor/export']
	},

	test: {
		// CI only: tests that pass on a retry are listed in the job summary as flaky warnings.
		// Naming reporters drops Vitest's automatic `github-actions` one, so it is listed too.
		reporters: env.GITHUB_ACTIONS
			? ['default', 'github-actions', './tooling/flaky-tests/vitest-reporter.mjs']
			: env.CI
				? ['default', './tooling/flaky-tests/vitest-reporter.mjs']
				: ['default'],
		projects: [
			{
				extends: './vite.config.ts',
				plugins: [svelteTesting()],

				test: {
					name: 'client',
					environment: 'jsdom',
					clearMocks: true,
					include: [componentTests],
					exclude: ['src/lib/server/**', browserTests],
					setupFiles: ['./vitest-setup-client.ts'],
					benchmark: { include: [] }
				}
			},
			{
				extends: './vite.config.ts',

				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: [componentTests, browserTests],
					benchmark: { include: [] }
				}
			},
			{
				extends: './vite.config.ts',

				test: {
					name: 'browser',
					include: [browserTests],
					clearMocks: true,
					// Real engines under a loaded CI runner flake (WebKit dialog/menu focus, JsonEditor,
					// markdown.security). Two retries in CI, reported as flaky; none locally, so a
					// flake still fails where it can be debugged.
					retry: env.CI ? 2 : 0,
					setupFiles: ['./vitest-setup-browser.ts'],
					benchmark: { include: [] },
					browser: {
						...browserMode(await browserProvider(mode), 'chromium', 'webkit'),
						commands: {
							// Produce real server markup on demand. No fixtures in the docs app or
							// dependence on the order in which the test projects run.
							async renderHydrationForm({ project }: BrowserCommandContext) {
								const { renderForm } = await project.import<
									typeof import('./src/lib/testing/hydrationForm.test-helper.js')
								>('/src/lib/testing/hydrationForm.test-helper.ts');
								return renderForm();
							},
							async renderFormEditors({ project }: BrowserCommandContext, inputs: FormInputs) {
								const { renderFormEditors } = await project.import<
									typeof import('./src/lib/components/Form/Form/form.editors.test-helper.js')
								>('/src/lib/components/Form/Form/form.editors.test-helper.ts');
								return renderFormEditors(inputs);
							},
							async renderBackground(
								{ project }: BrowserCommandContext,
								props: BackgroundProps,
								designTokens?: ThemeDesignTokenMap
							) {
								const { renderBackground } = await project.import<
									typeof import('./src/lib/components/Background/background.test-helper.js')
								>('/src/lib/components/Background/background.test-helper.ts');
								return renderBackground(props, designTokens);
							}
						}
					}
				}
			},
			{
				extends: './vite.config.ts',

				test: {
					name: 'benchmarks',
					include: [],
					setupFiles: ['./vitest-setup-browser.ts'],
					benchmark: { include: [benchmarks] },
					// `npm run bench:baseline` (--mode baseline) rewrites the committed baselines.
					provide: { updateBenchmarkBaselines: mode === 'baseline' },
					browser: browserMode(await browserProvider(mode), 'chromium')
				}
			}
		]
	}
}));
