import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import FileFormat from './FileFormat.svelte';

describe('FileFormat server rendering', () => {
	test('draws the page, the glyph and the format, and names it', () => {
		const { body } = render(FileFormat, { props: { name: 'budget.xlsx' } });
		expect(body).toMatch(/<span[^>]*data-slot="file-format"/);
		expect(body).toContain('data-kind="spreadsheet"');
		expect(body).toContain('data-format="xlsx"');
		expect(body).toContain('role="img"');
		expect(body).toContain('aria-label="XLSX file"');
		expect(body).toMatch(/<text[^>]*>XLSX<\/text>/);
	});

	test('a decorative one is hidden and has no name', () => {
		const { body } = render(FileFormat, { props: { name: 'budget.xlsx', decorative: true } });
		expect(body).toMatch(/<span[^>]*aria-hidden="true"/);
		expect(body).not.toContain('role="img"');
		expect(body).not.toContain('aria-label');
	});

	test('an unknown file is a plain page, and `label` names it', () => {
		const plain = render(FileFormat, { props: { name: 'README' } }).body;
		expect(plain).toContain('data-kind="other"');
		expect(plain).toContain('aria-label="File"');
		expect(plain).not.toContain('data-format');
		expect(plain).not.toContain('<text');
		const named = render(FileFormat, { props: { name: 'README', label: 'Read me first' } }).body;
		expect(named).toContain('aria-label="Read me first"');
	});

	test('letters that would not fit are left out, not cut', () => {
		const { body } = render(FileFormat, { props: { name: 'sales.numbers' } });
		expect(body).toContain('aria-label="NUMBERS file"');
		expect(body).not.toContain('<text');
	});

	test('renders inside a Theme', () => {
		const { body } = renderInThemeServer(FileFormat, { file: { type: 'application/pdf' } });
		expect(body).toContain('aria-label="PDF file"');
	});
});
