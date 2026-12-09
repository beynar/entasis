import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, test } from 'vitest';
import PopoverRegressionsHarness from './PopoverRegressionsHarness.test.svelte';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const mouse = { pointerType: 'mouse' };

describe('Popover & HoverCard regressions', () => {
	test('multi-trigger hover popover still opens from trigger 2 after trigger 1 unmounts', async () => {
		const { rerender } = render(PopoverRegressionsHarness, {
			props: { scenario: 'multi-trigger-hover', showFirst: true }
		});
		await tick();

		// Open from trigger 1 first so lazy #hoverAction is initialized while trigger 1 is mounted.
		const t1 = screen.getByRole('button', { name: 'Trigger 1' });
		await fireEvent.pointerEnter(t1, mouse);
		await fireEvent.mouseEnter(t1, { clientX: 5, clientY: 5 });
		await waitFor(() => expect(screen.getByText('Shared hover body: row-1')).toBeInTheDocument());

		// Unmount trigger 1 (closes popover via trigger-unmount).
		await rerender({ scenario: 'multi-trigger-hover', showFirst: false });
		await tick();
		await waitFor(() => expect(screen.queryByText(/Shared hover body/)).toBeNull());

		// Trigger 2 must still open the shared popover on hover.
		const t2 = screen.getByRole('button', { name: 'Trigger 2' });
		await fireEvent.pointerEnter(t2, mouse);
		await fireEvent.mouseEnter(t2, { clientX: 5, clientY: 5 });
		await waitFor(() => expect(screen.getByText('Shared hover body: row-2')).toBeInTheDocument());
	});

	test('nested HoverCard keeps outer card open after outer close check ran before inner registered', async () => {
		render(PopoverRegressionsHarness, {
			props: { scenario: 'nested-hover-card-lazy' }
		});
		await tick();

		const outerTrigger = screen.getByRole('button', { name: 'Outer trigger' });
		await fireEvent.pointerEnter(outerTrigger, mouse);
		await waitFor(() => expect(screen.getByText('Outer body')).toBeInTheDocument());

		// Move pointer onto outer card so outer's hover/hasChildOpen path evaluates while #children is still null.
		const outerWrapper = screen.getByText('Outer body').closest('[role="presentation"]')!;
		await fireEvent.pointerLeave(outerTrigger, mouse);
		await fireEvent.pointerEnter(outerWrapper, mouse);
		await sleep(50);

		// Now open inner card and move pointer from outer onto inner.
		const innerTrigger = screen.getByRole('button', { name: 'Inner trigger' });
		await fireEvent.pointerEnter(innerTrigger, mouse);
		await waitFor(() => expect(screen.getByText('Inner body')).toBeInTheDocument());

		const innerWrapper = screen.getByText('Inner body').closest('[role="presentation"]')!;
		await fireEvent.pointerLeave(outerWrapper, mouse);
		await fireEvent.pointerEnter(innerWrapper, mouse);
		await sleep(120);

		expect(screen.getByText('Outer body')).toBeInTheDocument();
		expect(screen.getByText('Inner body')).toBeInTheDocument();
	});
});
