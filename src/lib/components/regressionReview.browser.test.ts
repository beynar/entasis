// What the shared drag engine, menu tree and field state took away from their owners while replacing
// older code, found by a second review (December 2026). Each worked in 0.42.1.
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { pickUp } from '$lib/testing/drag.test-helper.js';
import RegressionReviewHarness from './RegressionReviewHarness.test.svelte';

type Props = Parameters<typeof RegressionReviewHarness>[1];
const mount = (scenario: Props['scenario'], props: Partial<Props> = {}) =>
	render(RegressionReviewHarness, { props: { scenario, ...props } });
const button = (name: string) => page.getByRole('button', { name }).element() as HTMLElement;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const shown = () => document.querySelector('output')?.textContent;
const copy = () => document.querySelector<HTMLElement>('[popover="manual"][aria-hidden]');

describe('Popover and PopupMenu', () => {
	for (const scenario of ['popover', 'menu'] as const) {
		test(`openOnClick={false} holds for the trigger of a ${scenario}'s snippet`, async () => {
			await mount(scenario);
			const trigger = page.getByRole('button', { name: 'Open' });
			await userEvent.hover(trigger);
			await sleep(100);
			await userEvent.click(trigger);
			await sleep(200);
			expect(trigger.element().getAttribute('aria-expanded')).not.toBe('true');
		});
	}
});

describe('Tooltip', () => {
	test('defaultOpen shows on a trigger that comes later', async () => {
		await mount('tooltip');
		await userEvent.click(button('Show'));
		await expect.poll(() => document.querySelector('[role="tooltip"]')?.textContent).toBe('Hint');
	});
});

describe('Button', () => {
	test('a capture handler of its own does not let a loading button be clicked', async () => {
		const calls: unknown[] = [];
		await mount('button', { calls, props: { loading: true } });
		button('Save').click();
		expect(calls).toEqual(['capture']);
	});
});

describe('Fields', () => {
	test('validationMode set after mount is followed', async () => {
		await mount('timing');
		await userEvent.click(button('Validate on change'));
		await userEvent.type(document.querySelector('input')!, 'no');
		await expect.poll(shown).not.toBe('[]');
	});

	test('a short date pasted over another leaves none of its digits', async () => {
		await mount('date', { props: { defaultValue: new Date(2025, 5, 15) } });
		const input = page.getByRole('textbox', { name: 'Day' }).element() as HTMLInputElement;
		const before = input.value;
		expect(before).toContain('2025');
		input.focus();
		input.select();
		const data = new DataTransfer();
		const pasted = before.replace('2025', '26').replace('06', '6').replace('15', '9');
		data.setData('text/plain', pasted);
		const event = new InputEvent('beforeinput', {
			inputType: 'insertFromPaste',
			data: pasted,
			dataTransfer: data,
			bubbles: true,
			cancelable: true
		});
		if (input.dispatchEvent(event)) {
			input.setRangeText(pasted, 0, input.value.length, 'end');
			input.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
		}
		await sleep(50);
		expect(input.value).toBe(before.replace('2025', '26').replace('15', '09'));
	});

	test('a TextArea taller than its own max-height scrolls from the start', async () => {
		await mount('text-area');
		const input = document.querySelector('textarea')!;
		expect(input.clientHeight).toBeLessThanOrEqual(60);
		expect(getComputedStyle(input).overflowY).not.toBe('hidden');
	});
});

describe('JsonEditor rows', () => {
	const rows = () => document.querySelectorAll<HTMLElement>('[data-dnd-handle]');

	const bottom = () => {
		const last = [...rows()].at(-1)!.getBoundingClientRect();
		return { x: last.left, y: last.bottom + 20 };
	};

	test('a row held while the list gets shorter lands inside it', async () => {
		await mount('json');
		const held = await pickUp(rows()[0]!);
		await held.over(bottom);
		button('Keep two').click();
		await sleep(50);
		await held.drop();
		expect(JSON.parse(shown()!)).toEqual(['second', 'first']);
	});

	test('a row that leaves while it is held adds nothing', async () => {
		await mount('json');
		const held = await pickUp(rows()[2]!);
		button('Keep one').click();
		await sleep(50);
		await held.over(bottom);
		expect(rows()).toHaveLength(1);
		await held.drop();
		expect(JSON.parse(shown()!)).toEqual(['only']);
	});

	test('its drag selects no text', async () => {
		await mount('json');
		const held = await pickUp(rows()[0]!);
		const selection = new Event('selectstart', { bubbles: true, cancelable: true });
		rows()[1]!.closest('li')!.dispatchEvent(selection);
		expect(selection.defaultPrevented).toBe(true);
		await held.drop();
	});
});

const ZOOM = Object.getOwnPropertyDescriptor(Element.prototype, 'currentCSSZoom');
const NO_ZOOM = { configurable: true, get: () => undefined };

describe('SortableList drags', () => {
	const row = (id: string) => document.querySelector<HTMLElement>(`[data-dnd-item="${id}"]`)!;

	test('a long hold is no click, a slow tap is one', async () => {
		const calls: unknown[] = [];
		await mount('list', { calls });
		for (const [hold, clicks] of [
			[700, 0],
			[300, 1]
		]) {
			const pressed = row('a').querySelector('span')!;
			const { left, top } = pressed.getBoundingClientRect();
			const fire = (type: string) =>
				pressed.dispatchEvent(
					new PointerEvent(type, {
						bubbles: true,
						cancelable: true,
						pointerId: 78,
						pointerType: 'touch',
						buttons: type === 'pointerup' ? 0 : 1,
						clientX: left + 8,
						clientY: top + 8
					})
				);
			fire('pointerdown');
			await sleep(hold!);
			fire('pointerup');
			pressed.dispatchEvent(
				new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })
			);
			expect(calls).toHaveLength(clicks!);
			await sleep(50);
		}
	});

	test.each([true, false])(
		'the copy has the size of its row in a zoomed page (currentCSSZoom: %s)',
		async (told) => {
			// WebKit on Linux does not have it.
			if (!told) Object.defineProperty(Element.prototype, 'currentCSSZoom', NO_ZOOM);
			try {
				await mount('list', { style: 'zoom: 1.5' });
				const { width, height } = row('a').getBoundingClientRect();
				const held = await pickUp(row('a'));
				const box = copy()!.getBoundingClientRect();
				expect(Math.abs(box.width - width)).toBeLessThan(1.5);
				expect(Math.abs(box.height - height)).toBeLessThan(1.5);
				await held.cancel();
			} finally {
				if (ZOOM) Object.defineProperty(Element.prototype, 'currentCSSZoom', ZOOM);
			}
		}
	);

	test('the copy does not take the place of the last row', async () => {
		await mount('list');
		const held = await pickUp(row('a'));
		expect(copy()).not.toBeNull();
		expect(row('c').matches(':last-child')).toBe(true);
		await held.cancel();
	});
});
