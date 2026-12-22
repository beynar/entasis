import { expect, test, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { page, userEvent } from 'vitest/browser';
import { renderInBrowser } from '../Theme/renderInBrowser.test-helper.js';
import PinHarness from './PinHarness.test.svelte';
import CommentPin from './CommentPin.svelte';
import type { CommentPinPayload } from './commentPin.props.js';
const items = [
	{ id: 'left', x: 15, y: 25, label: 'Title' },
	{ id: 'right', x: 80, y: 50, label: 'Photo' }
];
const children = createRawSnippet<[CommentPinPayload]>((get) => ({
	render: () => '<button>Reply to ' + get().item.label + '</button>'
}));
for (const presentation of ['popover', 'dialog'] as const) {
	test(
		presentation + ' anchors one thread, supports cancellation and restores its opener',
		async () => {
			const onOpenChange = vi.fn();
			const onAfterClose = vi.fn();
			await renderInBrowser(CommentPin, {
				items,
				presentation,
				children,
				onOpenChange,
				onAfterClose
			});
			const marker = page.getByRole('button', { name: 'Title', exact: true });
			onOpenChange.mockImplementationOnce((_, details) => details.cancel());
			await userEvent.click(marker);
			await expect.element(marker).toHaveAttribute('aria-expanded', 'false');
			await userEvent.click(marker);
			const reply = page.getByRole('button', { name: 'Reply to Title' });
			await expect.element(reply).toHaveFocus();
			expect(document.querySelectorAll('[data-pin-id][aria-expanded=true]')).toHaveLength(1);
			await userEvent.keyboard('{Escape}');
			await expect.element(marker).toHaveFocus();
			await expect.poll(() => onAfterClose.mock.calls.length).toBe(1);
		}
	);
	test(presentation + ' follows updates and closes when the active pin is removed', async () => {
		const onOpenChange = vi.fn();
		const props = { items, presentation, children, onOpenChange };
		const view = await renderInBrowser(CommentPin, props);
		await userEvent.click(page.getByRole('button', { name: 'Photo', exact: true }));
		await expect.element(page.getByText('Reply to Photo')).toBeVisible();
		await view.rerender({ ...props, items: items.slice(0, 1) });
		await expect.element(page.getByText('Reply to Photo')).not.toBeInTheDocument();
		await expect.poll(() => onOpenChange.mock.calls.at(-1)?.[1]?.reason).toBe('trigger-unmount');
	});
}
test('a single popover can move between markers', async () => {
	await renderInBrowser(CommentPin, { items, children });
	await userEvent.click(page.getByRole('button', { name: 'Title', exact: true }));
	await expect.element(page.getByText('Reply to Title')).toBeVisible();
	await userEvent.click(page.getByRole('button', { name: 'Photo', exact: true }));
	await expect.element(page.getByText('Reply to Photo')).toBeVisible();
	expect(document.querySelectorAll('[data-slot=comment-thread]')).toHaveLength(1);
});
for (const presentation of ['popover', 'dialog'] as const) {
	test('openPin changes the active thread in ' + presentation, async () => {
		let open!: (id: string) => void;
		await renderInBrowser(PinHarness, {
			items,
			children,
			presentation,
			ready: (fn) => {
				open = fn;
			}
		});
		open('left');
		await expect.element(page.getByText('Reply to Title')).toHaveFocus();
		open('right');
		await expect.element(page.getByText('Reply to Photo')).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('button', { name: 'Photo', exact: true })).toHaveFocus();
	});
}
test('nearby threads share a marker, retain independent content and can separate', async () => {
	const entries = [...items, { id: 'more', x: 15.05, y: 25.05, label: 'Byline', unread: 2 }];
	let open!: (id: string) => void;
	const props = {
		items: entries,
		children,
		ready: (fn: typeof open) => {
			open = fn;
		}
	};
	const view = await renderInBrowser(PinHarness, { ...props, clusterRadius: 30 });
	const group = page.getByRole('button', { name: /Comments.*2/ });
	await expect.element(group).toHaveAttribute('data-cluster-size', '2');
	await userEvent.click(group);
	await userEvent.click(page.getByRole('button', { name: /Byline/ }));
	await expect.element(page.getByText('Reply to Byline')).toBeVisible();
	await userEvent.click(page.getByRole('button', { name: 'Back' }));
	await expect.element(page.getByRole('button', { name: 'Title' })).toBeVisible();
	open('more');
	await expect.element(page.getByText('Reply to Byline')).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(group).toHaveFocus();
	await view.rerender({ ...props, clusterRadius: 0 });
	await expect.element(page.getByRole('button', { name: 'Title' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: /Byline/ })).toBeVisible();
});

for (const presentation of ['popover', 'dialog'] as const) {
	test(
		presentation + ' keeps the same open thread and focus as markers separate and regroup',
		async () => {
			const props = {
				presentation,
				items: [...items, { id: 'more', x: 15.05, y: 25.05, label: 'Byline' }],
				children,
				clusterRadius: 30
			};
			const view = await renderInBrowser(CommentPin, props);
			await userEvent.click(page.getByRole('button', { name: /Comments.*2/ }));
			await userEvent.click(page.getByRole('button', { name: 'Byline', exact: true }));
			const reply = page.getByText('Reply to Byline');
			await expect.element(reply).toBeVisible();
			const original = reply.element();
			(original as HTMLElement).focus();
			await expect.element(page.getByRole('dialog', { name: 'Byline' })).toBeVisible();
			await view.rerender({ ...props, clusterRadius: 0 });
			await expect
				.poll(() => document.querySelector('[data-pin-id=more]')?.getAttribute('aria-expanded'))
				.toBe('true');
			await expect.element(reply).toHaveFocus();
			expect(reply.element()).toBe(original);
			await view.rerender(props);
			await expect
				.poll(() => document.querySelector('[data-pin-id=left]')?.getAttribute('aria-expanded'))
				.toBe('true');
			await expect.element(reply).toHaveFocus();
			await userEvent.keyboard('{Escape}');
			await expect.element(page.getByRole('button', { name: /Comments.*2/ })).toHaveFocus();
		}
	);
	test(
		presentation + ' closes a removed discussion even when its group marker remains',
		async () => {
			const onOpenChange = vi.fn();
			const props = {
				presentation,
				items: [...items, { id: 'more', x: 15.05, y: 25.05, label: 'Byline' }],
				children,
				clusterRadius: 30,
				onOpenChange
			};
			const view = await renderInBrowser(CommentPin, props);
			await userEvent.click(page.getByRole('button', { name: /Comments.*2/ }));
			await userEvent.click(page.getByRole('button', { name: 'Byline', exact: true }));
			await view.rerender({ ...props, items });
			await expect.element(page.getByText('Reply to Byline')).not.toBeInTheDocument();
			await expect.poll(() => onOpenChange.mock.calls.at(-1)?.[1]?.reason).toBe('trigger-unmount');
			expect(onOpenChange).toHaveBeenCalledTimes(2);
		}
	);
}

test('dragging a marker previews its position, commits clamped percentages on drop and swallows the click', async () => {
	const onMove = vi.fn();
	const onOpenChange = vi.fn();
	await renderInBrowser(CommentPin, { items, children, onMove, onOpenChange });
	const surface = document.querySelector<HTMLElement>('[data-slot="comment-pin"]')!;
	const host = surface.parentElement!;
	host.style.position = 'relative';
	host.style.width = '400px';
	host.style.height = '200px';
	const marker = page.getByRole('button', { name: 'Title', exact: true }).element() as HTMLElement;
	const box = marker.getBoundingClientRect();
	const startX = box.left + box.width / 2;
	const startY = box.top + box.height / 2;
	const dispatch = (target: EventTarget, type: string, clientX: number, clientY: number) =>
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				cancelable: true,
				pointerId: 1,
				button: 0,
				buttons: type === 'pointerup' ? 0 : 1,
				clientX,
				clientY
			})
		);

	// Drag right by 100px (+25% of 400px) and down by 50px (+25% of 200px): 15 -> 40, 25 -> 50.
	dispatch(marker, 'pointerdown', startX, startY);
	dispatch(surface, 'pointermove', startX + 100, startY + 50);
	await expect.poll(() => marker.getAttribute('data-dragging')).toBe('');
	await expect.poll(() => marker.style.left).toBe('40%');
	expect(marker.style.top).toBe('50%');
	expect(onMove).not.toHaveBeenCalled();

	dispatch(surface, 'pointerup', startX + 100, startY + 50);
	marker.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
	expect(onMove).toHaveBeenCalledExactlyOnceWith({ item: items[0], x: 40, y: 50 });
	expect(onOpenChange).not.toHaveBeenCalled();
	await expect.poll(() => marker.getAttribute('data-dragging')).toBeNull();
});

test('a11y:comment-pin.reposition Escape cancels an in-progress marker drag without committing, and arrow keys nudge a focused marker', async () => {
	const onMove = vi.fn();
	await renderInBrowser(CommentPin, { items, children, onMove });
	const surface = document.querySelector<HTMLElement>('[data-slot="comment-pin"]')!;
	const host = surface.parentElement!;
	host.style.position = 'relative';
	host.style.width = '400px';
	host.style.height = '200px';
	const marker = page.getByRole('button', { name: 'Title', exact: true }).element() as HTMLElement;
	const box = marker.getBoundingClientRect();
	const startX = box.left + box.width / 2;
	const startY = box.top + box.height / 2;

	marker.dispatchEvent(
		new PointerEvent('pointerdown', {
			bubbles: true,
			cancelable: true,
			pointerId: 2,
			button: 0,
			buttons: 1,
			clientX: startX,
			clientY: startY
		})
	);
	surface.dispatchEvent(
		new PointerEvent('pointermove', {
			bubbles: true,
			cancelable: true,
			pointerId: 2,
			button: 0,
			buttons: 1,
			clientX: startX + 80,
			clientY: startY + 40
		})
	);
	await expect.poll(() => marker.getAttribute('data-dragging')).toBe('');
	await userEvent.keyboard('{Escape}');
	await expect.poll(() => marker.getAttribute('data-dragging')).toBeNull();
	expect(marker.style.left).toBe('15%');
	expect(marker.style.top).toBe('25%');
	expect(onMove).not.toHaveBeenCalled();

	// Keyboard nudging: ArrowRight (+1%) and Shift+ArrowDown (+5%).
	marker.focus();
	await userEvent.keyboard('{ArrowRight}');
	expect(onMove).toHaveBeenLastCalledWith({ item: items[0], x: 16, y: 25 });
	await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
	expect(onMove).toHaveBeenLastCalledWith({ item: items[0], x: 15, y: 30 });
});

test('grouped cluster markers do not drag', async () => {
	const onMove = vi.fn();
	const clustered = [...items, { id: 'more', x: 15.05, y: 25.05, label: 'Byline' }];
	await renderInBrowser(CommentPin, { items: clustered, children, clusterRadius: 30, onMove });
	const groupLocator = page.getByRole('button', { name: /Comments.*2/ });
	await expect.element(groupLocator).toHaveAttribute('data-cluster-size', '2');
	const group = groupLocator.element() as HTMLElement;
	const box = group.getBoundingClientRect();
	group.dispatchEvent(
		new PointerEvent('pointerdown', {
			bubbles: true,
			cancelable: true,
			pointerId: 3,
			button: 0,
			buttons: 1,
			clientX: box.left + box.width / 2,
			clientY: box.top + box.height / 2
		})
	);
	group.dispatchEvent(
		new PointerEvent('pointermove', {
			bubbles: true,
			cancelable: true,
			pointerId: 3,
			button: 0,
			buttons: 1,
			clientX: box.left + 80,
			clientY: box.top + 40
		})
	);
	expect(group.getAttribute('data-dragging')).toBeNull();
	group.focus();
	await userEvent.keyboard('{ArrowRight}');
	expect(onMove).not.toHaveBeenCalled();
});
