import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, test, vi } from 'vitest';
import Tabbar from './Tabbar.svelte';

const items = [
	{ label: 'A', href: '#a' },
	{ label: 'B', href: '#b' }
];

describe('Tabbar link tabs with manual activation', () => {
	test('a click selects a link tab when activateOnFocus is false', async () => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items, activateOnFocus: false, onValueChange } });

		await fireEvent.click(screen.getByRole('tab', { name: 'B' }));

		expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'B', reason: 'user' });
	});

	test('Space selects a focused link tab when activateOnFocus is false', async () => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items, activateOnFocus: false, onValueChange } });
		const tab = screen.getByRole('tab', { name: 'B' });
		tab.focus();

		await fireEvent.keyDown(tab, { key: ' ' });

		expect(tab).toHaveAttribute('aria-selected', 'true');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'B', reason: 'user' });
	});

	test('a click reports one change for a link tab when focus already selected it', async () => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items, onValueChange } });
		const tab = screen.getByRole('tab', { name: 'B' });

		tab.focus();
		await fireEvent.click(tab);

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'B', reason: 'user' });
	});
});

describe('Tabbar link tabs opening elsewhere', () => {
	const linkItems = [
		{ label: 'Overview', href: '#overview' },
		{ label: 'Settings', href: '#settings' },
		{ label: 'Docs', href: 'https://example.com', target: '_blank', rel: 'noopener' }
	];

	test.each([
		['Cmd+click', { metaKey: true }],
		['Ctrl+click', { ctrlKey: true }],
		['Shift+click', { shiftKey: true }],
		['Alt+click', { altKey: true }],
		['middle click', { button: 1 }]
	])('%s on a link tab keeps selection and does not call preventDefault', async (_label, init) => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items: linkItems, value: 'Overview', onValueChange } });
		const overview = screen.getByRole('tab', { name: 'Overview' });
		const settings = screen.getByRole('tab', { name: 'Settings' });

		// Pointer focus before click must not select either.
		await fireEvent.pointerDown(settings, init);
		settings.focus();
		const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
		settings.dispatchEvent(clickEvent);

		expect(clickEvent.defaultPrevented).toBe(false);
		expect(overview).toHaveAttribute('aria-selected', 'true');
		expect(settings).toHaveAttribute('aria-selected', 'false');
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('clicking or arrowing onto a target="_blank" link tab keeps selection', async () => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items: linkItems, value: 'Overview', onValueChange } });
		const overview = screen.getByRole('tab', { name: 'Overview' });
		const docs = screen.getByRole('tab', { name: 'Docs' });

		const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
		docs.dispatchEvent(clickEvent);

		expect(clickEvent.defaultPrevented).toBe(false);
		expect(overview).toHaveAttribute('aria-selected', 'true');
		expect(docs).toHaveAttribute('aria-selected', 'false');
		expect(onValueChange).not.toHaveBeenCalled();

		overview.focus();
		await fireEvent.keyDown(overview, { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(docs);
		expect(overview).toHaveAttribute('aria-selected', 'true');
		expect(docs).toHaveAttribute('aria-selected', 'false');
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('a click already defaultPrevented does not select a link tab', () => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items: linkItems, value: 'Overview', onValueChange } });
		const settings = screen.getByRole('tab', { name: 'Settings' });
		const prevent = (event: MouseEvent) => event.preventDefault();
		document.addEventListener('click', prevent, { capture: true, once: true });

		const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
		settings.dispatchEvent(clickEvent);

		expect(clickEvent.defaultPrevented).toBe(true);
		expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
		expect(settings).toHaveAttribute('aria-selected', 'false');
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test.each([
		['Cmd+Enter', { metaKey: true }],
		['Ctrl+Enter', { ctrlKey: true }],
		['Shift+Enter', { shiftKey: true }],
		['Alt+Enter', { altKey: true }]
	])('%s on a focused link tab leaves native keydown and does not select', (_label, init) => {
		const onValueChange = vi.fn();
		render(Tabbar, {
			props: { items: linkItems, value: 'Overview', activateOnFocus: false, onValueChange }
		});
		const settings = screen.getByRole('tab', { name: 'Settings' });
		settings.focus();

		const keyEvent = new KeyboardEvent('keydown', {
			key: 'Enter',
			bubbles: true,
			cancelable: true,
			...init
		});
		settings.dispatchEvent(keyEvent);
		// Browsers dispatch a modified click after Cmd/Ctrl/Shift/Alt+Enter on an anchor.
		const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
		settings.dispatchEvent(clickEvent);

		expect(keyEvent.defaultPrevented).toBe(false);
		expect(clickEvent.defaultPrevented).toBe(false);
		expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
		expect(settings).toHaveAttribute('aria-selected', 'false');
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('arrow keys still select regular link tabs by default', async () => {
		const onValueChange = vi.fn();
		render(Tabbar, { props: { items: linkItems, value: 'Overview', onValueChange } });
		const overview = screen.getByRole('tab', { name: 'Overview' });
		const settings = screen.getByRole('tab', { name: 'Settings' });

		overview.focus();
		await fireEvent.keyDown(overview, { key: 'ArrowRight' });

		expect(document.activeElement).toBe(settings);
		expect(settings).toHaveAttribute('aria-selected', 'true');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'Settings', reason: 'user' });
	});

	test('tabs without href keep selecting on modified clicks', async () => {
		const onValueChange = vi.fn();
		render(Tabbar, {
			props: { items: ['Overview', 'Settings'], value: 'Overview', onValueChange }
		});
		const settings = screen.getByRole('tab', { name: 'Settings' });

		await fireEvent.click(settings, { metaKey: true });

		expect(settings).toHaveAttribute('aria-selected', 'true');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'Settings', reason: 'user' });
	});
});
