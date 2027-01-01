import prettier from 'eslint-config-prettier';
import js from '@eslint/js';
import { includeIgnoreFile } from '@eslint/compat';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-eslint';
import { svelteOptions as svelteConfig } from './svelte.options.js';
const gitignorePath = fileURLToPath(new URL('./.gitignore', import.meta.url));

export default ts.config(
	includeIgnoreFile(gitignorePath),
	{
		ignores: [
			'svelte-pro/**',
			'.playwright-cli/**',
			'.playwright-mcp/**',
			'src/lib/utils/pragmaticDragAndDrop.bundle.js'
		]
	},
	// These fixtures are type-checked in their installed-tarball project, without source aliases.
	{
		ignores: [
			'tooling/component-contract/consumer.svelte',
			'tooling/component-contract/consumer-form-input.ts',
			'tooling/component-contract/consumer-money-input.svelte'
		]
	},
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	prettier,
	...svelte.configs.prettier,
	{
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node
			}
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		ignores: ['eslint.config.js', 'svelte.options.js'],

		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser,
				svelteConfig
			}
		}
	},
	{
		files: ['src/routes/blocks/catalog/**/*.svelte'],
		// Copyable blocks also run outside SvelteKit and cannot import $app/paths.
		rules: { 'svelte/no-navigation-without-resolve': 'off' }
	}
);
