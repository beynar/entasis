// A panel whose contents are fetched apart (the calendar of a date field, the filters of a table
// column) opens once they are here, never empty to grow a moment later.
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import { LazyModule } from '$lib/utils/lazyModule.svelte.js';
import PopoverContentsHarness from './PopoverContentsHarness.test.svelte';

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

test.each([false, true])('waits for its contents (mobileSheet: %s)', async (mobileSheet) => {
	let arrive!: (contents: string) => void;
	const contents = new LazyModule(() => new Promise<string>((resolve) => (arrive = resolve)));
	const onAfterOpen = vi.fn();
	render(PopoverContentsHarness, { props: { contents, mobileSheet, onAfterOpen } });

	const trigger = screen.getByRole('button', { name: 'Open' });
	await fireEvent.click(trigger, { detail: 1 });
	await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
	await settle();
	expect(screen.queryByRole('dialog')).toBeNull();
	expect(onAfterOpen).not.toHaveBeenCalled();

	arrive('Calendar');
	expect(await screen.findByRole('dialog')).toHaveTextContent('Calendar');
	await waitFor(() => expect(onAfterOpen).toHaveBeenCalledOnce());
});
