import { describe, expect, it } from 'vitest';
import { compileThemeDesignTokens } from './theme.designTokens.js';
import { themeBrandPresetNames, themeBrandPresets } from './theme.brandPresets.js';

describe('brand presets', () => {
	it.each(themeBrandPresetNames)('%s compiles for both schemes', (name) => {
		const { light, dark } = themeBrandPresets[name];
		const css = compileThemeDesignTokens({
			designTokens: { light, dark },
			attribute: 'data-theme'
		});
		for (const scheme of ['light', 'dark']) {
			const block = css.split('\n').find((rule) => rule.startsWith(`html[data-theme="${scheme}"]`));
			// Every look sets the whole surface ladder, every role and its own sans stack.
			for (const variable of [
				'--color-surface:',
				'--color-surface-canvas:',
				'--color-surface-raised:',
				'--color-surface-floating:',
				'--color-neutral-muted:',
				'--color-primary:',
				'--color-danger-readable:',
				'--font-sans:',
				'--text-sm:',
				'--control-height-md:'
			]) {
				expect(block, `${name} ${scheme} ${variable}`).toContain(variable);
			}
		}
	});
});
