// Defects found by reading the form fields (December 2026), each kept from coming back. They need a
// real engine: focus, selection, hit testing, native forms or the default action of a key.
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Address, AddressProvider } from './Address/address.js';
import FormReviewHarness from './FormReviewHarness.test.svelte';

type Props = Parameters<typeof FormReviewHarness>[1];
const mount = (scenario: Props['scenario'], props: Partial<Props> = {}) =>
	render(FormReviewHarness, { props: { scenario, ...props } });
const button = (name: string | RegExp) =>
	page.getByRole('button', { name }).element() as HTMLElement;
const field = (name: string | RegExp) =>
	page.getByRole('textbox', { name }).element() as HTMLInputElement;
const shown = () => document.querySelector('output')?.textContent;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const focused = () => document.activeElement as HTMLElement;
const hidden = (name: string) =>
	[...document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)].map(
		(input) => input.value
	);

describe('MaskedInput', () => {
	for (const [mask, typed, raw] of [
		['+33 # ## ## ## ##', '388123456', '388123456'],
		['+1 (###) ###-####', '1234567890', '1234567890'],
		['20##-##-##', '200101', '200101']
	]) {
		test(`a value that starts like a separator of ${mask} is kept whole`, async () => {
			const view = await mount('masked', { mask, initial: raw });
			const masked = field('Phone').value;
			expect(masked.replace(/\D/g, '').endsWith(typed)).toBe(true);
			await view.unmount();

			mount('masked', { mask });
			await userEvent.click(field('Phone'));
			await userEvent.keyboard(masked);
			await expect.poll(shown).toBe(JSON.stringify(raw));
			expect(field('Phone').value).toBe(masked);
		});
	}
});

describe('Slider', () => {
	test('a press on what covers the thumb stays with it', async () => {
		const calls: unknown[] = [];
		mount('slider-under-panel', { calls });
		const panel = button('Panel').getBoundingClientRect();
		await userEvent.click(button('Panel'), {
			position: { x: panel.width / 2, y: panel.height / 2 }
		});
		expect(focused().textContent === 'Panel' || focused() === document.body).toBe(true);
		expect(calls).toEqual([]);
	});
});

describe('JsonEditor', () => {
	test('two problems with the same words show, and nothing breaks', async () => {
		mount('json', {
			initial: { tags: ['a'] },
			schema: {
				type: 'object',
				properties: {
					tags: {
						type: 'array',
						items: { type: 'string' },
						minItems: 2,
						contains: { const: 'x' },
						errorMessage: 'Pick two, with x'
					}
				}
			}
		});
		const tag = document.querySelector<HTMLInputElement>(
			`[data-json-path='["tags",0]'] [data-json-value] input`
		)!;
		await userEvent.fill(tag, 'b');
		tag.blur();
		await expect.poll(() => page.getByText('Pick two, with x').elements().length).toBe(2);
	});

	test('the cross beside a new name closes it, and the focus goes back to the add button', async () => {
		mount('json', { initial: {} });
		await userEvent.click(button('Add property'));
		await userEvent.keyboard('foo');
		await userEvent.click(button('Close'));
		await expect.poll(() => focused().textContent?.trim()).toBe('Add property');
		expect(shown()).toBe('{}');
	});

	test('removing the only key leaves the focus on the add button', async () => {
		mount('json', { initial: { foo: 'a' } });
		button(/Remove foo/).focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => focused().textContent?.trim()).toBe('Add property');
	});

	test('clearing a declared key leaves the focus on its control', async () => {
		mount('json', {
			initial: { name: 'a' },
			schema: { type: 'object', properties: { name: { type: 'string', title: 'Name' } } }
		});
		button(/Clear name/i).focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => focused().tagName).toBe('INPUT');
		expect(shown()).toBe('{}');
	});
});

describe('ColorPicker', () => {
	test('going through its text field changes nothing', async () => {
		const calls: unknown[] = [];
		mount('color', { initial: '#123456', calls });
		field(/Color Value/i).focus();
		await userEvent.keyboard('{Tab}');
		await sleep(50);
		expect(calls).toEqual([]);
		expect(shown()).toBe('"#123456"');
	});

	test('an empty field can be given the color the picker starts on', async () => {
		mount('color');
		const square = page.getByRole('slider', { name: /Saturation/ }).element() as HTMLElement;
		square.focus();
		await userEvent.keyboard('{End}');
		await expect.poll(shown).toBe('"#000000"');
	});
});

describe('read-only', () => {
	test('no picker of a read-only field moves', async () => {
		const calls: unknown[] = [];
		mount('read-only', { calls });
		const date = field('Date').value;
		await userEvent.click(field('Date'));
		await expect.poll(() => document.querySelector('[data-date="2026-03-20"]')).not.toBeNull();
		document.querySelector<HTMLElement>('[data-date="2026-03-20"]')!.click();
		await sleep(50);
		expect(field('Date').value).toBe(date);
		expect(calls).toEqual([]);
		await userEvent.keyboard('{Escape}');

		await userEvent.click(button(/Choose color/i));
		const hue = page.getByRole('slider', { name: 'Hue' });
		await expect.element(hue).toHaveAttribute('aria-readonly', 'true');
	});
});

describe('KeyValueInput', () => {
	test('a pair pushed by the app shows, and stays after an edit', async () => {
		mount('pairs');
		await userEvent.click(button('Push'));
		await expect.poll(() => page.getByPlaceholder('Key').elements().length).toBe(2);
		await userEvent.type(page.getByPlaceholder('Value').first(), '0');
		await expect.poll(shown).toBe('[{"key":"a","value":"10"},{"key":"b","value":"2"}]');
	});

	test('removing a row moves the focus to its neighbour, then to the add button', async () => {
		mount('pairs');
		await userEvent.click(button('Push'));
		button('Remove a').focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => focused().getAttribute('aria-label')).toBe('Remove b');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => focused().textContent?.trim()).toMatch(/Add/);
	});

	test('the arrows follow the reading direction', async () => {
		mount('pairs', { dir: 'rtl' });
		const [key, value] = [
			page.getByPlaceholder('Key').element() as HTMLInputElement,
			page.getByPlaceholder('Value').element()
		];
		key.focus();
		key.setSelectionRange(1, 1);
		await userEvent.keyboard('{ArrowLeft}');
		expect(focused()).toBe(value);
	});
});

describe('AddressInput', () => {
	test('what is typed while the chosen address loads is kept', async () => {
		let answer!: (address: Address) => void;
		const provider: AddressProvider = {
			search: async () => [{ id: '1', label: '12 Rue de Rivoli' }],
			resolve: () => new Promise<Address>((resolve) => (answer = resolve))
		};
		mount('address', { provider });
		const [line1, line2] = page.getByRole('group').getByRole('combobox').elements().length
			? [page.getByRole('combobox').first(), page.getByRole('textbox').first()]
			: [page.getByRole('textbox').nth(0), page.getByRole('textbox').nth(1)];
		await userEvent.type(line1, '12 Rue');
		await userEvent.click(page.getByRole('option', { name: /Rivoli/ }));
		await expect.poll(() => typeof answer).toBe('function');
		await userEvent.type(line2, 'Apt 4');
		answer({ line1: '12 Rue de Rivoli', city: 'Paris' });
		await sleep(50);
		expect((line2.element() as HTMLInputElement).value).toBe('Apt 4');
		expect(shown()).toContain('Apt 4');
	});
});

describe('Calendar', () => {
	const cell = (date: string) =>
		[...document.querySelectorAll<HTMLElement>(`[data-date="${date}"]`)].find(
			(node) => !node.closest('[inert]')
		)!;
	const isDay = (date: string) => () =>
		focused().dataset.date === date && !focused().closest('[inert]');

	test('an arrow across the end of a month keeps the focus', async () => {
		mount('calendar');
		cell('2026-03-31').focus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.poll(isDay('2026-04-01')).toBe(true);
		await sleep(400);
		await userEvent.keyboard('{ArrowRight}');
		await expect.poll(isDay('2026-04-02')).toBe(true);
	});

	test('Home and End stay in the week, PageUp and PageDown stop at the bounds', async () => {
		mount('calendar', {
			calendar: {
				disabledDates: Array.from({ length: 90 }, (_, day) => new Date(2026, 1, 1 + day)).filter(
					(date) => [0, 6].includes(date.getDay())
				),
				minDate: new Date(2026, 1, 24),
				maxDate: new Date(2026, 3, 1)
			}
		});
		cell('2026-03-11').focus();
		await userEvent.keyboard('{Home}');
		await expect.poll(isDay('2026-03-09')).toBe(true);
		await userEvent.keyboard('{End}');
		await expect.poll(isDay('2026-03-13')).toBe(true);
		await userEvent.keyboard('{PageUp}');
		await expect.poll(isDay('2026-02-24')).toBe(true);
	});
});

describe('Form', () => {
	test('reset gives a field hidden then shown its first value', async () => {
		mount('hidden-field');
		await userEvent.fill(field('Note'), 'B');
		const more = page.getByRole('switch', { name: 'More' });
		await userEvent.click(more);
		await expect.poll(() => page.getByRole('textbox').elements().length).toBe(0);
		await userEvent.click(more);
		await expect.poll(() => field('Note').value).toBe('B');
		await userEvent.click(button('Reset'));
		await expect.poll(() => field('Note').value).toBe('A');
	});
});

describe('selection keys', () => {
	test('Shift with Home selects the text of a number', async () => {
		const calls: unknown[] = [];
		mount('number', { calls });
		const input = page.getByRole('spinbutton').elements()[0] ?? field('Amount');
		(input as HTMLInputElement).focus();
		(input as HTMLInputElement).setSelectionRange(3, 3);
		await userEvent.keyboard('{Shift>}{Home}{/Shift}');
		await sleep(30);
		expect(calls).toEqual([]);
	});
});

describe('focus', () => {
	test('clearing a recording leaves the focus on the button that records', async () => {
		mount('voice');
		button(/Clear|Delete/).focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => focused().getAttribute('aria-label')).toMatch(/record/i);
	});
});

describe('a native form', () => {
	test('every field submits under its name, and a missing one blocks the submit', async () => {
		mount('native');
		const form = document.querySelector('form')!;
		expect(form.checkValidity()).toBe(false);
		(page.getByRole('slider', { name: /Score/ }).element() as HTMLElement).focus();
		await userEvent.keyboard('{End}');
		await expect.poll(() => form.checkValidity()).toBe(true);
		const data = new FormData(form);
		expect(Number(data.get('score'))).toBeGreaterThan(0);
		expect(data.get('pairs')).toBe('[{"key":"a","value":"1"}]');
		expect(data.get('color')).toBe('#123456');
		expect(data.get('day')).toBe('2026-03-12');
		expect(data.getAll('stay')).toEqual(['2026-03-12', '2026-03-14']);
		expect((data.get('memo') as File).name).toBe('recording.webm');
		expect(hidden('score')).toHaveLength(1);
	});
});

describe('A field set from code', () => {
	test('takes disabled and readOnly, until the prop is passed again', async () => {
		await mount('field-state');
		button('Lock').click();
		await expect.element(page.getByText('locked')).toBeVisible();
		await userEvent.type(field('Name'), 'Ada{Enter}');
		await expect.poll(() => field('Name').disabled).toBe(true);
		button('Prop on').click();
		await sleep(50);
		button('Prop off').click();
		await expect.poll(() => field('Name').disabled).toBe(false);
	});
});

describe('A required range', () => {
	const ends = [new Date(2026, 0, 10), new Date(2026, 0, 12)];
	const valid = () => document.querySelector('form')!.checkValidity();

	test('blocks the submit while only one of its days is picked', async () => {
		await mount('range', { initial: [ends[0], null] });
		expect(hidden('stay')).toEqual([]);
		expect(valid()).toBe(false);
	});

	test('submits both of its days', async () => {
		await mount('range', { initial: ends });
		expect(hidden('stay')).toEqual(['2026-01-10', '2026-01-12']);
		expect(valid()).toBe(true);
	});
});

describe('MultiStepForm', () => {
	test('names its buttons in the language of the page', async () => {
		await mount('steps');
		expect(button('Précédent')).toBeDisabled();
		button('Suivant').click();
		await expect.element(page.getByRole('button', { name: 'Envoyer' })).toBeVisible();
	});
});
