// The input follows a value that arrives from outside, and leaves what a person is typing alone.
import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import TimeInputValueHarness from './TimeInputValueHarness.test.svelte';

const field = () => page.getByRole('textbox', { name: 'Field', exact: true });
const press = (id: string) => (page.getByTestId(id).element() as HTMLElement).click();

test('a value set after mounting shows in the input', async () => {
	await render(TimeInputValueHarness);
	await expect.element(field()).toHaveValue('');
	press('noon');
	await expect.element(field()).toHaveValue('12:00');
});

test('midnight shows, and clearing the value empties the input', async () => {
	await render(TimeInputValueHarness, { props: { value: 3600000 } });
	await expect.element(field()).toHaveValue('01:00');
	press('midnight');
	await expect.element(field()).toHaveValue('00:00');
	press('clear');
	await expect.element(field()).toHaveValue('');
});

test('a value in another unit shows in the format asked for', async () => {
	await render(TimeInputValueHarness, {
		props: { as: 'millisecondSinceMidnight', format: 'HH:MM:SS' }
	});
	press('noon');
	await expect.element(field()).toHaveValue('12:00:00');
});

test('a new format applies after a user edit, even when the time itself is unchanged', async () => {
	const view = await render(TimeInputValueHarness);
	await userEvent.fill(field(), '10:25');
	(field().element() as HTMLInputElement).blur();
	await expect.element(field()).toHaveValue('10:25');
	await view.rerender({ format: 'HH:MM:SS' });
	await expect.element(field()).toHaveValue('10:25:00');
});

test('a value a Form receives after mounting shows in its field', async () => {
	await render(TimeInputValueHarness);
	const inForm = page.getByRole('textbox', { name: 'Form field' });
	await expect.element(inForm).toHaveValue('');
	press('form-now');
	await expect.element(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Set');
	await expect.element(inForm).toHaveValue('09:30');
});

test('the initial value of a Form shows in its field', async () => {
	await render(TimeInputValueHarness, { props: { formStart: 8 * 3600000 } });
	await expect.element(page.getByRole('textbox', { name: 'Form field' })).toHaveValue('08:00');
});

test('a value set while the field has focus waits for it to leave', async () => {
	await render(TimeInputValueHarness);
	await userEvent.click(field());
	await userEvent.keyboard('08');
	await expect.element(field()).toHaveValue('08');
	press('noon');
	await expect.element(page.getByTestId('value')).toHaveTextContent('43200000');
	await expect.element(field()).toHaveValue('08');
	(field().element() as HTMLElement).blur();
	await expect.element(field()).toHaveValue('12:00');
});

test('what a person typed stays as typed when they leave', async () => {
	await render(TimeInputValueHarness);
	await userEvent.click(field());
	await userEvent.keyboard('08');
	(field().element() as HTMLElement).blur();
	await expect.element(page.getByTestId('value')).toHaveTextContent('28800000');
	await expect.element(field()).toHaveValue('08');
});

test('emptying the input and leaving does not write midnight back', async () => {
	await render(TimeInputValueHarness, { props: { value: 3600000 } });
	await userEvent.click(field());
	await userEvent.clear(field());
	await expect.element(page.getByTestId('value')).toHaveTextContent('null');
	(field().element() as HTMLElement).blur();
	await expect.element(field()).toHaveValue('');
});

const wheel = (name: string) =>
	page.getByRole('listbox', { name, exact: true }).element() as HTMLElement;
const selected = (name: string) =>
	wheel(name).querySelector<HTMLElement>('[aria-selected="true"]')!;

test('the picker opens centered on both segments without taking focus from the input', async () => {
	await render(TimeInputValueHarness, { props: { value: 11.5 * 3600000 } });
	await userEvent.click(field());
	for (const [name, text] of [
		['Hour', '11'],
		['Minute', '30']
	]) {
		await expect.poll(() => selected(name)?.textContent).toBe(text);
		const viewport = wheel(name).getBoundingClientRect();
		const item = selected(name).getBoundingClientRect();
		expect(item.height).toBeGreaterThan(0);
		expect(Math.abs(viewport.top + viewport.height / 2 - item.top - item.height / 2)).toBeLessThan(
			1
		);
	}
	expect(document.activeElement).toBe(field().element());
});

test('selecting midnight in an empty picker is explicit, and Escape restores focus', async () => {
	await render(TimeInputValueHarness);
	(field().element() as HTMLElement).focus();
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(() => document.activeElement === wheel('Hour')).toBe(true);
	await expect.element(field()).toHaveValue('');
	await userEvent.keyboard('{Enter}');
	await expect.element(field()).toHaveValue('00:00');
	await userEvent.keyboard('{ArrowDown}{Tab}');
	await expect.poll(() => document.activeElement === wheel('Minute')).toBe(true);
	await userEvent.keyboard('{ArrowUp}');
	await expect.element(field()).toHaveValue('01:59');
	await expect.element(page.getByTestId('value')).toHaveTextContent('7140000');
	await userEvent.keyboard('{Escape}');
	await expect.poll(() => document.activeElement).toBe(field().element());
});

test('the wheels honor custom bounds without changing the length of an hour', async () => {
	await render(TimeInputValueHarness, {
		props: {
			value: 570,
			as: 'minuteSinceMidnight',
			minValues: { hours: 8, minutes: 15 },
			maxValues: { hours: 16, minutes: 45 }
		}
	});
	await expect.element(field()).toHaveValue('09:30');
	await userEvent.click(field());
	await expect.poll(() => selected('Minute').textContent).toBe('30');
	wheel('Minute').focus();
	await userEvent.keyboard('{End}{ArrowDown}');
	await expect.element(field()).toHaveValue('09:45');
	await expect.element(page.getByTestId('value')).toHaveTextContent('585');
	wheel('Hour').focus();
	await userEvent.keyboard('{Home}{ArrowUp}');
	await expect.element(field()).toHaveValue('08:45');
});

test('seconds, fractional seconds and AM/PM work independently', async () => {
	await render(TimeInputValueHarness, { props: { value: 45045500, format: 'HH:MM:SS.MSS AA' } });
	await userEvent.click(field());
	await expect.poll(() => selected('Second').textContent).toBe('45');
	expect(selected('ms').textContent).toBe('500');
	expect(selected('AM/PM').textContent).toBe('PM');
	wheel('Second').focus();
	await userEvent.keyboard('{ArrowUp}');
	await expect.element(page.getByTestId('value')).toHaveTextContent('45044500');
	wheel('AM/PM').focus();
	await userEvent.keyboard('{Home}');
	await expect.element(page.getByTestId('value')).toHaveTextContent('1844500');
	expect(document.querySelectorAll('dialog[open] [role=option]').length).toBeLessThan(36);
});

test('a read-only popup cannot change the text or the bound value', async () => {
	await render(TimeInputValueHarness, { props: { value: 3600000, readOnly: true } });
	await userEvent.click(field());
	await expect.poll(() => wheel('Hour').getAttribute('aria-readonly')).toBe('true');
	await userEvent.click(wheel('Hour').querySelector<HTMLElement>('[data-row="2"]')!);
	await userEvent.keyboard('{End}');
	await expect.element(field()).toHaveValue('01:00');
	await expect.element(page.getByTestId('value')).toHaveTextContent('3600000');
});

test('typing right after the click that opens the picker goes in the input', async () => {
	await render(TimeInputValueHarness);
	await userEvent.click(field());
	await userEvent.keyboard('0930');
	await expect.element(field()).toHaveValue('09:30');
	await expect.element(page.getByTestId('value')).toHaveTextContent('34200000');
});

test('a value typed, moved from outside and moved back shows again', async () => {
	await render(TimeInputValueHarness);
	await userEvent.click(field());
	await userEvent.keyboard('12:00');
	(field().element() as HTMLElement).blur();
	press('midnight');
	await expect.element(field()).toHaveValue('00:00');
	press('noon');
	await expect.element(field()).toHaveValue('12:00');
});

test('typing, tapping and scrolling the open picker share one value with reduced motion', async () => {
	await render(TimeInputValueHarness, { props: { reduceMotion: true } });
	await userEvent.click(field());
	await userEvent.keyboard('0930');
	await expect.poll(() => selected('Minute').textContent).toBe('30');
	await userEvent.click(wheel('Minute').querySelector<HTMLElement>('[data-row="32"]')!);
	await expect.element(field()).toHaveValue('09:32');
	expect(document.activeElement).toBe(wheel('Minute'));
	wheel('Hour').dispatchEvent(
		new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true })
	);
	await expect.element(field()).toHaveValue('10:32');
	expect(selected('Hour').style.opacity).toBe('1');
	await userEvent.keyboard('{Escape}');
	await expect.poll(() => document.activeElement).toBe(field().element());
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(() => selected('Hour').textContent).toBe('10');
	expect(selected('Minute').textContent).toBe('32');
});
