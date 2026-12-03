import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';
import themePlugin from './theme.js';

/**
 * The spacing engine compiled through the theme plugin, the way the Vite plugin does it. Every
 * inset utility takes the semantic scale: `inset-x-sm` once emitted nothing at all, because only
 * the four physical sides were registered.
 */
const themeCss = `
@plugin './theme' {
	name: light;
	default: true;
	colorscheme: light;
	surface: #fafafa;
	neutral: #18181b;
	primary: #5f62ef;
}
@tailwind utilities;
`;

const compileSpacingCss = async (candidates: string[]) => {
	const compiler = await compile(themeCss, {
		base: '/',
		loadModule: async (id) => ({ path: id, base: '/', module: themePlugin })
	});
	return compiler.build(candidates);
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rule = (className: string, property: string, value: string) =>
	new RegExp(`\\.${escape(className)} \\{\\s*${escape(property)}: ${escape(value)};\\s*\\}`);

const insets = [
	['inset', 'inset'],
	['inset-x', 'inset-inline'],
	['inset-y', 'inset-block'],
	['start', 'inset-inline-start'],
	['end', 'inset-inline-end'],
	['top', 'top'],
	['right', 'right'],
	['bottom', 'bottom'],
	['left', 'left']
] as const;

describe('spacing engine insets', () => {
	it('emits every inset utility on the semantic scale', async () => {
		const css = await compileSpacingCss(
			insets.flatMap(([utility]) => [`${utility}-sm`, `${utility}-layout-md`])
		);
		for (const [utility, property] of insets) {
			expect(css).toMatch(rule(`${utility}-sm`, property, 'var(--space-sm)'));
			expect(css).toMatch(rule(`${utility}-layout-md`, property, 'var(--layout-space-md)'));
		}
	});

	it('emits the negative of every inset utility', async () => {
		const css = await compileSpacingCss(insets.map(([utility]) => `-${utility}-xs`));
		for (const [utility, property] of insets) {
			expect(css).toMatch(rule(`-${utility}-xs`, property, 'calc(var(--space-xs) * -1)'));
		}
	});

	it('leaves names off the scale to Tailwind', async () => {
		const css = await compileSpacingCss(['inset-x-huge', 'start-2xl', '-inset-gutter']);
		expect(css).not.toMatch(/inset-x-huge|start-2xl|inset-gutter/);
	});
});
