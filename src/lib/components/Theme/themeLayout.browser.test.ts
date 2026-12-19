import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Harness from './ThemeLayoutHarness.test.svelte';

const slot = (part: string) =>
	document.querySelector<HTMLElement>('[data-slot="page-shell-' + part + '"]')!;
test('the header, body and footer share a centered width with a gutter inside it', async () => {
	await render(Harness);
	for (const el of [
		slot('header').firstElementChild!,
		slot('content-inner'),
		slot('footer').firstElementChild!
	]) {
		expect(el.getBoundingClientRect().width).toBe(760);
		expect(el.getBoundingClientRect().left - slot('content').getBoundingClientRect().left).toBe(
			100
		);
		expect(getComputedStyle(el).paddingInlineStart).toBe('30px');
	}
});
test('a page empty state is centered between the actual header and footer', async () => {
	await render(Harness, { props: { empty: true } });
	const message = document.querySelector('[data-message]')!.getBoundingClientRect();
	const center =
		(slot('header').getBoundingClientRect().bottom + slot('footer').getBoundingClientRect().top) /
		2;
	expect(Math.abs(message.top + message.height / 2 - center)).toBeLessThan(1);
	expect(
		slot('footer').getBoundingClientRect().bottom - slot('header').getBoundingClientRect().top
	).toBe(500);
});
test('a content-sized Stack stays intrinsic inside an outer named stack', async () => {
	await render(Harness);
	const [outer, inner] = document.querySelectorAll<HTMLElement>('[data-slot="stack"]');
	expect(getComputedStyle(outer).containerName).toBe('stack');
	expect(getComputedStyle(inner).containerType).toBe('normal');
	expect(inner.offsetWidth).toBeGreaterThan(10);
	expect(inner.offsetWidth).toBeLessThan(100);
	expect(getComputedStyle(inner.firstElementChild!).flexDirection).toBe('column');
});

test('a centered shell puts both its gutters and its outside margins inside the board scroll', async () => {
	await render(Harness, { props: { kanban: true } });
	const content = slot('content');
	const board = content.querySelector<HTMLElement>('[data-kanban]')!;
	await expect.poll(() => board.offsetWidth).toBe(960);
	expect(board.getBoundingClientRect().left).toBe(content.getBoundingClientRect().left);
	const first = board.querySelector('[data-kanban-column]')!;
	expect(first.getBoundingClientRect().left - content.getBoundingClientRect().left).toBe(130);
	expect(content.scrollWidth).toBe(content.clientWidth);
	expect(parseFloat(getComputedStyle(slot('content-inner')).paddingBlockStart)).toBeGreaterThan(0);
});
