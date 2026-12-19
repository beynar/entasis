import { describe, expect, it } from 'vitest';
import { compileThemeDesignTokens } from './theme.designTokens.js';

const compile = (tokens: Record<string, unknown>) =>
	compileThemeDesignTokens({
		designTokens: { light: tokens } as never,
		attribute: 'data-theme',
		value: { light: 'light' }
	});

describe('state role design tokens', () => {
	it('pins the focus ring on a role without touching the current role', () => {
		const css = compile({ focusColor: 'primary' });
		expect(css).toBe('html[data-theme="light"]{--color-focus:var(--color-primary);}');
		// `focusColor` moves rings only. The chrome around them keeps whatever `--color` it had,
		// which is the whole reason the state roles are separate from `defaultColor`.
		expect(css).not.toMatch(/--color:|--color-contrast:/);
	});

	it('emits the whole selected kit so a soft and a solid selection stay legible', () => {
		expect(compile({ selectedColor: 'primary' })).toBe(
			'html[data-theme="light"]{' +
				'--color-selected:var(--color-primary);' +
				'--color-selected-contrast:var(--color-primary-contrast);' +
				'--color-selected-muted-readable:var(--color-primary-muted-readable);' +
				'--color-selected-readable:var(--color-primary-readable);' +
				'}'
		);
		// The soft fill has no variable of its own: `bg-selected-muted` composites
		// `--color-selected` at `--state-selected-opacity`, so a pinned role tints whatever
		// surface the selection lands on instead of an opaque tint of the base surface.
		expect(compile({ selectedColor: 'primary' })).not.toContain('--color-selected-muted:');
	});

	it('emits the transient pair one variable each', () => {
		expect(compile({ hoverColor: 'info', pressedColor: 'danger' })).toBe(
			'html[data-theme="light"]{--color-hover:var(--color-info);--color-pressed:var(--color-danger);}'
		);
	});

	it('emits nothing for a theme that pins no state role', () => {
		// The variables must stay undeclared, because every use site falls back to the current
		// role: declaring them empty here would break that fallback everywhere at once.
		expect(compile({ radius: 'small' })).not.toMatch(
			/--color-focus|--color-selected|--color-hover|--color-pressed/
		);
	});

	it('throws on a role outside the kit, naming the token that carried it', () => {
		for (const token of ['focusColor', 'selectedColor', 'hoverColor', 'pressedColor'])
			expect(() => compile({ [token]: 'accent' })).toThrow(`Unknown ${token} "accent".`);
		expect(() => compile({ defaultColor: 'accent' })).toThrow('Unknown defaultColor "accent".');
	});
});

describe('drawerInset', () => {
	it('emits a spacing step, or 0px for none, and rejects a step off the scale', () => {
		expect(compile({ drawerInset: 'md' })).toBe(
			'html[data-theme="light"]{--drawer-inset:var(--space-md);}'
		);
		expect(compile({ drawerInset: 'layout-sm' })).toBe(
			'html[data-theme="light"]{--drawer-inset:var(--layout-space-sm);}'
		);
		expect(compile({ drawerInset: 'none' })).toBe('html[data-theme="light"]{--drawer-inset:0px;}');
		expect(() => compile({ drawerInset: 'huge' })).toThrow('Unknown drawerInset "huge".');
	});
});

describe('radius', () => {
	it('lets controls follow a round factor while surface steps stop at large', () => {
		const css = compile({ radius: 2.25 });
		// `md` (controls) takes the full factor, so a round theme still pills its buttons.
		expect(css).toContain('--radius-md:1.125rem;');
		// `lg` and up stop at ×1.5: a panel rounder than that reads as a pill.
		expect(css).toContain('--radius-lg:1.125rem;');
		expect(css).toContain('--radius-xl:1.5rem;');
		expect(compile({ radius: 'large' })).toContain('--radius-xl:1.5rem;');
		expect(compile({ radius: 'small' })).toContain('--radius-xl:0.75rem;');
	});
});

describe('colors, fonts and variables', () => {
	it('mixes a seed role in CSS and keeps pinned steps exact', () => {
		const css = compile({
			colors: {
				surface: '#ffffff',
				primary: '#056dff',
				neutral: { base: '#171717', muted: '#e5e5e5', readable: '#171717' }
			}
		});
		expect(css).toContain('--color-surface:#ffffff;');
		expect(css).toContain('--color-primary:#056dff;');
		expect(css).toContain('--color-primary-dark:color-mix(in oklab, #056dff 85%, black);');
		// White clears 4.5:1 on this blue, so it is the on-colour text.
		expect(css).toContain('--color-primary-contrast:#ffffff;');
		expect(css).toContain('--color-neutral-muted:#e5e5e5;');
		expect(css).toContain('--color-neutral-muted-readable:#171717;');
	});

	it('picks black text on a light seed and leans readable text toward the scheme', () => {
		expect(compile({ colors: { warning: '#ffb800' } })).toContain(
			'--color-warning-contrast:#000000;'
		);
		const dark = compileThemeDesignTokens({
			designTokens: { dark: { colors: { info: '#0072f5' } } },
			attribute: 'data-theme'
		});
		expect(dark).toContain('--color-info-readable:color-mix(in oklab, #0072f5 80%, white);');
	});

	it('writes state opacities and refuses one outside 0 to 1', () => {
		expect(compile({ colors: { hoverOpacity: 0.05 } })).toContain('--state-hover-opacity:0.05;');
		expect(() => compile({ colors: { selectedOpacity: 2 } })).toThrow(/between 0 and 1/);
	});

	it('writes font stacks and custom properties last, so they win over the scales', () => {
		const css = compile({
			typeScale: 'compact',
			fonts: { sans: 'Geist, sans-serif' },
			variables: { '--text-sm': '0.8125rem' }
		});
		expect(css).toContain('--font-sans:Geist, sans-serif;');
		expect(css.lastIndexOf('--text-sm:')).toBe(css.indexOf('--text-sm:0.8125rem'));
		expect(() => compile({ variables: { color: 'red' } })).toThrow(/custom property/);
	});
});

describe('component tokens', () => {
	it('write each token to the custom property its component reads', () => {
		const css = compile({
			components: {
				button: { radius: '9999px', neutralFill: '#056dff' },
				table: { headerFill: '#f7f7f7' },
				text: { smoothing: 'antialiased' }
			}
		});
		expect(css).toContain('--button-radius:9999px;');
		expect(css).toContain('--button-neutral-fill:#056dff;');
		expect(css).toContain('--table-header-fill:#f7f7f7;');
		// Firefox on macOS gets its own smoothing property alongside WebKit's.
		expect(css).toContain('--font-smoothing:antialiased;--font-smoothing-moz:grayscale;');
	});

	it('refuses a group or a token it does not know, naming it', () => {
		expect(() => compile({ components: { buton: { radius: '0' } } })).toThrow(/"buton"/);
		expect(() => compile({ components: { button: { radious: '0' } } })).toThrow(/"button.radious"/);
	});

	it('lets raw variables win over component tokens', () => {
		const css = compile({
			components: { button: { radius: '4px' } },
			variables: { '--button-radius': '8px' }
		});
		expect(css.lastIndexOf('--button-radius:')).toBe(css.indexOf('--button-radius:8px'));
	});
});

describe('defaultDensity', () => {
	it.each([
		['small', 'compact'],
		[0.65, 'compact'],
		[0.9, 'compact'],
		[0.95, 'normal'],
		['normal', 'normal'],
		[1.05, 'normal'],
		[1.1, 'comfortable'],
		[1.35, 'comfortable'],
		['large', 'comfortable']
	])('derives density from spacing %s', (spacing, density) => {
		expect(compile({ spacing })).toContain(`--default-density:${density};`);
	});

	it('honors an explicit theme override without changing the base spacing', () => {
		for (const defaultDensity of ['compact', 'normal', 'comfortable']) {
			expect(compile({ defaultDensity })).toBe(
				`html[data-theme="light"]{--default-density:${defaultDensity};}`
			);
		}
		expect(compile({ spacingScale: { md: 2.25 } })).not.toContain('--default-density');
		const css = compile({ spacing: 'large', defaultDensity: 'compact' });
		expect(css).toContain('--default-density:compact;');
		expect(css).toContain('--spacing:0.3rem;');
		expect(() => compile({ defaultDensity: 'large' })).toThrow('Unknown defaultDensity "large".');
	});
});

it('publishes the shared PageShell width and inline gutter', () => {
	const css = compile({
		components: { pageShell: { maxWidth: '97.5rem', gutter: 'clamp(1rem, 3vw, 3rem)' } }
	});
	expect(css).toContain('--page-shell-max-width:97.5rem;');
	expect(css).toContain('--page-shell-gutter:clamp(1rem, 3vw, 3rem);');
});
