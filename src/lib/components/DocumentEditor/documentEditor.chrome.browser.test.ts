// The parts of DocumentEditor's chrome that take keys and drags of their own, in Chromium and
// WebKit: a table's grips and menu, the code languages, the pasted link, the callout icons, the
// people of a mention, and Copy.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { BlockSpec } from 'edytor/core';
import Harness from './DocumentEditorHarness.test.svelte';
import type { DocumentEditorApi } from './documentEditor.api.js';
import type { DocumentEditorProps } from './documentEditor.props.js';

const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const shown = (selector: string) => document.querySelector<HTMLElement>(selector);
const frames = (count = 3) =>
	new Promise<void>((resolve) => {
		const step = (left: number) =>
			left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
		step(count);
	});

const mount = async (
	children: BlockSpec[],
	props: Partial<DocumentEditorProps> & { dir?: 'ltr' | 'rtl' } = {}
) => {
	let api: DocumentEditorApi | undefined;
	render(Harness, {
		props: {
			defaultValue: { children },
			onApi: (handle: DocumentEditorApi) => (api = handle),
			...props
		}
	});
	await expect.poll(() => api?.ready).toBe(true);
	await frames();
	return api!;
};

/** Puts the caret at the end of the last block's text. */
const caretAtEnd = async () => {
	const content = all('[data-edytor-content]').at(-1)!;
	await userEvent.click(content);
	const range = document.createRange();
	range.selectNodeContents(content);
	range.collapse(false);
	getSelection()!.removeAllRanges();
	getSelection()!.addRange(range);
	await frames();
};

/** The row the list says is current, once its owner names it. */
const activeOf = (owner: Element) =>
	document.getElementById(owner.getAttribute('aria-activedescendant') ?? '');
const inView = (row: Element, list: Element) => {
	const [box, view] = [row.getBoundingClientRect(), list.getBoundingClientRect()];
	return box.top >= view.top - 1 && box.bottom <= view.bottom + 1;
};

describe('a table', () => {
	const ROWS = ['a1 b1 c1', 'a2 b2 c2', 'a3 b3 c3'];
	const table = (): BlockSpec[] => [
		{
			type: 'table',
			children: ROWS.map((row) => ({
				type: 'tableRow',
				children: row.split(' ').map((text) => ({ type: 'tableCell', runs: [{ text }] }))
			}))
		}
	];
	const cells = () =>
		all('[data-edytor-type="tableRow"]').map((row) => row.textContent!.match(/../g)!.join(' '));
	const cell = (text: string) =>
		all('[data-edytor-type="tableCell"]').find((one) => one.textContent === text)!;
	const line = () => shown('[data-edytor-table-drop-line]');
	const middle = (element: Element) => {
		const box = element.getBoundingClientRect();
		return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
	};
	const gripOf = async (kind: 'row' | 'column', text: string) => {
		await userEvent.hover(cell(text));
		await expect.poll(() => shown(`[data-edytor-table-grip="${kind}"]`)).not.toBeNull();
		await frames(4);
		return shown(`[data-edytor-table-grip="${kind}"]`)!;
	};

	/** A mouse that holds the grip. */
	const hold = (grip: HTMLElement) => {
		const send = (type: string, { x, y }: { x: number; y: number }) =>
			grip.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					pointerType: 'mouse',
					button: type === 'pointermove' ? -1 : 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX: x,
					clientY: y
				})
			);
		send('pointerdown', middle(grip));
		return {
			move: (at: { x: number; y: number }) => send('pointermove', at),
			drop: (at: { x: number; y: number }) => send('pointerup', at)
		};
	};

	test('its grips sit on its edges, beside the hovered row and above the hovered column', async () => {
		await mount(table());
		const row = middle(await gripOf('row', 'b2'));
		const column = middle(await gripOf('column', 'b2'));
		const box = shown('[data-edytor-type="table"]')!.getBoundingClientRect();
		const at = middle(cell('b2'));
		expect(Math.abs(row.y - at.y)).toBeLessThan(2);
		expect(Math.abs(row.x - box.left)).toBeLessThan(2);
		expect(Math.abs(column.x - at.x)).toBeLessThan(2);
		expect(Math.abs(column.y - box.top)).toBeLessThan(2);
	});

	test('a row dragged by its grip lands where the pointer lets it go, again and again', async () => {
		await mount(table());
		const below = cell('a3').getBoundingClientRect();
		await userEvent.dragAndDrop(await gripOf('row', 'a1'), cell('a3'), {
			targetPosition: { x: 20, y: below.height - 4 }
		});
		await expect.poll(cells).toEqual(['a2 b2 c2', 'a3 b3 c3', 'a1 b1 c1']);
		await frames(4);
		expect(shown('[data-testid="table-menu"]')).toBeNull();
		expect(line()).toBeNull();

		// The same row, from the place it has now.
		await userEvent.dragAndDrop(await gripOf('row', 'a1'), cell('a2'), {
			targetPosition: { x: 20, y: 4 }
		});
		await expect.poll(cells).toEqual(['a1 b1 c1', 'a2 b2 c2', 'a3 b3 c3']);
	});

	test.each([
		['ltr', ['b1 c1 a1', 'b2 c2 a2', 'b3 c3 a3']],
		['rtl', ['b1 c1 a1', 'b2 c2 a2', 'b3 c3 a3']]
	] as const)('a column dragged past the last one becomes the last (%s)', async (dir, after) => {
		await mount(table(), { dir });
		const width = cell('c2').offsetWidth;
		await userEvent.dragAndDrop(await gripOf('column', 'a2'), cell('c2'), {
			targetPosition: { x: width * (dir === 'rtl' ? 0.3 : 0.7), y: 10 }
		});
		await expect.poll(cells).toEqual(after);
		await frames(4);
		expect(shown('[data-testid="table-menu"]')).toBeNull();
	});

	test.each([
		['row', 'ltr'],
		['column', 'ltr'],
		['column', 'rtl']
	] as const)('a line shows where a %s would land, and Escape cancels (%s)', async (kind, dir) => {
		await mount(table(), { dir });
		const { move, drop } = hold(await gripOf(kind, 'a1'));
		const last = cell('c3').getBoundingClientRect();
		const end = dir === 'rtl' ? last.left : last.right;
		const at = kind === 'row' ? { x: last.left, y: last.bottom } : { x: end, y: last.top };

		// Beside itself it would not move.
		move(kind === 'row' ? middle(cell('a1')) : { ...middle(cell('a1')), y: last.top });
		await frames();
		expect(line()).toBeNull();
		expect(getComputedStyle(cell('a1')).opacity).toBe('0.45');

		move(at);
		await expect.poll(line).not.toBeNull();
		// Also inside what is transformed, as a drawer on its way in.
		shown('[data-edytor]')!.parentElement!.style.transform = 'translate(40px, 30px)';
		move({ x: at.x + 40, y: at.y + 30 });
		await frames();
		const shownAt = line()!.getBoundingClientRect();
		const box = shown('[data-edytor-type="table"]')!.getBoundingClientRect();
		if (kind === 'row') {
			expect(Math.abs(shownAt.top + 2 - last.bottom - 30)).toBeLessThan(1);
			expect(Math.abs(shownAt.width - box.width)).toBeLessThan(1);
		} else {
			expect(Math.abs(shownAt.left + 2 - end - 40)).toBeLessThan(1);
			expect(Math.abs(shownAt.height - box.height)).toBeLessThan(1);
		}

		const pressed = new KeyboardEvent('keydown', {
			key: 'Escape',
			bubbles: true,
			cancelable: true
		});
		shown('[data-edytor]')!.dispatchEvent(pressed);
		expect(pressed.defaultPrevented).toBe(true);
		await expect.poll(line).toBeNull();
		expect(getComputedStyle(cell('a1')).opacity).toBe('1');
		drop(at);
		await frames();
		expect(cells()).toEqual(ROWS);
	});

	test('a row let go far from the table stays where it was', async () => {
		await mount(table());
		const { move, drop } = hold(await gripOf('row', 'a1'));
		const { bottom, left } = cell('a3').getBoundingClientRect();
		move({ x: left, y: bottom });
		await expect.poll(line).not.toBeNull();
		move({ x: left, y: bottom + 80 });
		await expect.poll(line).toBeNull();
		drop({ x: left, y: bottom + 80 });
		await frames();
		expect(cells()).toEqual(ROWS);
	});

	test('a click on a grip opens its menu, whose keys pass over what cannot run', async () => {
		await mount(table());
		// The first row cannot move up.
		await userEvent.click(await gripOf('row', 'a1'));
		await expect.poll(() => document.activeElement?.getAttribute('data-testid')).toBe('table-menu');
		const menu = shown('[data-testid="table-menu"]')!;
		const current = () => activeOf(menu)?.dataset.testid;
		await expect.poll(current).toBe('table-menu-insert-above');
		expect(activeOf(menu)!.getAttribute('role')).toBe('menuitem');
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await expect.poll(current).toBe('table-menu-move-down');
		await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
		await expect.poll(current).toBe('table-menu-delete-row');
		await userEvent.keyboard('{ArrowUp} ');
		await expect.poll(cells).toEqual(['a2 b2 c2', 'a1 b1 c1', 'a3 b3 c3']);
		await expect.poll(() => shown('[data-testid="table-menu"]')).toBeNull();
	});

	test.each(['ltr', 'rtl'] as const)('left and right are those of the screen (%s)', async (dir) => {
		await mount(table(), { dir });
		const left = () => all('[data-edytor-type="tableRow"]')[0]!;
		const placed = () =>
			[...left().querySelectorAll<HTMLElement>('[data-edytor-type="tableCell"]')]
				.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
				.map((one) => one.textContent);
		const [first, second, third] = placed();
		await userEvent.click(await gripOf('column', second!));
		await userEvent.click(shown('[data-testid="table-menu-move-left"]')!);
		await expect.poll(placed).toEqual([second, first, third]);
		await userEvent.click(await gripOf('column', first!));
		await userEvent.click(shown('[data-testid="table-menu-insert-right"]')!);
		await expect.poll(placed).toEqual([second, first, '', third]);
	});

	test('a press outside closes the menu, a press on it does not', async () => {
		await mount([...table(), { type: 'paragraph', runs: [{ text: 'After' }] }]);
		await userEvent.click(await gripOf('column', 'b1'));
		await expect.poll(() => shown('[data-testid="table-menu"]')).not.toBeNull();
		const press = (on: Element) =>
			on.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
		press(shown('[data-testid="table-menu-insert-left"]')!);
		await frames();
		expect(shown('[data-testid="table-menu"]')).not.toBeNull();
		press(all('[data-edytor-block]').at(-1)!);
		await expect.poll(() => shown('[data-testid="table-menu"]')).toBeNull();
	});
});

describe('a code block', () => {
	const code: BlockSpec[] = [
		{ type: 'code', data: { language: 'javascript' }, runs: [{ text: 'let a = 1' }] }
	];

	test('the languages: the field names the current one, kept in view, and Enter picks it', async () => {
		const api = await mount(code);
		await userEvent.click(shown('[data-testid="code-language"]')!);
		await expect.poll(() => document.activeElement?.getAttribute('role')).toBe('combobox');
		const field = document.activeElement!;
		const list = shown('[data-edytor-code-language-list]')!;
		expect(field.getAttribute('aria-controls')).toBe(list.id);
		const options = all('[data-edytor-code-language-option]');
		const current = options.findIndex(
			({ dataset }) => dataset.edytorCodeLanguageOption === 'javascript'
		);
		await expect.poll(() => activeOf(field)).toBe(options[current]);
		await userEvent.keyboard('{ArrowUp}'.repeat(current + 1));
		await expect.poll(() => activeOf(field)).toBe(options.at(-1));
		expect(options.at(-1)!.getAttribute('aria-selected')).toBe('true');
		await expect.poll(() => inView(options.at(-1)!, list)).toBe(true);

		await userEvent.keyboard('pyth');
		await expect.poll(() => activeOf(field)?.dataset.edytorCodeLanguageOption).toBe('python');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => shown('[data-edytor-code-language-menu]')).toBeNull();
		expect(api.getJSON()!.children[0]!.data).toMatchObject({ language: 'python' });
		await expect.poll(() => shown('[data-edytor]')!.contains(document.activeElement)).toBe(true);

		// A press elsewhere closes them.
		await userEvent.click(shown('[data-testid="code-language"]')!);
		await expect.poll(() => shown('[data-edytor-code-language-menu]')).not.toBeNull();
		await userEvent.click(shown('[data-edytor-content]')!);
		await expect.poll(() => shown('[data-edytor-code-language-menu]')).toBeNull();
	});

	describe('Copy', () => {
		const copy = () => shown('[data-testid="code-copy"]')!;
		const clipboard = (writeText: () => Promise<void>) =>
			Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
		afterEach(() => {
			vi.restoreAllMocks();
			Reflect.deleteProperty(navigator, 'clipboard');
		});

		test('says so once the text is in the clipboard', async () => {
			const writeText = vi.fn(async () => {});
			clipboard(writeText);
			await mount(code);
			const before = copy().textContent;
			await userEvent.click(copy());
			await expect.poll(() => copy().textContent).not.toBe(before);
			expect(writeText).toHaveBeenCalledWith('let a = 1');
			await expect.poll(() => copy().textContent, { timeout: 3_000 }).toBe(before);
		});

		test('does not when it could not be', async () => {
			clipboard(() => Promise.reject(new Error('Refused')));
			const legacy = vi.spyOn(document, 'execCommand').mockReturnValue(false);
			await mount(code);
			const before = copy().textContent;
			await userEvent.click(copy());
			await expect.poll(() => legacy.mock.calls.length).toBe(1);
			await frames();
			expect(copy().textContent).toBe(before);
		});
	});
});

describe('a pasted link', () => {
	const paste = async () => {
		const api = await mount([{ type: 'paragraph', runs: [] }]);
		await caretAtEnd();
		const clipboardData = new DataTransfer();
		clipboardData.setData('text/plain', 'https://example.com/page');
		shown('[data-edytor]')!.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })
		);
		await expect.poll(() => shown('[data-edytor-url-paste-menu]')).not.toBeNull();
		return api;
	};

	test('the editor names the current choice, and Enter takes it', async () => {
		const api = await paste();
		const editor = shown('[data-edytor]')!;
		const list = shown('[data-edytor-url-paste-menu] [role="listbox"]')!;
		const current = () => activeOf(editor)?.dataset.edytorUrlPasteOption;
		await expect.poll(current).toBe('link');
		expect(editor.getAttribute('aria-controls')).toBe(list.id);
		await userEvent.keyboard('{ArrowUp}');
		await expect.poll(current).toBe('bookmark');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => api.getJSON()!.children[0]!.type).toBe('bookmark');
		await expect.poll(() => shown('[data-edytor-url-paste-menu]')).toBeNull();
		expect(editor.hasAttribute('aria-activedescendant')).toBe(false);
		expect(editor.hasAttribute('aria-controls')).toBe(false);
	});

	test('typing on closes its choices, and Enter is a new line again', async () => {
		const api = await paste();
		await userEvent.keyboard(' and');
		await expect.poll(() => shown('[data-edytor-url-paste-menu]')).toBeNull();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => api.getJSON()!.children.length).toBe(2);
	});

	test('a press elsewhere closes its choices and keeps the link', async () => {
		const api = await paste();
		await userEvent.click(document.body, { position: { x: 2, y: 2 } });
		await expect.poll(() => shown('[data-edytor-url-paste-menu]')).toBeNull();
		expect(JSON.stringify(api.getJSON())).toContain('https://example.com/page');
	});
});

test('the people of a mention: the current one stays in view', async () => {
	await mount([{ type: 'paragraph', runs: [{ text: 'Hello' }] }], {
		people: Array.from({ length: 40 }, (_, at) => ({ id: `p${at}`, label: `Person ${at}` }))
	});
	await caretAtEnd();
	await userEvent.keyboard(' @');
	await expect.poll(() => all('[data-testid="trigger-menu-item"]').length).toBeGreaterThan(5);
	const editor = shown('[data-edytor]')!;
	const list = shown('[data-testid="trigger-menu"] [role="listbox"]')!;
	await userEvent.keyboard('{ArrowUp}');
	const last = all('[data-testid="trigger-menu-item"]').at(-1)!;
	await expect.poll(() => activeOf(editor)).toBe(last);
	await expect.poll(() => inView(last, list)).toBe(true);
});

test.each(['ltr', 'rtl'] as const)(
	'the callout icons: the arrow toward the next one moves to it (%s)',
	async (dir) => {
		await mount([{ type: 'callout', data: { icon: '💡' }, runs: [{ text: 'Note' }] }], { dir });
		await userEvent.click(shown('[data-edytor-callout-icon]')!);
		await expect
			.poll(() => document.activeElement?.getAttribute('data-testid'))
			.toBe('callout-icons');
		const menu = shown('[data-testid="callout-icons"]')!;
		const choices = all('[data-edytor-callout-icon-choice]');
		await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}');
		await expect.poll(() => activeOf(menu)).toBe(choices[1]);
		expect(choices[1]!.dataset.highlighted).toBe('true');
		await userEvent.keyboard(dir === 'rtl' ? '{ArrowRight}' : '{ArrowLeft}');
		await expect.poll(() => activeOf(menu)).toBe(choices[0]);

		// A press elsewhere closes it.
		await userEvent.click(all('[data-edytor-content]').at(-1)!);
		await expect.poll(() => shown('[data-testid="callout-icons"]')).toBeNull();
	}
);

test('a block moved from the keyboard is announced in the language of the page', async () => {
	await mount(
		[
			{ type: 'heading', data: { level: 2 }, runs: [{ text: 'One' }] },
			{ type: 'paragraph', runs: [{ text: 'Two' }] }
		],
		{ i18n: { documentEditorMovedUp: (what: string) => `${what} monté` } }
	);
	await caretAtEnd();
	const mac = navigator.platform.startsWith('Mac');
	await userEvent.keyboard(
		mac
			? '{Meta>}{Shift>}{ArrowUp}{/Shift}{/Meta}'
			: '{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}'
	);
	await expect.poll(() => shown('[data-edytor-live]')?.textContent).toBe('Text monté');
});
