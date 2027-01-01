// The press that fetches the menu is the one that opens it, whenever the menu arrives: later than
// the press, or so soon that the trigger is attached to it before the press has been answered.
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { PopoverApi } from '../Popover/popover.api.js';
import './PopupMenuTree.svelte';
import PopupMenuFirstPressHarness from './PopupMenuFirstPressHarness.test.svelte';

const lazy = vi.hoisted(() => ({
	modules: [] as { current: unknown }[],
	arrival: () => Promise.resolve() as Promise<unknown>
}));
vi.mock('$lib/utils/lazyModule.svelte.js', async (original) => {
	const { LazyModule } = await original<typeof import('$lib/utils/lazyModule.svelte.js')>();
	return {
		LazyModule: class<T> extends LazyModule<T> {
			constructor(importer: () => Promise<T>) {
				super(importer);
				lazy.modules.push(this);
				this.warm = () => {};
				this.load = async () => {
					const [module] = await Promise.all([importer(), lazy.arrival()]);
					this.current ??= module;
				};
			}
		}
	};
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));
const menus = () => screen.queryAllByRole('menu');
const mount = (props: Record<string, unknown> = {}) => {
	render(PopupMenuFirstPressHarness, { props });
	return screen.getByRole('button', { name: 'File' });
};

describe.each([
	['before the press is answered', () => Promise.resolve()],
	['after it', () => new Promise((resolve) => setTimeout(resolve, 20))]
])('a menu that arrives %s', (_, arrival) => {
	beforeEach(() => {
		for (const module of lazy.modules) module.current = null;
		lazy.arrival = arrival;
	});

	test('opens with the first click', async () => {
		const trigger = mount();
		trigger.click();
		await waitFor(() => expect(menus()).toHaveLength(1));
		await settle();
		expect(menus()).toHaveLength(1);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		trigger.click();
		await waitFor(() => expect(menus()).toHaveLength(0));
	});

	test('opens with Enter on a trigger that is not a button', async () => {
		const trigger = mount({ element: 'span' });
		await fireEvent.keyDown(trigger, { key: 'Enter' });
		await waitFor(() => expect(menus()).toHaveLength(1));
	});

	test.each(['open', 'toggle'] as const)('opens once when the handler calls %s()', async (name) => {
		mount({ onclick: (event: MouseEvent, popover: PopoverApi) => popover[name](event) }).click();
		await waitFor(() => expect(menus()).toHaveLength(1));
		await settle();
		expect(menus()).toHaveLength(1);
	});

	test('stays closed when the handler refuses the click', async () => {
		mount({ onclick: (event: MouseEvent) => event.preventDefault() }).click();
		await settle();
		expect(menus()).toHaveLength(0);
	});

	test('stays closed when the click removes the trigger', async () => {
		mount({
			onclick: (_event: MouseEvent, _popover: PopoverApi, remove: () => void) => remove()
		}).click();
		await settle();
		expect(menus()).toHaveLength(0);
	});
});
