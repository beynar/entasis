import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import EventCalendarRegressionsHarness from './EventCalendarRegressionsHarness.test.svelte';

describe('EventCalendar browser regressions', () => {
	test('popups inside a Dialog stack above the Dialog and receive pointer hits (C3)', async () => {
		await page.viewport(1024, 800);
		render(EventCalendarRegressionsHarness, { props: { inDialog: true } });

		const dialog = document.querySelector<HTMLElement>('dialog[open], [role="dialog"]');
		expect(dialog).not.toBeNull();

		const overflowBtn = await expect
			.poll(() =>
				document.querySelector<HTMLButtonElement>('[data-event-calendar-part="overflow"]')
			)
			.not.toBeNull()
			.then(() =>
				document.querySelector<HTMLButtonElement>('[data-event-calendar-part="overflow"]')!
			);

		overflowBtn.click();
		const panelId = overflowBtn.getAttribute('aria-controls')!;
		expect(panelId).toBeTruthy();

		const panel = await expect
			.poll(() => document.getElementById(panelId))
			.not.toBeNull()
			.then(() => document.getElementById(panelId)!);

		const dialogZ = Number.parseInt(getComputedStyle(dialog!).zIndex || '0', 10);
		const panelZ = Number.parseInt(getComputedStyle(panel).zIndex || '0', 10);
		expect(panelZ).toBeGreaterThan(dialogZ);

		const rect = panel.getBoundingClientRect();
		expect(rect.width).toBeGreaterThan(40);
		expect(rect.height).toBeGreaterThan(40);
		const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
		expect(hit && panel.contains(hit)).toBe(true);
	});

	test('date picker opens by keyboard, moves focus inside, and Escape restores focus to trigger (C4)', async () => {
		await page.viewport(1024, 800);
		const onAttach = vi.fn();
		render(EventCalendarRegressionsHarness, { props: { inDialog: false, onAttach } });

		// {@attach} on <EventCalendar> must execute (H8).
		await expect.poll(() => onAttach.mock.calls.length).toBeGreaterThanOrEqual(1);

		const dateTrigger = document.querySelector<HTMLButtonElement>(
			'button[aria-haspopup="dialog"][aria-controls]'
		)!;
		expect(dateTrigger).not.toBeNull();

		dateTrigger.focus();
		expect(document.activeElement).toBe(dateTrigger);
		await userEvent.keyboard('{Enter}');

		const pickerId = dateTrigger.getAttribute('aria-controls')!;
		const picker = await expect
			.poll(() => document.getElementById(pickerId))
			.not.toBeNull()
			.then(() => document.getElementById(pickerId)!);

		expect(picker.getAttribute('role')).toBe('dialog');
		await expect.poll(() => picker.contains(document.activeElement)).toBe(true);

		await userEvent.keyboard('{Escape}');
		await expect.poll(() => document.getElementById(pickerId)).toBeNull();
		await expect.poll(() => document.activeElement).toBe(dateTrigger);
	});

	test('opening +N more then navigating months does not resurrect a ghost popover (H9)', async () => {
		await page.viewport(1024, 800);
		render(EventCalendarRegressionsHarness, { props: { inDialog: false } });

		const overflowBtn = document.querySelector<HTMLButtonElement>(
			'[data-event-calendar-part="overflow"]'
		)!;
		expect(overflowBtn).not.toBeNull();

		overflowBtn.click();
		await expect
			.poll(() => document.querySelector('[data-event-calendar-overflow-content]'))
			.not.toBeNull();

		const nextBtn = document.querySelector<HTMLButtonElement>(
			'[data-event-calendar-part="navigation"] button:nth-of-type(2)'
		)!;
		const prevBtn = document.querySelector<HTMLButtonElement>(
			'[data-event-calendar-part="navigation"] button:nth-of-type(1)'
		)!;
		nextBtn.click();
		await expect
			.poll(() => document.querySelector('[data-event-calendar-overflow-content]'))
			.toBeNull();
		prevBtn.click();
		await new Promise((r) => setTimeout(r, 80));
		expect(document.querySelector('[data-event-calendar-overflow-content]')).toBeNull();
	});

	test('compact view menu supports typeahead navigation (LOW 2)', async () => {
		await page.viewport(520, 800);
		render(EventCalendarRegressionsHarness, { props: { inDialog: false, width: 480 } });

		const trigger = await expect
			.poll(() => document.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]'))
			.not.toBeNull()
			.then(() => document.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!);

		trigger.focus();
		await userEvent.keyboard('{ArrowDown}');

		const menuId = trigger.getAttribute('aria-controls')!;
		const menu = await expect
			.poll(() => document.getElementById(menuId))
			.not.toBeNull()
			.then(() => document.getElementById(menuId)!);

		await expect.poll(() => menu.contains(document.activeElement)).toBe(true);
		await userEvent.keyboard('w');
		const weekItem = menu.querySelector<HTMLElement>('[role="menuitemradio"][data-value="week"]')!;
		expect(weekItem).not.toBeNull();
		await expect.poll(() => document.activeElement).toBe(weekItem);
	});
});
