// What entasis draws itself around svelte-streamdown's reading of the text: the bubbles of notes and
// citations, the actions of a table, the labels, the app's own parts, the animation of a stream.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Harness from './MarkdownRendererHarness.test.svelte';

const host = () => document.querySelector<HTMLElement>('[data-testid="host"]')!;
const root = () => host().firstElementChild as HTMLElement;
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"], dialog[open]');
const button = (name: string | RegExp, within: ParentNode = host()) =>
	[...within.querySelectorAll<HTMLElement>('button')].find((element) => {
		const label = element.getAttribute('aria-label') ?? element.textContent!.trim();
		return typeof name === 'string' ? label === name : name.test(label);
	})!;
const items = () =>
	[...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].map((item) =>
		item.textContent!.trim()
	);
const item = (name: string) =>
	[...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
		(element) => element.textContent!.trim() === name
	)!;

const TABLE = '| Month | Sales |\n|---|--:|\n| May | **12,4** |\n| June | 13 |';
const sources = {
	a: { title: 'Annual report', url: 'https://example.com/report?utm=1', content: 'Up by **5 %**.' },
	b: { title: 'Interview', url: 'https://example.org/' }
};

describe('notes and citations', () => {
	test('a note opens in a bubble of its own, in the type of the text, and gives focus back', async () => {
		await render(Harness, {
			content: 'Text[^1].\n\n[^1]: The **note**, then\n    - one\n    - two\n'
		});
		const mark = button('1');
		expect(mark.getAttribute('aria-expanded')).toBe('false');
		mark.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => dialog()?.querySelector('strong')?.textContent).toBe('note');
		expect(mark.getAttribute('aria-expanded')).toBe('true');
		await expect.element(dialog()).toHaveAccessibleName('Footnote 1');
		expect(dialog()!.querySelectorAll('li')).toHaveLength(2);
		// The bubble has its own padding: no margin on top of it.
		expect(getComputedStyle(dialog()!.querySelector('p')!).marginTop).toBe('0px');
		await userEvent.keyboard('{Escape}');
		await expect.poll(dialog).toBeNull();
		await expect.poll(() => document.activeElement).toBe(mark);
	});

	test('a note still being written draws nothing', async () => {
		await render(Harness, { content: 'Text[^' });
		await expect.poll(() => root().textContent?.trim()).toBe('Text');
		expect(host().querySelector('button')).toBeNull();
	});

	test('a citation names its first source and lists them all', async () => {
		await render(Harness, {
			content: 'Sales rose [a] [b].',
			options: { sources, inlineCitationsMode: 'list' }
		});
		button('example.com +1').click();
		await expect.poll(() => dialog()?.querySelectorAll('a').length).toBe(2);
		const [first, second] = dialog()!.querySelectorAll('a');
		expect(first.href).toBe('https://example.com/report?utm=1');
		expect(first.textContent).toContain('Annual report');
		expect(first.textContent).toContain('example.com/report');
		expect(first.textContent).not.toContain('utm');
		expect(second.rel).toBe('noopener noreferrer');
	});

	test('a carousel goes from one source to the next and stops at the last', async () => {
		await render(Harness, {
			content: 'Sales rose [a] [b].',
			options: { sources, inlineCitationsMode: 'carousel' }
		});
		button('example.com +1').click();
		await expect.poll(() => dialog()?.textContent ?? '').toContain('1 / 2');
		expect(dialog()!.querySelector('strong')?.textContent).toBe('5 %');
		expect(button('Previous source', dialog()!).getAttribute('aria-disabled')).toBe('true');
		button('Next source', dialog()!).focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => dialog()?.textContent ?? '').toContain('2 / 2');
		await expect.poll(() => dialog()?.textContent ?? '').toContain('Interview');
		// The button it was reached with is off now and keeps the focus.
		expect(document.activeElement).toBe(button('Next source', dialog()!));
		expect(button('Next source', dialog()!).getAttribute('aria-disabled')).toBe('true');
	});

	test('a bracket that names no source stays as written', async () => {
		await render(Harness, { content: 'See [zzz] here.', options: { sources } });
		await expect.poll(() => root().textContent?.trim()).toBe('See [zzz] here.');
	});
});

describe('the actions of a table', () => {
	let written: string[];
	let saved: { name: string; blob: Blob }[];
	beforeEach(() => {
		written = [];
		saved = [];
		vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (text) => {
			written.push(text);
		});
		const blobs = new Map<string, Blob>();
		vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
			blobs.set(`blob:${blobs.size}`, blob as Blob);
			return `blob:${blobs.size - 1}`;
		});
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement
		) {
			saved.push({ name: this.download, blob: blobs.get(this.href)! });
		});
	});
	afterEach(() => vi.restoreAllMocks());

	const choose = async (action: string | RegExp, format: string) => {
		button(action).click();
		await expect.poll(items).toEqual(['Markdown', 'HTML', 'CSV', 'TSV']);
		item(format).click();
		await expect.poll(items).toEqual([]);
	};

	test.each([
		['Markdown', TABLE],
		['CSV', 'Month,Sales\nMay,"12,4"\nJune,13'],
		['TSV', 'Month\tSales\nMay\t12,4\nJune\t13'],
		[
			'HTML',
			'<table><thead><tr><th>Month</th><th align="right">Sales</th></tr></thead><tbody><tr><td>May</td><td align="right"><strong>12,4</strong></td></tr><tr><td>June</td><td align="right">13</td></tr></tbody></table>'
		]
	])('copies %s, and says so', async (format, text) => {
		await render(Harness, { content: TABLE });
		await choose('Copy table', format);
		expect(written).toEqual([text]);
		await expect.poll(() => button('Copied')).toBeTruthy();
	});

	test('downloads a file under the name the app gave', async () => {
		await render(Harness, {
			content: TABLE,
			options: { controls: { table: { download: { filename: 'sales' } } } }
		});
		await choose('Download table', 'CSV');
		expect(saved[0].name).toBe('sales.csv');
		// Excel reads accents only after a byte order mark.
		expect([...new Uint8Array(await saved[0].blob.arrayBuffer())].slice(0, 3)).toEqual([
			0xef, 0xbb, 0xbf
		]);
	});

	test('opens full screen and closes with Escape', async () => {
		await render(Harness, { content: TABLE });
		const open = button('Fullscreen');
		open.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => dialog()?.querySelectorAll('td').length).toBe(4);
		await userEvent.keyboard('{Escape}');
		await expect.poll(dialog).toBeNull();
		await expect.poll(() => document.activeElement).toBe(open);
	});

	test('draws only the actions the app keeps', async () => {
		const view = await render(Harness, { content: TABLE, options: { controls: { table: false } } });
		await expect.poll(() => host().querySelector('table')).toBeTruthy();
		expect(host().querySelector('button')).toBeNull();
		await view.rerender({
			content: TABLE,
			options: { controls: { table: { copy: true, download: false, fullscreen: false } } }
		});
		await expect.poll(() => host().querySelectorAll('button').length).toBe(1);
		expect(button('Copy table')).toBeTruthy();
	});
});

describe('the words of the interface', () => {
	const content = `> [!TIP]\n> x\n\n- [x] done\n\n${TABLE}\n\n![](ftp://x)`;

	test('follow the language of the app', async () => {
		await render(Harness, { content, french: true });
		await expect.poll(() => root().textContent).toContain('Astuce');
		expect(button('Copier le tableau')).toBeTruthy();
		expect(button('Télécharger le tableau')).toBeTruthy();
		expect(root().textContent).toContain('Image bloquée');
	});

	test('give way to what the app says for one text', async () => {
		await render(Harness, {
			content,
			french: true,
			options: {
				translations: { alert: { tip: 'Bon à savoir' }, controls: { copyTable: 'Copier' } } as never
			}
		});
		await expect.poll(() => root().textContent).toContain('Bon à savoir');
		expect(button('Copier')).toBeTruthy();
		expect(button('Télécharger le tableau')).toBeTruthy();
	});
});

describe('what an app draws itself', () => {
	test('a snippet replaces its part, anywhere in the text', async () => {
		await render(Harness, {
			content: '- one **[two](https://example.com)**\n- three\n\n> [four](/five)',
			own: ['li', 'link']
		});
		await expect.poll(() => host().querySelectorAll('[data-own="li"]').length).toBe(2);
		expect(host().querySelector('li strong > [data-own="link"]')?.textContent).toBe('two');
		expect(host().querySelector('blockquote [data-own="link"]')?.textContent).toBe('four');
		expect(host().querySelector('a')).toBeNull();
	});

	test('a refused address never reaches it', async () => {
		await render(Harness, { content: '[bad](javascript:alert(1))', own: ['link'] });
		await expect.poll(() => root().textContent?.trim()).toBe('bad [blocked]');
		expect(host().querySelector('[data-own], a')).toBeNull();
	});

	test('the inside of a bubble is replaced and the bubble stays ours', async () => {
		await render(Harness, {
			content: 'Text[^1] and [a].\n\n[^1]: Note\n',
			options: { sources, inlineCitationsMode: 'list' },
			own: ['footnotePopover', 'inlineCitationPreview', 'inlineCitationContent']
		});
		button('1').click();
		await expect.poll(() => dialog()?.textContent?.trim()).toBe('mine');
		await userEvent.keyboard('{Escape}');
		await expect.poll(dialog).toBeNull();
		host().querySelector<HTMLElement>('[data-own="preview"]')!.closest('button')!.click();
		await expect
			.poll(() => dialog()?.querySelector('[data-own="source"]')?.textContent)
			.toBe('Annual report');
	});

	test("streamdown's own Math finds the document it is drawn in", async () => {
		await render(Harness, { content: 'So $x^2$.\n\n$$\ny\n$$', math: true });
		await expect.poll(() => host().querySelectorAll('.katex').length).toBe(2);
	});

	test('data attributes and attachments reach the element, options do not', async () => {
		const onroot = vi.fn();
		await render(Harness, {
			content: 'x',
			options: { 'data-answer': '4', lineNumbers: true, allowedLinkPrefixes: ['*'] } as never,
			onroot
		});
		await expect.poll(() => root().dataset.answer).toBe('4');
		expect(onroot).toHaveBeenCalledWith(root());
		expect(root().getAttributeNames().sort()).toEqual(['class', 'data-answer']);
	});
});

describe('a text that is still arriving', () => {
	const text = '# Title\n\nA **bold** word.\n\n- one\n- two\n';
	const animation = { enabled: true, type: 'slideUp' as const, duration: 50 };

	test('keeps the elements already on the page', async () => {
		const view = await render(Harness, { content: text.slice(0, 12) });
		const title = host().querySelector('h1')!;
		const start = host().querySelector('p')!;
		for (let end = 13; end <= text.length; end++) {
			await view.rerender({ content: text.slice(0, end) });
		}
		expect(host().querySelector('h1')).toBe(title);
		expect(host().querySelector('p')).toBe(start);
		expect(start.textContent).toBe('A bold word.');
		expect(host().querySelectorAll('li')).toHaveLength(2);
	});

	test('plays the animation asked for, word by word', async () => {
		const played = new Set<string>();
		const note = (event: AnimationEvent) => played.add(event.animationName);
		document.addEventListener('animationstart', note, true);
		const view = await render(Harness, { content: '', options: { animation } });
		for (let end = 4; end < text.length + 4; end += 4) {
			await view.rerender({ content: text.slice(0, end), options: { animation } });
		}
		await expect.poll(() => played.has('sd-slideUp')).toBe(true);
		expect(host().querySelectorAll('p span').length).toBeGreaterThan(1);
		expect(root().textContent).toContain('A bold word.');
		document.removeEventListener('animationstart', note, true);
	});

	test('draws a finished text without one', async () => {
		await render(Harness, { content: text, options: { animation } });
		await expect.poll(() => host().querySelector('h1')?.textContent).toBe('Title');
		expect(root().innerHTML).not.toContain('sd-slideUp');
	});
});

describe('the space a text takes', () => {
	test('an alert has as much room under its text as above its title', async () => {
		await render(Harness, { content: '> [!NOTE]\n> One\n>\n> Two\n\n> [!TIP]\n> - one\n> - two' });
		await expect.poll(() => host().querySelectorAll('[data-alert-title]').length).toBe(2);
		for (const title of host().querySelectorAll<HTMLElement>('[data-alert-title]')) {
			const box = title.parentElement!.getBoundingClientRect();
			const last = title.parentElement!.lastElementChild!.getBoundingClientRect();
			const above = title.getBoundingClientRect().top - box.top;
			expect(Math.abs(box.bottom - last.bottom - above)).toBeLessThanOrEqual(1);
		}
	});

	test('an exponent and an index are smaller than what they follow, in a title too', async () => {
		await render(Harness, { content: '# x^2^\n\nH~2~O and x^2^' });
		await expect.poll(() => host().querySelectorAll('sup, sub').length).toBe(3);
		for (const mark of host().querySelectorAll('sup, sub')) {
			const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize);
			expect(size(mark) / size(mark.parentElement!)).toBeCloseTo(0.75, 2);
		}
	});

	test('a definition starts under its term, along one bar', async () => {
		await render(Harness, { content: ': Term : Text\n: Other : More' });
		await expect.poll(() => host().querySelectorAll('dd').length).toBe(2);
		const list = host().querySelector('dl')!;
		const start = (element: Element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			return Math.round(range.getBoundingClientRect().left);
		};
		expect(new Set([...list.querySelectorAll('dt, dd')].map(start)).size).toBe(1);
		expect(parseFloat(getComputedStyle(list).borderLeftWidth)).toBe(2);
		expect(getComputedStyle(list.querySelector('dt')!).borderLeftWidth).toBe('0px');
	});

	test('a note or a source leaves its line as tall as the others, whatever the size', async () => {
		const long = {
			title: 'Docs',
			url: 'https://www.a-very-long-name-for-a-documentation.example.com/'
		};
		for (const size of ['small', 'normal', 'large'] as const) {
			const page = await render(Harness, {
				content: 'Plain text\n\nText[^1], [a] and [long] end\n\n[^1]: Note',
				options: { size, sources: { ...sources, long } }
			});
			await expect.poll(() => host().querySelectorAll('button').length).toBe(3);
			const [plain, marked] = host().querySelectorAll('p');
			expect(marked.getBoundingClientRect().height).toBe(plain.getBoundingClientRect().height);
			const [note, source, cut] = marked.querySelectorAll('button');
			expect(source.textContent!.trim()).toBe('example.com');
			// A short note is a disc, a long address is cut and says nothing of `www.`.
			expect(Math.abs(note.offsetWidth - note.offsetHeight)).toBeLessThanOrEqual(1);
			expect(cut.offsetWidth).toBeLessThanOrEqual(192);
			expect(cut.textContent!.trim()).toMatch(/^a-very-long/);
			// A press just outside of what shows still counts.
			const box = note.getBoundingClientRect();
			expect(document.elementFromPoint(box.left + box.width / 2, box.top - 3)).toBe(note);
			await page.unmount();
		}
	});
});
