// Real-browser tests (Chromium & WebKit) for modified / external link clicks and pointer focus
// on Tabbar and Tabs.
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Component } from 'svelte';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import ThemeProviderHarness from '../Theme/ThemeProviderHarness.test.svelte';
import Tabbar from './Tabbar.svelte';
import TabbarLinkHarness from './TabbarLinkHarness.test.svelte';
import type { TabItem } from './tabbar.props.js';

const linkItems: TabItem[] = [
	{ label: 'Overview', href: '#overview' },
	{ label: 'Settings', href: '#settings' },
	{ label: 'Docs', href: '#docs', target: '_blank', rel: 'noopener' }
];

const tabNamed = (name: string) =>
	page.getByRole('tab', { name, exact: true }).element() as HTMLElement;
const indicator = () => document.querySelector<HTMLElement>('[data-slot="tabbar-indicator"]')!;

let removeWindowGuard: (() => void) | undefined;
afterEach(() => {
	removeWindowGuard?.();
	removeWindowGuard = undefined;
});

/**
 * Prevents the test browser from opening a real popup/tab AFTER the click has already bubbled
 * past Tabbar, while recording whether Tabbar itself left `event.defaultPrevented` false.
 */
function guardWindowNavigation() {
	const seen: { type: string; defaultPreventedBeforeWindow: boolean }[] = [];
	const onEvent = (event: MouseEvent) => {
		seen.push({ type: event.type, defaultPreventedBeforeWindow: event.defaultPrevented });
		event.preventDefault();
	};
	window.addEventListener('click', onEvent);
	window.addEventListener('auxclick', onEvent);
	window.addEventListener('contextmenu', onEvent);
	removeWindowGuard = () => {
		window.removeEventListener('click', onEvent);
		window.removeEventListener('auxclick', onEvent);
		window.removeEventListener('contextmenu', onEvent);
	};
	return seen;
}

describe('Tabbar link tabs in real browsers', () => {
	test('Cmd/Ctrl/Shift/Alt+click, middle click, target="_blank" and defaultPrevented keep value and indicator', async () => {
		const onValueChange = vi.fn();
		const seen = guardWindowNavigation();
		await render(ThemeProviderHarness, {
			props: {
				component: Tabbar as unknown as Component<Record<string, unknown>>,
				items: linkItems,
				value: 'Overview',
				onValueChange
			}
		});
		await expect.poll(() => indicator().dataset.ready).toBe('true');
		const overview = tabNamed('Overview');
		const settings = tabNamed('Settings');
		const docs = tabNamed('Docs');
		const initialTransform = indicator().style.transform;

		for (const key of ['Meta', 'Control', 'Shift', 'Alt'] as const) {
			await userEvent.keyboard(`{${key}>}`);
			await userEvent.click(settings);
			await userEvent.keyboard(`{/${key}}`);
			await nextFrame();

			expect(overview.getAttribute('aria-selected')).toBe('true');
			expect(settings.getAttribute('aria-selected')).toBe('false');
			expect(indicator().style.transform).toBe(initialTransform);
			expect(onValueChange).not.toHaveBeenCalled();
		}

		// Every modified click reached window with defaultPrevented still false (macOS Chromium
		// turns Ctrl+click into contextmenu, while WebKit and Linux fire click for all four).
		expect(seen.length).toBeGreaterThanOrEqual(4);
		expect(seen.every((entry) => !entry.defaultPreventedBeforeWindow)).toBe(true);

		// Middle click (pointerdown + mousedown + auxclick) also must not select via focus or click.
		await userEvent.click(settings, { button: 'middle' });
		await nextFrame();
		expect(overview.getAttribute('aria-selected')).toBe('true');
		expect(settings.getAttribute('aria-selected')).toBe('false');
		expect(indicator().style.transform).toBe(initialTransform);
		expect(onValueChange).not.toHaveBeenCalled();

		// Plain click on target="_blank" keeps selection and leaves navigation untouched.
		seen.length = 0;
		await userEvent.click(docs);
		await nextFrame();
		expect(seen[0]?.defaultPreventedBeforeWindow).toBe(false);
		expect(overview.getAttribute('aria-selected')).toBe('true');
		expect(docs.getAttribute('aria-selected')).toBe('false');
		expect(indicator().style.transform).toBe(initialTransform);
		expect(onValueChange).not.toHaveBeenCalled();

		// A click prevented in capture before Tabbar runs does not select.
		const cancelCapture = (event: MouseEvent) => event.preventDefault();
		document.addEventListener('click', cancelCapture, { capture: true, once: true });
		await userEvent.click(settings);
		await nextFrame();
		expect(overview.getAttribute('aria-selected')).toBe('true');
		expect(settings.getAttribute('aria-selected')).toBe('false');
		expect(indicator().style.transform).toBe(initialTransform);
		expect(onValueChange).not.toHaveBeenCalled();

		// Plain click on a regular link tab still selects and moves the indicator.
		await userEvent.click(settings);
		await nextFrame();
		expect(settings.getAttribute('aria-selected')).toBe('true');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'Settings', reason: 'user' });
		await expect.poll(() => indicator().style.transform).not.toBe(initialTransform);
	});

	test('Cmd/Ctrl/Shift+Enter on a focused link tab leaves native keydown and keeps selection', async () => {
		const onValueChange = vi.fn();
		const seen = guardWindowNavigation();
		await render(ThemeProviderHarness, {
			props: {
				component: Tabbar as unknown as Component<Record<string, unknown>>,
				items: linkItems,
				value: 'Overview',
				activateOnFocus: false,
				onValueChange
			}
		});
		await expect.poll(() => indicator().dataset.ready).toBe('true');
		const overview = tabNamed('Overview');
		const settings = tabNamed('Settings');
		const initialTransform = indicator().style.transform;

		settings.focus();
		const keydowns: boolean[] = [];
		const watchKey = (event: KeyboardEvent) => {
			if (event.key === 'Enter') keydowns.push(event.defaultPrevented);
		};
		window.addEventListener('keydown', watchKey);
		try {
			for (const key of ['Meta', 'Control', 'Shift'] as const) {
				await userEvent.keyboard(`{${key}>}{Enter}{/${key}}`);
				await nextFrame();
				expect(overview.getAttribute('aria-selected')).toBe('true');
				expect(settings.getAttribute('aria-selected')).toBe('false');
				expect(indicator().style.transform).toBe(initialTransform);
				expect(onValueChange).not.toHaveBeenCalled();
			}
		} finally {
			window.removeEventListener('keydown', watchKey);
		}
		expect(keydowns).toEqual([false, false, false]);
		expect(seen.every((entry) => !entry.defaultPreventedBeforeWindow)).toBe(true);
	});

	test('arrow keys still select regular link tabs while skipping target="_blank" on focus', async () => {
		const onValueChange = vi.fn();
		await render(ThemeProviderHarness, {
			props: {
				component: Tabbar as unknown as Component<Record<string, unknown>>,
				items: linkItems,
				value: 'Overview',
				onValueChange
			}
		});
		const overview = tabNamed('Overview');
		const settings = tabNamed('Settings');
		const docs = tabNamed('Docs');

		overview.focus();
		await userEvent.keyboard('{ArrowRight}');
		await nextFrame();
		expect(document.activeElement).toBe(settings);
		expect(settings.getAttribute('aria-selected')).toBe('true');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith({ value: 'Settings', reason: 'user' });

		// Arrowing onto target="_blank" moves focus without moving selection.
		await userEvent.keyboard('{ArrowRight}');
		await nextFrame();
		expect(document.activeElement).toBe(docs);
		expect(settings.getAttribute('aria-selected')).toBe('true');
		expect(docs.getAttribute('aria-selected')).toBe('false');
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	test('Tabs keeps its panel, indicator and value untouched on modified clicks', async () => {
		const onValueChange = vi.fn();
		guardWindowNavigation();
		await render(ThemeProviderHarness, {
			props: {
				component: TabbarLinkHarness as unknown as Component<Record<string, unknown>>,
				items: linkItems,
				value: 'Overview',
				onValueChange
			}
		});
		await expect.poll(() => indicator().dataset.ready).toBe('true');
		const initialTransform = indicator().style.transform;
		const settings = tabNamed('Settings');

		await userEvent.keyboard('{Meta>}');
		await userEvent.click(settings);
		await userEvent.keyboard('{/Meta}');
		await nextFrame();

		expect(tabNamed('Overview').getAttribute('aria-selected')).toBe('true');
		expect(settings.getAttribute('aria-selected')).toBe('false');
		expect(indicator().style.transform).toBe(initialTransform);
		expect(document.querySelector('[data-testid="active-panel"]')?.textContent).toBe(
			'Panel Overview'
		);
		expect(onValueChange).not.toHaveBeenCalled();
	});
});
