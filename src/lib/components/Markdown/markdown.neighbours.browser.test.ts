// What svelte-streamdown before 5.1.2 got wrong on a page of entasis: its fullscreen rule reached
// VoiceInput, which also writes `data-expanded`, and prices or a tag in code changed the text.
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Harness from './MarkdownNeighboursHarness.test.svelte';

const text = () => document.querySelector<HTMLElement>('[data-testid="text"]')!.innerText.trim();

test('a voice field beside Markdown keeps its place', async () => {
	await render(Harness, { props: { content: 'Some **bold** text.' } });
	await expect.poll(text).toBe('Some bold text.');
	const field = document.querySelector<HTMLElement>('[data-expanded="true"]')!;
	expect(getComputedStyle(field).position).not.toBe('fixed');
	expect(field.getBoundingClientRect().width).toBeLessThanOrEqual(300);
});

test('prices, approximate amounts and a tag in code are shown as written', async () => {
	await render(Harness, {
		props: { content: 'People cost $12k; est. margin $(3k). `<Note>` grew by ~20%' }
	});
	await expect.poll(text).toBe('People cost $12k; est. margin $(3k). <Note> grew by ~20%');
});
