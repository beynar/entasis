// The `rich-text` and `json` inputs of a form, from the form's first frame to the arrival of their
// editors: nothing moves, nothing is lost, and a submit does not slip through in between.
import { hydrate, tick, unmount } from 'svelte';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import FormEditorsHarness from './FormEditorsHarness.test.svelte';
import { jsonEditor, richTextEditor } from './form.editors.js';
import type { JsonSchema } from '../JsonEditor/index.js';
import type { FormInputs } from './form.js';

declare module 'vitest/browser' {
	interface BrowserCommands {
		renderFormEditors: (inputs: FormInputs) => Promise<string>;
	}
}

const sources = [richTextEditor, jsonEditor] as const;

/** Puts the page back to before its first form with an editor. `arrive` lets the editors in. */
const hold = () => {
	const arrivals: (() => void)[] = [];
	const refusals: (() => void)[] = [];
	for (const source of sources) {
		const editor = source.current;
		source.current = null;
		let pending: Promise<void> | undefined;
		vi.spyOn(source, 'load').mockImplementation(
			() =>
				(pending ??= new Promise<void>((resolve, reject) => {
					arrivals.push(() => {
						source.current = editor as never;
						resolve();
					});
					refusals.push(() => {
						pending = undefined;
						reject(new Error('offline'));
					});
				}))
		);
	}
	const settle = async (list: (() => void)[]) => {
		list.splice(0).forEach((run) => run());
		await tick();
		await new Promise((resolve) => setTimeout(resolve, 50));
	};
	return { arrive: () => settle(arrivals), refuse: () => settle(refusals) };
};

const there: unknown[] = [];
beforeAll(async () => {
	for (const source of sources) {
		await source.load();
		there.push(source.current);
	}
});
afterEach(() => {
	vi.restoreAllMocks();
	sources.forEach((source, index) => (source.current = there[index] as never));
});

const formHeight = () => document.querySelector('[role="form"]')!.getBoundingClientRect().height;
const editable = () => document.querySelector<HTMLElement>('[data-rich-text-input-editor]');
const tree = () => document.querySelector<HTMLElement>('[data-slot="json-editor-tree"]');
const send = () => page.getByRole('button', { name: 'Send' });

const PERSON: JsonSchema = {
	type: 'object',
	required: ['name'],
	properties: {
		name: { type: 'string', title: 'Name' },
		age: { type: 'integer', title: 'Age' }
	}
};

describe('nothing moves when the editor arrives', () => {
	const long = Array.from({ length: 6 }, (_, index) => `Paragraph ${index + 1}`).join('\n\n');
	const wrapping = 'A sentence long enough to go over several lines. '.repeat(12).trim();
	test.each<[string, FormInputs[string]]>([
		['an empty text', { type: 'rich-text', label: 'Notes' }],
		['a small text', { type: 'rich-text', label: 'Notes', size: 'small', defaultValue: 'Hi' }],
		['a large text', { type: 'rich-text', label: 'Notes', size: 'large', defaultValue: 'Hi' }],
		['paragraphs', { type: 'rich-text', label: 'Notes', defaultValue: long }],
		['long lines', { type: 'rich-text', label: 'Notes', defaultValue: wrapping }],
		['a capped height', { type: 'rich-text', label: 'Notes', defaultValue: long, maxHeight: 120 }],
		['a fixed toolbar', { type: 'rich-text', label: 'Notes', toolbar: 'fixed' }],
		['a read-only text', { type: 'rich-text', label: 'N', readOnly: true, toolbar: 'fixed' }],
		['an empty JSON', { type: 'json', label: 'Config' }],
		['free JSON', { type: 'json', label: 'C', defaultValue: { a: 1, b: { c: [1, 2], d: 'x' } } }],
		['a JSON list', { type: 'json', label: 'C', defaultValue: [1, 2, 3] }],
		['JSON with a schema', { type: 'json', label: 'C', schema: PERSON }],
		['JSON without its toolbar', { type: 'json', label: 'C', schema: PERSON, controls: false }],
		['a normal size', { type: 'json', label: 'C', schema: PERSON, size: 'normal' }],
		['a large size', { type: 'json', label: 'C', size: 'large', defaultValue: { a: { b: 1 } } }],
		['loose rows', { type: 'json', label: 'C', schema: PERSON, density: 'comfortable' }],
		['read-only JSON', { type: 'json', label: 'C', readOnly: true, defaultValue: { a: 1 } }]
	])('%s', async (_, input) => {
		const { arrive } = hold();
		await render(FormEditorsHarness, { props: { inputs: { value: input } } });
		expect(editable() ?? tree()).toBeNull();
		const before = formHeight();
		await arrive();
		expect(editable() ?? tree()).not.toBeNull();
		expect(formHeight()).toBe(before);
	});
});

describe('before the editor is there', () => {
	test('the form has its value, and sends it', async () => {
		hold();
		const onSubmit = vi.fn();
		await render(FormEditorsHarness, {
			props: {
				inputs: {
					notes: { type: 'rich-text', label: 'Notes', defaultValue: '**Hi**' },
					title: { type: 'text', label: 'Title', defaultValue: 'T' }
				},
				onSubmit
			}
		});
		await expect.element(page.getByText('Notes')).toBeVisible();
		await send().click();
		await expect.poll(() => onSubmit.mock.lastCall?.[0]).toEqual({ notes: '**Hi**', title: 'T' });
	});

	test('an empty required text stops the submit', async () => {
		const { arrive } = hold();
		const onSubmit = vi.fn();
		await render(FormEditorsHarness, {
			props: { inputs: { notes: { type: 'rich-text', label: 'Notes', required: true } }, onSubmit }
		});
		await send().click();
		await expect.element(page.getByText('This field is required')).toBeVisible();
		await arrive();
		await expect.element(page.getByText('This field is required')).toBeVisible();
		await userEvent.type(editable()!, 'Hello');
		await send().click();
		await expect.poll(() => onSubmit.mock.lastCall?.[0]).toEqual({ notes: 'Hello' });
	});

	test('a submit waits for the JSON editor, which knows the schema', async () => {
		const { arrive } = hold();
		const onSubmit = vi.fn();
		await render(FormEditorsHarness, {
			props: {
				inputs: { who: { type: 'json', label: 'Who', schema: PERSON, defaultValue: { age: 3 } } },
				onSubmit
			}
		});
		await send().click();
		await arrive();
		await expect.element(page.getByText('This field is required').first()).toBeVisible();
		expect(onSubmit).not.toHaveBeenCalled();
		await userEvent.type(
			document.querySelector<HTMLInputElement>(`[data-json-path='["name"]'] input`)!,
			'Ada'
		);
		await send().click();
		await expect.poll(() => onSubmit.mock.lastCall?.[0]).toEqual({ who: { age: 3, name: 'Ada' } });
	});

	test('a valid JSON goes through once the editor is there', async () => {
		const { arrive } = hold();
		const onSubmit = vi.fn();
		const onValidate = vi.fn(() => undefined);
		const who = { name: 'Ada' };
		await render(FormEditorsHarness, {
			props: {
				inputs: {
					who: { type: 'json', label: 'Who', schema: PERSON, defaultValue: who, onValidate }
				},
				onSubmit
			}
		});
		await send().click();
		expect(onSubmit).not.toHaveBeenCalled();
		await arrive();
		await expect.poll(() => onSubmit.mock.lastCall?.[0]).toEqual({ who });
		expect(onValidate).toHaveBeenCalledExactlyOnceWith(who);
	});

	test('its place takes the focus, and hands it over', async () => {
		const { arrive } = hold();
		const onSubmit = vi.fn();
		await render(FormEditorsHarness, {
			props: {
				inputs: { notes: { type: 'rich-text', label: 'Notes', toolbar: 'fixed' } },
				onSubmit
			}
		});
		await userEvent.tab();
		const place = document.activeElement as HTMLElement;
		expect(place.closest('[data-form-editor]')).not.toBeNull();
		await expect.element(place).toHaveAccessibleName('Notes');
		await arrive();
		await expect.poll(() => document.activeElement === editable()).toBe(true);
		await userEvent.keyboard('Hello');
		await send().click();
		await expect.poll(() => onSubmit.mock.lastCall?.[0]).toEqual({ notes: 'Hello' });
	});

	test('an editor that arrives takes no focus from elsewhere', async () => {
		const { arrive } = hold();
		await render(FormEditorsHarness, {
			props: {
				inputs: {
					title: { type: 'text', label: 'Title' },
					notes: { type: 'rich-text', label: 'Notes' },
					config: { type: 'json', label: 'Config' }
				}
			}
		});
		await userEvent.tab();
		const title = document.activeElement;
		expect(title).toBe(document.querySelector('input[name="title"]'));
		await arrive();
		expect(document.activeElement).toBe(title);
	});

	test('a form that goes away first says nothing', async () => {
		const { arrive, refuse } = hold();
		const inputs: FormInputs = {
			who: { type: 'json', label: 'Who', defaultValue: {} },
			notes: { type: 'rich-text', label: 'Notes' }
		};
		const screen = await render(FormEditorsHarness, { props: { inputs } });
		await send().click();
		await screen.rerender({ show: false });
		await refuse();
		await arrive();
		expect(document.querySelector('[role="form"]')).toBeNull();
	});
});

test('the editors of hidden and grouped fields come with the form', async () => {
	hold();
	await render(FormEditorsHarness, {
		props: {
			inputs: {
				notes: { type: 'rich-text', label: 'Notes', visible: false },
				more: { type: 'group', label: 'More', inputs: { config: { type: 'json', label: 'C' } } }
			}
		}
	});
	expect(richTextEditor.load).toHaveBeenCalled();
	expect(jsonEditor.load).toHaveBeenCalled();
});

test('a form without them fetches nothing', async () => {
	hold();
	await render(FormEditorsHarness, { props: { inputs: { a: { type: 'text', label: 'A' } } } });
	expect(richTextEditor.load).not.toHaveBeenCalled();
	expect(jsonEditor.load).not.toHaveBeenCalled();
});

test('the second form shows its editors at once', async () => {
	const seen: boolean[] = [];
	const observer = new MutationObserver(() => seen.push(Boolean(editable())));
	observer.observe(document.body, { childList: true, subtree: true });
	await render(FormEditorsHarness, {
		props: { inputs: { notes: { type: 'rich-text', label: 'Notes' } } }
	});
	observer.disconnect();
	expect(seen[0]).toBe(true);
});

test('a failed fetch is told under the field, and tried again', async () => {
	const { arrive, refuse } = hold();
	await render(FormEditorsHarness, {
		props: { inputs: { notes: { type: 'rich-text', label: 'Notes', defaultValue: 'Kept' } } }
	});
	await refuse();
	await expect
		.element(page.getByRole('alert'))
		.toHaveTextContent('The editor could not be loaded.');
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	await arrive();
	await expect.poll(() => editable()?.textContent).toBe('Kept');
});

describe('a page the server drew', () => {
	let instance: ReturnType<typeof hydrate> | undefined;
	let host: HTMLElement;
	let html: string;
	const inputs: FormInputs = {
		notes: { type: 'rich-text', label: 'Notes', defaultValue: '**Title**\n- one\n- two' },
		who: { type: 'json', label: 'Who', schema: PERSON, defaultValue: { name: 'Ada', age: 36 } }
	};
	// The first render on the server compiles the library for it.
	beforeAll(async () => {
		html = await commands.renderFormEditors(inputs);
	}, 60_000);
	afterEach(async () => {
		if (instance) await unmount(instance);
		instance = undefined;
		host.remove();
	});

	test('keeps what it shows until the editor takes over', async () => {
		host = document.body.appendChild(document.createElement('div'));
		host.innerHTML = html;
		const text = () => host.querySelector('[data-edytor]')?.textContent;
		const names = () =>
			[...host.querySelectorAll('[data-slot="json-editor-tree"] [data-json-row]')].length;
		const height = () => host.getBoundingClientRect().height;
		const drawn = [text(), names(), height()];
		expect(drawn[0]).toBe('Titleonetwo');
		expect(drawn[1]).toBe(2);

		const { arrive } = hold();
		const errors = vi.spyOn(console, 'error');
		const warnings = vi.spyOn(console, 'warn');
		instance = hydrate(FormEditorsHarness, { target: host, recover: false, props: { inputs } });
		// Effects run before the browser paints.
		await Promise.resolve();
		expect([text(), names(), height()]).toEqual(drawn);
		expect(host.querySelectorAll('[inert]')).toHaveLength(2);

		await arrive();
		expect([text(), names(), height()]).toEqual(drawn);
		expect(host.querySelectorAll('[inert]')).toHaveLength(0);
		await userEvent.click(host.querySelector<HTMLElement>('[data-edytor] [data-edytor-block]')!);
		await userEvent.keyboard('{End}!');
		await expect.poll(text).toBe('Title!onetwo');
		expect(errors).not.toHaveBeenCalled();
		expect(warnings).not.toHaveBeenCalled();
	});
});
