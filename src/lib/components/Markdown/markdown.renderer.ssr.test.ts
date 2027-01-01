// The first HTML of a text is the whole of it: nothing waits for the browser to appear.
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import Harness from './MarkdownRendererHarness.test.svelte';
import type { MarkdownProps } from './markdown.props.js';

const draw = (content: string, options: Partial<MarkdownProps> = {}) => {
	const body = render(Harness, { props: { content, options } }).body.replace(/<!--.*?-->/g, '');
	return body.slice(body.indexOf('data-testid="host"'));
};
const words = (html: string) =>
	html
		.replace(/<(?:svg|style)[\s\S]*?<\/(?:svg|style)>/g, '')
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ');

describe('Markdown on the server', () => {
	test('draws every kind of block', () => {
		const html = draw(
			[
				'# Title',
				'A **bold** `code` [link](https://example.com)[^1] [a].',
				'1. one\n2. two',
				'- [x] done',
				'> [!WARNING]\n> Careful',
				'| A | B |\n|---|--:|\n| 1 | 2 |',
				'---',
				'$$\nx^2\n$$',
				'[^1]: The note.'
			].join('\n\n'),
			{ sources: { a: { title: 'Report', url: 'https://example.com/r' } } }
		);
		for (const part of [
			/<h1[^>]*>\s*Title\s*<\/h1>/,
			/<strong[^>]*>\s*bold\s*<\/strong>/,
			/<code[^>]*>\s*code\s*<\/code>/,
			/<a [^>]*href="https:\/\/example\.com\/"[^>]*rel="noopener noreferrer"/,
			/<ol[\s\S]*?<li[^>]*value="2"/,
			/<input[^>]*type="checkbox"[^>]*checked/,
			/<td[^>]*align="right"[^>]*>\s*2\s*<\/td>/,
			/<hr/,
			/dir="ltr"[\s\S]*x\^2/
		]) {
			expect(html).toMatch(part);
		}
		const text = words(html);
		expect(text).toContain('Warning');
		expect(text).toContain('Careful');
		expect(text).toContain('example.com');
		// A note stays in its bubble, which the first press builds.
		expect(text).not.toContain('The note.');
	});

	test('marks no element with a class of its own', () => {
		// A <style> in the renderer would: Svelte scopes every dynamic element of the file.
		expect(draw('# Title\n\nA **bold** word.\n\n- one')).not.toMatch(/svelte-[a-z0-9]{5,}/);
	});

	test('closes what is still being written, unless the text is finished', () => {
		expect(draw('Some **bol')).toMatch(/<strong[^>]*>\s*bol\s*<\/strong>/);
		expect(words(draw('Some **bol', { static: true }))).toContain('Some **bol');
	});

	test('plays no animation in the HTML, whose text was there from the start', () => {
		expect(draw('# Title', { animation: { enabled: true } })).not.toContain('animation-name');
	});

	test('keeps a refused address out of the page', () => {
		const html = draw('[a](javascript:alert(1)) ![b](data:text/html,x)');
		expect(html).not.toMatch(/(?:href|src)="(?:javascript|data):/);
		expect(words(html)).toContain('[blocked]');
	});
});
