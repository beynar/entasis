import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { hydrate, tick, unmount } from 'svelte';
import HydrationForm from './HydrationForm.test.svelte';

declare module 'vitest/browser' {
	interface BrowserCommands {
		renderHydrationForm: () => Promise<string>;
	}
}

let html: string;
let host: HTMLElement;
let instance: ReturnType<typeof hydrate> | undefined;
const onChange = vi.fn();

beforeAll(async () => {
	html = await commands.renderHydrationForm();
});
beforeEach(() => {
	host = document.createElement('div');
	host.innerHTML = html;
	document.body.appendChild(host);
});
afterEach(async () => {
	if (instance) await unmount(instance);
	instance = undefined;
	host.remove();
});
const start = async (initial?: string) => {
	instance = hydrate(HydrationForm, { target: host, recover: false, props: { initial, onChange } });
	await tick();
};
const form = () => host.querySelector('form')!;
const input = (name: string) =>
	host.querySelector<HTMLInputElement>(
		name === 'amount'
			? 'input[role=spinbutton]'
			: name === 'query'
				? 'input[role=combobox]:not([name])'
				: `input[name="${name}"]:not([type=hidden])`
	)!;

test('an early edit of a nonempty field preserves its model, focus, selection and reset value', async () => {
	const el = input('draft');
	expect(el.value).toBe('Start');
	el.focus();
	el.setSelectionRange(el.value.length, el.value.length);
	await userEvent.keyboard('ing');
	el.setSelectionRange(2, 5);
	await start();
	expect(input('draft') === el).toBe(true);
	expect(document.activeElement === el).toBe(true);
	expect([el.value, el.selectionStart, el.selectionEnd]).toEqual(['Starting', 2, 5]);
	const root = el.closest('[id$="-field"]')!;
	expect(root.hasAttribute('data-focused')).toBe(true);
	expect(root.hasAttribute('data-dirty')).toBe(true);
	expect(onChange.mock.calls).toEqual([['draft', 'Starting']]);
	expect(new FormData(form()).get('draft')).toBe('Starting');
	form().reset();
	await expect.poll(() => el.value).toBe('Start');
	expect(root.hasAttribute('data-dirty')).toBe(false);
});

test('read-only fields and newer values from the parent win without callbacks', async () => {
	input('draft').value = 'Edited';
	input('locked').value = 'Ignored';
	await start('Changed');
	expect(input('draft').value).toBe('Changed');
	expect(input('locked').value).toBe('Fixed');
	expect(onChange).not.toHaveBeenCalled();
});

test('all seven controls publish the accepted draft only once', async () => {
	const drafts = {
		draft: 'Type',
		fruit: 'ban',
		query: 'ban',
		amount: '425',
		start: '09:32',
		day: '12/12/2026',
		ink: '#abcdef'
	};
	for (const [name, value] of Object.entries(drafts)) input(name).value = value;
	await start();
	for (const [name, value] of Object.entries(drafts)) expect(input(name).value, name).toBe(value);
	expect(Object.fromEntries(onChange.mock.calls)).toEqual({
		...drafts,
		amount: 425,
		start: 34320000,
		day: new Date(2026, 11, 12)
	});
	expect(onChange).toHaveBeenCalledTimes(7);
});

for (const [name, text] of [
	['amount', '-'],
	['start', '09'],
	['day', '12/'],
	['ink', '#af']
]) {
	test('retains the focused, incomplete ' + name + ' draft', async () => {
		const el = input(name);
		el.focus();
		await userEvent.keyboard(text);
		expect(el.value).toBe(text);
		await start();
		expect(document.activeElement === el).toBe(true);
		expect(el.value).toBe(text);
	});
}

test('inactive submit and reset buttons gain focusability during hydration and later reactivate', async () => {
	const submit = host.querySelector<HTMLButtonElement>('button[type=submit]')!;
	const reset = host.querySelector<HTMLButtonElement>('button[type=reset]')!;
	const actions: string[] = [];
	const record = (event: Event) => {
		event.preventDefault();
		actions.push(event.type);
	};
	form().addEventListener('submit', record);
	form().addEventListener('reset', record);
	expect([submit.disabled, reset.disabled]).toEqual([true, true]);
	submit.click();
	reset.click();
	input('draft').focus();
	await userEvent.keyboard('{Enter}');
	expect(actions).toEqual([]);
	await start();
	for (const element of [submit, reset]) {
		expect(element.disabled).toBe(false);
		expect(element.getAttribute('aria-disabled')).toBe('true');
		element.focus();
		expect(document.activeElement === element).toBe(true);
		element.click();
	}
	input('draft').focus();
	await userEvent.keyboard('{Enter}');
	expect(actions).toEqual([]);
	host.querySelector<HTMLButtonElement>('button[data-enable]')!.click();
	await tick();
	submit.click();
	reset.click();
	expect(actions).toEqual(['submit', 'reset']);
});
