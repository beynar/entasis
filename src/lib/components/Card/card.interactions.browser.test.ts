import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import Card from './CardInteractions.test.svelte';

test('a nested control owns its click, including descendants behind a shadow root', async () => {
	const onclick = vi.fn();
	await render(Card, { props: { onclick } });
	const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
	click('summary span');
	expect(document.querySelector('details')!.open).toBe(true);
	click('button');
	click('[contenteditable] span');
	const host = document.querySelector<HTMLElement>('[data-slot="custom"]')!;
	const shadow = host.attachShadow({ mode: 'open' });
	const item = document.createElement('span');
	shadow.append(item);
	for (const role of ['menuitemcheckbox', 'menuitemradio', 'option', 'switch', 'tab', 'slider']) {
		item.setAttribute('role', role);
		item.click();
	}
	expect(onclick).not.toHaveBeenCalled();
	click('p');
	const card = document.querySelector<HTMLElement>('[data-slot="card"]')!;
	card.focus();
	await userEvent.keyboard('{Enter} ');
	expect(onclick).toHaveBeenCalledTimes(3);
});
