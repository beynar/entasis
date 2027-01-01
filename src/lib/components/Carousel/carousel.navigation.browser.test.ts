import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Carousel from './CarouselNavigation.test.svelte';

const track = () => document.querySelector<HTMLElement>('[data-carousel-slider]')!;
const dots = () =>
	Array.from(document.querySelectorAll<HTMLButtonElement>('[data-carousel-dots] button'));
const visible = () => {
	const bounds = track().getBoundingClientRect();
	return Array.from(track().children).flatMap((node, i) => {
		const slide = node.getBoundingClientRect();
		return Math.min(bounds.right, slide.right) - Math.max(bounds.left, slide.left) >=
			slide.width * 0.9
			? [i + 1]
			: [];
	});
};

for (const dir of ['ltr', 'rtl'] as const) {
	for (const snapAlign of ['start', 'center', 'end'] as const) {
		test(`${dir} · ${snapAlign} advances by one page and points to its leading slide`, async () => {
			await render(Carousel, { props: { dir, snapAlign } });
			const controls = document.querySelectorAll<HTMLButtonElement>(
				'[data-carousel-navigation] button'
			);
			const [prev, next] = controls;
			await expect.poll(() => next.disabled).toBe(false);
			expect([...controls, ...dots()].map((b) => b.type)).toEqual(Array(5).fill('button'));
			expect(dots().map((b) => document.getElementById(b.getAttribute('aria-controls')!))).toEqual(
				[0, 3, 6].map((i) => track().children[i])
			);
			expect(visible()).toEqual([1, 2, 3]);
			for (const [button, offset] of [
				[next, 3],
				[next, 6],
				[prev, 3],
				[dots()[0], 0]
			] as const) {
				button.click();
				await expect.poll(visible, { timeout: 2500 }).toEqual([1, 2, 3].map((x) => x + offset));
				await expect
					.poll(() => dots().findIndex((b) => b.hasAttribute('aria-current')))
					.toBe(offset / 3);
			}
		});
	}

	test(`${dir} only handles keys on the track itself`, async () => {
		await render(Carousel, { props: { dir } });
		const field = track().querySelector('input')!;
		field.focus();
		field.setSelectionRange(1, 1);
		const handle = vi.fn((e: KeyboardEvent) => e.preventDefault());
		field.addEventListener('keydown', handle, { once: true });
		await userEvent.keyboard('{End}');
		expect(handle).toHaveBeenCalled();
		expect(field.selectionStart).toBe(1);
		await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}');
		expect(field.selectionStart).not.toBe(1);
		expect(visible()).toEqual([1, 2, 3]);
		track().focus();
		// Alt with an arrow goes back and forward in the browser.
		const shortcut = new KeyboardEvent('keydown', {
			key: 'ArrowRight',
			altKey: true,
			bubbles: true,
			cancelable: true
		});
		track().dispatchEvent(shortcut);
		expect(shortcut.defaultPrevented).toBe(false);
		await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}');
		await expect.poll(visible, { timeout: 2500 }).toEqual([4, 5, 6]);
	});

	test(`${dir} backs up from a short last page`, async () => {
		await render(Carousel, { props: { dir, count: 8 } });
		const prev = document.querySelector<HTMLButtonElement>('[data-carousel-navigation] button')!;
		dots().at(-1)!.click();
		await expect.poll(visible, { timeout: 2500 }).toEqual([6, 7, 8]);
		await expect.poll(() => dots()[2].getAttribute('aria-current')).toBe('true');
		prev.click();
		await expect.poll(visible, { timeout: 2500 }).toEqual([4, 5, 6]);
	});
}
