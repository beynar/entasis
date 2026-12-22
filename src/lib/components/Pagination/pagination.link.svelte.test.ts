import '@testing-library/jest-dom/vitest';
import { fireEvent, screen } from '@testing-library/svelte';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { renderInTheme } from '../Theme/renderInTheme.test-helper.js';
import Pagination from './Pagination.svelte';

const originalGetAnimations = Element.prototype.getAnimations;
beforeAll(() => {
	Element.prototype.getAnimations = () => [];
});
afterAll(() => {
	Element.prototype.getAnimations = originalGetAnimations;
});

describe('Pagination link navigation', () => {
	test.each([
		['Cmd+click', { metaKey: true }],
		['Ctrl+click', { ctrlKey: true }],
		['Shift+click', { shiftKey: true }],
		['Alt+click', { altKey: true }],
		['middle click', { button: 1 }]
	])(
		'%s on a page link leaves the current page and browser behaviour untouched',
		(_label, init) => {
			const onValueChange = vi.fn();
			renderInTheme(Pagination, {
				totalPages: 5,
				value: 1,
				getHref: (page: number) => `#page-${page}`,
				onValueChange
			});
			const page2 = screen.getByRole('link', { name: /2/ });
			const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
			page2.dispatchEvent(clickEvent);

			expect(clickEvent.defaultPrevented).toBe(false);
			expect(screen.getByRole('link', { name: /1/ })).toHaveAttribute('aria-current', 'page');
			expect(page2).not.toHaveAttribute('aria-current');
			expect(onValueChange).not.toHaveBeenCalled();
		}
	);

	test('a defaultPrevented click does not update the page, while a plain click does', async () => {
		const onValueChange = vi.fn();
		renderInTheme(Pagination, {
			totalPages: 5,
			value: 1,
			getHref: (page: number) => `#page-${page}`,
			onValueChange
		});
		const page2 = screen.getByRole('link', { name: /2/ });
		const prevent = (event: MouseEvent) => event.preventDefault();
		document.addEventListener('click', prevent, { capture: true, once: true });

		const preventedClick = new MouseEvent('click', { bubbles: true, cancelable: true });
		page2.dispatchEvent(preventedClick);
		expect(onValueChange).not.toHaveBeenCalled();

		await fireEvent.click(page2);
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(2);
		expect(page2).toHaveAttribute('aria-current', 'page');
	});
});
