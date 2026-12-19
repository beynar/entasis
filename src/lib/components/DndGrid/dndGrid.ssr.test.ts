// DndGrid server rendering: items are placed by CSS from the layout alone, so the first painted
// frame is right before hydration (no measuring), with one tab stop, the keyboard instructions
// and the live region already in the markup.
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import DndGrid from './DndGrid.svelte';
import type { DndGridItem } from './dndGrid.props.js';

const layout = (): DndGridItem[] => [
	{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 6, h: 2 },
	{ id: 'b', label: 'Bravo', x: 6, y: 0, w: 6, h: 1 },
	{ id: 'c', label: 'Charlie', x: 6, y: 3, w: 3, h: 1, static: true }
];

const html = (props: Record<string, unknown> = {}) =>
	render(DndGrid, { props: { value: layout(), ...props } }).body;

describe('DndGrid server rendering', () => {
	test('places each item with CSS from its cells, packed', () => {
		const body = html({ rowHeight: 50, gap: 10 });
		expect(body).toContain('data-dnd-grid=""');
		expect(body).toContain('--dnd-grid-columns: 12');
		expect(body).toContain('inset-inline-start: calc(((100% - 110px) / 12) * 6 + 60px); top: 0px');
		// Charlie is static: packing leaves it on row 3, and the grid is four rows tall.
		expect(body).toContain(
			'top: 180px; width: calc(((100% - 110px) / 12) * 3 + 20px); height: 50px'
		);
		expect(body).toContain('height: 230px');
	});

	test('one tab stop, names, instructions and a live region', () => {
		const body = html();
		expect(body.match(/tabindex="0"/g)).toHaveLength(1);
		expect(body).toMatch(/aria-label="Grid layout"/);
		expect(body).toMatch(/aria-label="Alpha"/);
		expect(body).toContain('role="status"');
		expect(body).toContain('Press Space or Enter to pick up.');
		expect(body).not.toContain('data-dnd-grid-placeholder');
	});

	test('a static item and a read-only grid have no resize handles', () => {
		const body = html();
		expect(body.match(/data-dnd-grid-resize-handle="bottom-end"/g)).toHaveLength(2);
		const readOnly = html({ readOnly: true });
		expect(readOnly).not.toContain('data-dnd-grid-resize-handle');
		expect(readOnly).not.toContain('Press Space or Enter to pick up.');
	});

	test('responsive columns emit container-query CSS for all breakpoints with zero-flash SSR', () => {
		const body = html({
			columns: { 0: 1, 800: 12 },
			rowHeight: { 0: 56, 800: 64 },
			value: [
				{ id: 'a', label: 'Alpha', x: 0, y: 0, w: 6, h: 2 },
				{
					id: 'b',
					label: 'Bravo',
					x: 6,
					y: 0,
					w: 6,
					h: 2,
					at: { 1: { x: 0, y: 0, w: 1, h: 1, hidden: true } }
				}
			]
		});
		expect(body).toContain('data-columns="12"');
		expect(body).toContain('data-dnd-grid-canvas=""');
		expect(body).toContain('@container dnd-grid (min-width:800px)');
		expect(body).toContain('--dg-rh:56px');
		expect(body).toContain('--dg-rh:64px');
		expect(body).toContain('--x0:0;--y0:0;--w0:1;--h0:2');
		expect(body).toContain('--d0:none');
	});

	test('responsive style carries the Theme CSP nonce', () => {
		const body = render(DndGrid, {
			props: { value: layout(), columns: { 0: 1, 800: 12 } },
			context: new Map([['entasisTheme', { nonce: 'csp-test-nonce' }]])
		}).body;
		expect(body).toContain('<style nonce="csp-test-nonce">');
	});

	test('guideVariant supports lines and dots as a single pure-CSS layer', () => {
		const lines = html({ guides: 'always', guideVariant: 'lines' });
		expect(lines).toContain('linear-gradient(to right, currentColor 1px');
		expect(lines).toContain('var(--dg-c, var(--dnd-grid-columns))');

		const dots = html({ guides: 'always', guideVariant: 'dots' });
		expect(dots).toContain('radial-gradient(circle 1.5px at 2px 2px');
	});

	test('color sets the semantic data-color attribute on the root', () => {
		const body = html({ color: 'success' });
		expect(body).toContain('data-color="success"');
	});

	test('the empty slot shows without items', () => {
		const body = html({ value: [], empty: 'Nothing here' });
		expect(body).toContain('Nothing here');
	});
});
