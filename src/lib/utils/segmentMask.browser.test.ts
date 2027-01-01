import { Maskito } from '@maskito/core';
import { afterEach, describe, expect, it } from 'vitest';
import {
	dateSegments,
	type DateOnlyFormat
} from '../components/Form/DateInput/dateInput.format.js';
import {
	hasPeriod,
	timeSegments,
	type TimeFormat
} from '../components/Form/TimeInput/timeInputValue.js';
import { segmentMask } from './segmentMask.js';

let input: HTMLInputElement;
let maskito: Maskito;

afterEach(() => {
	maskito.destroy();
	input.remove();
});

function mount(options: ReturnType<typeof segmentMask>, value = '') {
	input = document.createElement('input');
	document.body.append(input);
	maskito = new Maskito(input, options);
	input.value = value;
	input.focus();
}

const date = (format: DateOnlyFormat, value = '', separator = '/') =>
	mount(segmentMask(dateSegments(format, separator)), value);
const time = (format: TimeFormat, value = '', bounds = {}) =>
	mount(segmentMask(timeSegments(format, bounds), hasPeriod(format)), value);
const both = (value = '') =>
	mount(
		segmentMask([...dateSegments('dd/mm/yyyy', '/'), ...timeSegments('HH:MM', { separator: ' ' })]),
		value
	);

/** What a browser does for one edit: `beforeinput`, the edit unless it was taken over, `input`. */
function edit(inputType: string, data: string | null = null) {
	let [from, to] = [input.selectionStart!, input.selectionEnd!];
	const init = { inputType, data, bubbles: true, cancelable: true };
	if (!input.dispatchEvent(new InputEvent('beforeinput', init))) return;
	if (from === to && inputType === 'deleteContentBackward') from = Math.max(0, from - 1);
	if (from === to && inputType === 'deleteContentForward') to += 1;
	input.setRangeText(data ?? '', from, Math.min(to, input.value.length), 'end');
	input.dispatchEvent(new InputEvent('input', init));
}
const type = (text: string) => [...text].forEach((key) => edit('insertText', key));
const paste = (text: string) => edit('insertText', text);
const backspace = (times = 1) => {
	for (let index = 0; index < times; index++) edit('deleteContentBackward');
};
const select = (from: number, to = from) => input.setSelectionRange(from, to);
const shown = () =>
	`${input.value.slice(0, input.selectionStart!)}|${input.value.slice(input.selectionStart!)}`;

describe('dates', () => {
	it.each([
		['31122024', '31/12/2024|'],
		['4', '04|'],
		['49', '04/09|'],
		['392', '03/09/2|'],
		['1/2/2024', '01/02/2024|'],
		['00', '0|'],
		['2913', '29/1|'],
		['31022024', '02/03/2024|']
	])('typing %s gives %s', (keys, text) => {
		date('dd/mm/yyyy');
		type(keys);
		expect(shown()).toBe(text);
	});

	it.each<[DateOnlyFormat, string, string, string]>([
		['mm/dd/yyyy', '.', '12312024', '12.31.2024|'],
		['yyyy/mm/dd', '-', '2024229', '2024-02-29|'],
		['mm/yy', '/', '725', '07/25|'],
		['yyyy/mm', ' - ', '20253', '2025 - 03|'],
		['yyyy', '/', '2025', '2025|']
	])('follows %s with %s', (format, separator, keys, text) => {
		date(format, '', separator);
		type(keys);
		expect(shown()).toBe(text);
	});

	it('leaves zeros where digits are removed before others', () => {
		date('dd/mm/yyyy', '12/05/2024');
		select(5);
		backspace();
		expect(shown()).toBe('12/0|1/2024');
		select(10);
		backspace(4);
		expect(shown()).toBe('12/01|');
	});

	it('types over a separator without losing what follows', () => {
		date('dd/mm/yyyy', '12/05/2024');
		select(2, 3);
		type('7');
		expect(shown()).toBe('12/07/|2024');
	});

	it.each(['1/2/2025', '01.02.2025', '01/02/2025', '０１／０２／２０２５'])(
		'puts a pasted %s in place of the date',
		(text) => {
			date('dd/mm/yyyy', '12/05/2024');
			paste(text);
			expect(shown()).toBe('01/02/2025|');
		}
	);
});

describe('dates with an hour', () => {
	it('types both in one go', () => {
		both();
		type('3112202495');
		expect(shown()).toBe('31/12/2024 09:5|');
	});

	it('pastes both, and keeps the hour when only a date is pasted', () => {
		both();
		paste('1/2/2025 9:05');
		expect(shown()).toBe('01/02/2025 09:05|');
		paste('3/4/2026');
		expect(input.value).toBe('03/04/2026 09:05');
	});
});

describe('hours', () => {
	it.each<[TimeFormat, string, string]>([
		['HH:MM', '1230', '12:30|'],
		['HH:MM', '9', '09|'],
		['HH:MM', '9305', '09:30|'],
		['HH:MM', '1275', '12:07|'],
		['HH:MM:SS.MSS', '235959999', '23:59:59.999|'],
		['MM:SS', '75', '07:5|'],
		['HH AA', '9a', '09\u00a0AM|'],
		['HH:MM AA', '1130p', '11:30\u00a0PM|']
	])('%s: typing %s gives %s', (format, keys, text) => {
		time(format);
		type(keys);
		expect(shown()).toBe(text);
	});

	it('changes and removes the period in one key', () => {
		time('HH:MM AA', '10:30\u00a0AM');
		type('p');
		expect(input.value).toBe('10:30\u00a0PM');
		backspace();
		expect(shown()).toBe('10:30|');
	});

	it('refuses what is out of bounds', () => {
		time('HH:MM', '', { min: { hours: 8 }, max: { hours: 18, minutes: 45 } });
		type('07');
		expect(input.value).toBe('0');
		type('8');
		type('50');
		expect(input.value).toBe('08:05');
	});

	it('keeps the minutes when the hours change', () => {
		time('HH:MM', '19:45');
		select(0);
		type('2');
		expect(shown()).toBe('2|0:45');
	});
});
