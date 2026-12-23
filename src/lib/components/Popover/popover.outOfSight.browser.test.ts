// A panel whose trigger is out of sight (Chromium and WebKit): it is hidden with a trigger that was
// scrolled away, but not while someone types in it, when the on-screen keyboard is what covers the
// trigger and hiding the panel would drop the focus and close the keyboard.
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PopoverOutOfSightHarness from './PopoverOutOfSightHarness.test.svelte';

type Props = NonNullable<Parameters<typeof PopoverOutOfSightHarness>[1]>;

const panel = () => document.querySelector<HTMLElement>('[data-side]')!;
const shell = () => document.querySelector<HTMLElement>('[data-testid="shell"]')!;
const field = () => page.getByLabelText('Field').element() as HTMLElement;
const hidden = () => panel().hasAttribute('data-anchor-hidden');
const visibility = () => getComputedStyle(panel()).visibility;
const bottom = () => panel().getBoundingClientRect().bottom;

const open = async (props: Props) => {
	await render(PopoverOutOfSightHarness, { props });
	await userEvent.click(page.getByRole('button', { name: 'Open' }));
	await expect.poll(() => panel()?.dataset.entering).toBeUndefined();
	await expect.poll(visibility).toBe('visible');
};

// The morph is fetched when a popover asks for it; these tests open one in the same breath.
beforeAll(() => import('./popover.morph.js'));

describe.each(['popover', 'morph'] as const)('%s', (kind) => {
	describe('under the on-screen keyboard', () => {
		const viewport = Object.assign(new EventTarget(), {
			width: 0,
			height: 0,
			offsetLeft: 0,
			offsetTop: 0,
			scale: 1
		});
		beforeEach(() => {
			viewport.width = window.innerWidth;
			viewport.height = window.innerHeight;
			vi.spyOn(window, 'visualViewport', 'get').mockReturnValue(
				viewport as unknown as VisualViewport
			);
		});
		afterEach(() => vi.restoreAllMocks());

		// The keyboard shrinks the visual viewport, and with it an app shell on `--window-height`.
		test.each(['page', 'shell'] as const)('typing keeps it shown (%s)', async (scroller) => {
			const { innerHeight } = window;
			const keyboard = innerHeight - 250;
			const resize = (height: number) => {
				if (scroller === 'shell') shell().style.height = `${height}px`;
				viewport.height = height;
				viewport.dispatchEvent(new Event('resize'));
			};
			await open({
				kind,
				top: innerHeight - 80,
				shell: scroller === 'shell' ? innerHeight : undefined
			});
			field().focus();
			const rest = bottom();
			resize(keyboard);
			await expect.poll(bottom).toBeLessThanOrEqual(keyboard);
			expect(hidden()).toBe(false);
			expect(visibility()).toBe('visible');
			expect(document.activeElement).toBe(field());

			// The field is left before the keyboard is gone: nothing blinks on the way out.
			field().blur();
			resize(keyboard + 40);
			await expect.poll(bottom).toBeGreaterThan(keyboard);
			expect(hidden()).toBe(false);
			resize(innerHeight);
			await expect.poll(() => Math.abs(bottom() - rest)).toBeLessThan(1);
			expect(visibility()).toBe('visible');

			// Out of sight again with nobody typing, it goes with its trigger.
			resize(keyboard);
			await expect.poll(hidden).toBe(true);
			expect(visibility()).toBe('hidden');
		});
	});

	test('scrolled away, the trigger takes it along until it is back', async () => {
		await open({ kind, top: 300, shell: window.innerHeight });
		page.getByRole('button', { name: 'Inside' }).element().focus();
		shell().scrollTop = 1500;
		await expect.poll(hidden).toBe(true);
		expect(visibility()).toBe('hidden');
		shell().scrollTop = 0;
		await expect.poll(hidden).toBe(false);
		expect(visibility()).toBe('visible');
	});
});

test('a list goes with the field it hangs from, even while someone types in that field', async () => {
	await render(PopoverOutOfSightHarness, {
		props: { kind: 'autocomplete', top: 300, shell: window.innerHeight }
	});
	const input = page.getByRole('combobox', { name: 'City' });
	await userEvent.click(input);
	await userEvent.keyboard('l');
	await expect.poll(() => panel() && visibility()).toBe('visible');
	shell().scrollTop = 1500;
	await expect.poll(hidden).toBe(true);
	expect(document.activeElement).toBe(input.element());
});
