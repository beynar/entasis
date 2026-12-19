import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import Kanban from './Kanban.svelte';

const columns = ['a', 'b', 'c', 'd'].map((id) => ({
	id,
	title: id,
	cards: [{ id: 'card-' + id, title: 'Card ' + id }]
}));

const root = () => document.querySelector<HTMLElement>('[data-kanban]')!;
const visibleColumns = () =>
	Array.from(
		root().querySelectorAll<HTMLElement>('[data-kanban-column]'),
		(el) => el.dataset.kanbanColumn
	);

test('switches between a full board and a single column without replacing the board', async () => {
	const { rerender } = await render(Kanban, { props: { columns, sortableColumns: false } });
	const board = root();
	await nextFrame();
	expect(visibleColumns()).toEqual(['a', 'b', 'c', 'd']);
	for (const col of columns) {
		await rerender({ columns: [col] });
		await nextFrame();
		expect(visibleColumns()).toEqual([col.id]);
		expect(board.textContent).toContain(col.cards[0].title);
		await rerender({ columns });
		await nextFrame();
		expect(visibleColumns()).toEqual(['a', 'b', 'c', 'd']);
		expect(root()).toBe(board);
	}
});

test('the chosen phone column occupies its new position immediately when the others disappear', async () => {
	const { rerender } = await render(Kanban, { props: { columns, sortableColumns: false } });
	const board = root();
	await nextFrame();
	const left = board.querySelector('[data-kanban-column]')!.getBoundingClientRect().left;
	await rerender({ columns: [columns[3]] });
	await nextFrame();
	expect(visibleColumns()).toEqual(['d']);
	const chosen = board.querySelector('[data-kanban-column]')!;
	expect(Math.abs(chosen.getBoundingClientRect().left - left)).toBeLessThan(1);
});

test('changing columns while dragging cannot leave the removed column on screen', async () => {
	const { rerender } = await render(Kanban, { props: { columns } });
	await nextFrame();
	const handle = root().querySelector<HTMLElement>('[data-dnd-handle]')!;
	const source = handle.closest<HTMLElement>('[draggable="true"]')!;
	const transfer = new DataTransfer();
	const start = handle.getBoundingClientRect();
	const options = {
		bubbles: true,
		cancelable: true,
		clientX: start.left + 10,
		clientY: start.top + 10,
		dataTransfer: transfer
	};
	handle.dispatchEvent(new PointerEvent('pointerdown', { ...options, isPrimary: true }));
	source.dispatchEvent(new DragEvent('dragstart', options));
	await nextFrame();
	const target = root().querySelector<HTMLElement>('[data-kanban-column="b"]')!;
	const rect = target.getBoundingClientRect();
	const move = { ...options, clientX: rect.right - 10, clientY: rect.top + 10 };
	target.dispatchEvent(new DragEvent('dragenter', move));
	target.dispatchEvent(new DragEvent('dragover', move));
	await nextFrame();
	try {
		expect(visibleColumns()).toEqual(['b', 'a', 'c', 'd']);
		await rerender({ columns: [columns[1]] });
		await nextFrame();
		expect(visibleColumns()).toEqual(['b']);
	} finally {
		source.dispatchEvent(new DragEvent('dragend', move));
	}
});

test('columns fill the available width and empty lists stretch to accept a drop', async () => {
	const { rerender } = await render(Kanban, {
		props: {
			columns: [
				{
					...columns[0],
					cards: [
						{ id: 'desc', title: 'Title', description: 'Long description '.repeat(60) },
						...columns[1].cards
					]
				},
				{ ...columns[2], cards: [] }
			]
		}
	});
	const board = root();
	board.style.width = '960px';
	await nextFrame();
	const [first, empty] = board.querySelectorAll<HTMLElement>('[data-kanban-column]');
	expect(first.offsetWidth).toBeGreaterThan(440);
	expect(Math.abs(first.offsetWidth - empty.offsetWidth)).toBeLessThan(2);
	expect(empty.offsetHeight).toBe(first.offsetHeight);
	expect(empty.querySelector<HTMLElement>('[data-dnd-list]')!.offsetHeight).toBeGreaterThan(75);
	const desc = first.querySelector<HTMLElement>('[data-dnd-item="desc"] > div > :last-child')!;
	expect(getComputedStyle(desc).webkitLineClamp).toBe('2');
	await rerender({ descriptionLines: 0, columnHeight: 'auto' });
	expect(getComputedStyle(desc).webkitLineClamp).toBe('none');
	expect(empty.offsetHeight).toBeLessThan(first.offsetHeight);
});

test.each(['ltr', 'rtl'] as const)(
	'scrolls one column inside page gutters and clears controls on resize (%s)',
	async (dir) => {
		const { rerender } = await render(Kanban, {
			props: { columns, dir, bleed: true, scrollButtons: true, columnMinWidth: '240px' }
		});
		const board = root();
		const frame = board.parentElement!;
		const host = frame.parentElement!;
		host.style.cssText = 'width:520px;padding:0 40px 0 24px';
		const button = (side: string) =>
			frame.querySelector<HTMLButtonElement>('[data-kanban-scroll="' + side + '"]');
		await expect.poll(() => board.offsetWidth).toBe(520);
		expect(board.getBoundingClientRect().left).toBeCloseTo(host.getBoundingClientRect().left, 0);
		expect(host.scrollWidth).toBe(host.clientWidth);
		expect(getComputedStyle(board).scrollPaddingLeft).toBe('24px');
		expect(getComputedStyle(board).scrollPaddingRight).toBe('40px');
		const first = board.querySelector<HTMLElement>('[data-kanban-column]')!.getBoundingClientRect();
		const box = frame.getBoundingClientRect();
		expect(dir === 'ltr' ? first.left - box.left : first.right - box.right).toBeCloseTo(0, 0);
		expect(button('previous')).toBeNull();
		await expect.poll(() => !!button('next')).toBe(true);
		const [a, b] = board.querySelectorAll<HTMLElement>('[data-kanban-column]');
		button('next')!.click();
		await expect
			.poll(() => Math.abs(board.scrollLeft))
			.toBeCloseTo(Math.abs(a.offsetLeft - b.offsetLeft), 0);
		await expect.poll(() => !!button('previous')).toBe(true);
		board.scrollLeft = dir === 'ltr' ? board.scrollWidth : -board.scrollWidth;
		await expect.poll(() => button('next')).toBeNull();
		await rerender({ columns: [columns[0]] });
		await expect.poll(() => button('previous')).toBeNull();
		expect(board.scrollWidth).toBe(board.clientWidth);
		expect(board.hasAttribute('tabindex')).toBe(false);
		host.style.padding = '0 12px';
		await expect.poll(() => getComputedStyle(board).scrollPaddingLeft).toBe('12px');
	}
);

test('buttons stay centered where the board is visible as a page scrolls', async () => {
	const { rerender } = await render(Kanban, {
		props: { columns, scrollButtons: true, columnHeight: '800px' }
	});
	const board = root();
	const host = board.parentElement!.parentElement!;
	host.style.cssText = 'width:450px;height:340px;overflow:auto';
	// Apply the same change a phone layout would make.
	await rerender({ columns: columns.slice(0, 3) });
	const middle = () => {
		const button = host.querySelector<HTMLElement>('[data-kanban-scroll="next"]');
		if (!button) return null;
		const rect = button.getBoundingClientRect();
		return rect.top + rect.height / 2 - host.getBoundingClientRect().top;
	};
	await expect.poll(middle).toBeCloseTo(170, 0);
	host.scrollTop = 215;
	await expect.poll(middle).toBeCloseTo(170, 0);
	expect(board.classList.contains('scroll-fade-x')).toBe(false);
	await rerender({ scrollFade: true });
	expect(board.classList.contains('scroll-fade-x')).toBe(true);
});

test('swimlanes and headers follow the visible columns in a full-height viewport', async () => {
	const lanes = [
		{ id: 'one', title: 'One' },
		{ id: 'two', title: 'Two' }
	];
	const { rerender } = await render(Kanban, {
		props: { columns, lanes, class: 'h-full', bleed: true, scrollButtons: true }
	});
	const board = root();
	const host = board.parentElement!.parentElement!;
	host.style.cssText = 'width:480px;height:340px;padding-inline:24px';
	await expect.poll(() => board.offsetWidth).toBe(480);
	expect(board.offsetHeight).toBe(340);
	expect(board.scrollWidth).toBeGreaterThan(board.clientWidth);
	await rerender({ columns: [columns[3]] });
	await nextFrame();
	expect(visibleColumns()).toEqual(['d', 'd', 'd']);
	expect(board.scrollWidth).toBe(board.clientWidth);
	for (const cell of board.querySelectorAll<HTMLElement>('[data-kanban-column]')) {
		expect(cell.offsetWidth).toBe(432);
		expect(cell.getBoundingClientRect().left - board.getBoundingClientRect().left).toBeCloseTo(
			24,
			0
		);
	}
	await rerender({ columns });
	expect(visibleColumns()).toEqual(Array(3).fill(['a', 'b', 'c', 'd']).flat());
});
