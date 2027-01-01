// Scrolling, the scroll-to-latest button and the transcript's status rows need real layout.
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { AIThreadItem } from './aiThread.props.js';
import Harness from './AIThreadHarness.test.svelte';

const history = (turns: number): AIThreadItem[] =>
	Array.from({ length: turns }, (_, turn): AIThreadItem[] => [
		{ id: `u${turn}`, role: 'user', content: `Question ${turn + 1}` },
		{
			id: `a${turn}`,
			role: 'assistant',
			content: `Answer ${turn + 1}. ${'The rollout needs compatibility, telemetry, and approval gates. '.repeat(3)}`
		}
	]).flat();

const viewport = () =>
	document.querySelector<HTMLElement>('[data-slot="ai-thread-viewport"]') as HTMLElement;
const scrollButton = () =>
	document.querySelector<HTMLElement>('[data-slot="ai-thread-scroll-button"]');
const distanceToEnd = () => {
	const node = viewport();
	return node.scrollHeight - node.clientHeight - node.scrollTop;
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 120));
/** The reader dragging the transcript up by `distance` px (its scrollbar, a touch pan): a press on it,
 *  the scroll, the release. A scroll with no input is layout, which never stops following. */
const dragUp = async (distance: number) => {
	viewport().dispatchEvent(
		new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })
	);
	viewport().scrollTop = viewport().scrollTop - distance;
	await new Promise((resolve) => requestAnimationFrame(resolve));
	window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' }));
};

async function renderAtEnd(props: Record<string, unknown> = {}) {
	const screen = await render(Harness, { props: { messages: history(12), ...props } });
	await expect.poll(() => viewport()?.scrollHeight > viewport()?.clientHeight).toBe(true);
	await expect.poll(() => distanceToEnd()).toBeLessThan(2);
	await settle();
	return screen;
}

describe('scroll-to-latest button', () => {
	for (const type of ['touch', 'pointer'] as const) {
		test(`an immediate ${type} drag wins over initial positioning`, async () => {
			const messages = Array.from({ length: 36 }, (_, i): AIThreadItem => ({
				id: 'm' + i,
				role: i % 2 ? 'assistant' : 'user',
				content: 'Entry ' + i + ' ' + 'Notes on a long conversation. '.repeat(5)
			}));
			const { rerender } = await render(Harness, { props: { messages } });
			const node = viewport();
			const frame = () => new Promise(requestAnimationFrame);
			for (
				let i = 0;
				i < 10 && (node.scrollHeight <= node.clientHeight || distanceToEnd() > 2);
				i++
			)
				await frame();
			expect(distanceToEnd()).toBeLessThan(3);
			node.dispatchEvent(
				type === 'touch'
					? new Event('touchstart', { bubbles: true })
					: new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })
			);
			node.scrollTop -= 300;
			await frame();
			window.dispatchEvent(
				type === 'touch'
					? new Event('touchend')
					: new PointerEvent('pointerup', { pointerType: 'mouse' })
			);
			await settle();
			expect(distanceToEnd()).toBeGreaterThan(180);
			expect(scrollButton()).not.toBeNull();
			await rerender({
				messages: [...messages, { id: 'next', role: 'assistant', content: 'New reply' }]
			});
			await settle();
			expect(distanceToEnd()).toBeGreaterThan(180);
		});
	}

	test('a press without scrolling at mount keeps following later output', async () => {
		const { rerender } = await render(Harness, { props: { messages: history(18) } });
		viewport().dispatchEvent(
			new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })
		);
		await new Promise(requestAnimationFrame);
		window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'mouse' }));
		await rerender({ messages: history(20) });
		await settle();
		await expect.poll(distanceToEnd).toBeLessThan(2);
		expect(scrollButton()).toBeNull();
	});

	test('appears after a wheel scroll up, sits centred, and brings the view back', async () => {
		await renderAtEnd();
		expect(scrollButton()).toBeNull();

		await page.elementLocator(viewport()).wheel({ delta: { y: -300 } });
		await expect.poll(() => scrollButton()).not.toBeNull();
		// The view stays where the wheel left it. How far that is varies: WebKit scrolls a wheel
		// smoothly, and the virtualizer's correction for rows measured as they scroll in can cut it
		// short. What must not happen is a pull back to the end.
		await settle();
		await settle();
		expect(distanceToEnd()).toBeGreaterThan(8);
		expect(scrollButton()).not.toBeNull();

		const container = document.querySelector('[data-testid="container"]')!.getBoundingClientRect();
		const button = scrollButton()!.getBoundingClientRect();
		expect(Math.abs(button.left + button.width / 2 - (container.left + container.width / 2))).toBe(
			0
		);
		expect(getComputedStyle(scrollButton()!).borderTopLeftRadius).not.toBe('0px');

		scrollButton()!.click();
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		await expect.poll(() => scrollButton()).toBeNull();
	});

	test('appears after a keyboard scroll and after a scrollbar-style scroll', async () => {
		await renderAtEnd();
		viewport().focus();
		await userEvent.keyboard('{PageUp}');
		await expect.poll(() => scrollButton()).not.toBeNull();

		scrollButton()!.click();
		// The button hides at once, but the smooth scroll to the end is still landing; a scripted
		// scrollTop does not cancel it in WebKit the way a real drag does, so wait for it to land.
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		await expect.poll(() => scrollButton()).toBeNull();
		await settle();
		// A scrollbar drag: a press on the transcript, then plain scroll events.
		await dragUp(60);
		await expect.poll(() => scrollButton()).not.toBeNull();
	});
});

describe('following a streaming reply', () => {
	const streamingThread = (text: string): AIThreadItem[] => [
		...history(12),
		{ id: 'u-live', role: 'user', content: 'Draft the announcement.' },
		{ id: 'a-live', role: 'assistant', content: text }
	];

	test('scrolling up during a stream is never moved, and the very end re-pins', async () => {
		const screen = await renderAtEnd({ messages: streamingThread('Starting'), streaming: true });
		await page.elementLocator(viewport()).wheel({ delta: { y: -250 } });
		await expect.poll(() => scrollButton()).not.toBeNull();
		await settle();
		const parked = viewport().scrollTop;

		let text = 'Starting';
		for (let step = 0; step < 6; step += 1) {
			text += ' and another line of the streamed reply that grows the last row.'.repeat(2);
			await screen.rerender({ messages: streamingThread(text), streaming: true });
			await settle();
			expect(Math.abs(viewport().scrollTop - parked)).toBeLessThanOrEqual(1);
		}
		expect(distanceToEnd()).toBeGreaterThan(100);

		// Reaching the very end follows again.
		viewport().scrollTop = viewport().scrollHeight;
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		await settle();
		text += ' A final burst of output that grows the reply once more.'.repeat(4);
		await screen.rerender({ messages: streamingThread(text), streaming: true });
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		expect(scrollButton()).toBeNull();
	});

	test('a thread that fits on screen still follows after a wheel or a key up', async () => {
		const short = (text: string): AIThreadItem[] => [
			{ id: 'u', role: 'user', content: 'Hello' },
			{ id: 'a', role: 'assistant', content: text }
		];
		const screen = await render(Harness, { props: { messages: short('Hi'), streaming: true } });
		await settle();
		await page.elementLocator(viewport()).wheel({ delta: { y: -100 } });
		viewport().focus();
		await userEvent.keyboard('{PageUp}');
		await settle();
		await screen.rerender({ messages: short('A long line of output. '.repeat(200)) });
		await expect.poll(() => viewport().scrollHeight > viewport().clientHeight + 100).toBe(true);
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		expect(scrollButton()).toBeNull();
	});

	test('an appended row is in place on the first painted frame, without a smooth slide', async () => {
		const screen = await renderAtEnd({ messages: history(12) });
		await screen.rerender({
			messages: [...history(12), { id: 'u-new', role: 'user', content: 'Ship it.' }]
		});
		// One frame, then the task after its paint: the row must already be at the end.
		await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
		expect(distanceToEnd()).toBeLessThan(2);
	});

	test('a message appended as the viewport grows is followed', async () => {
		// Sending a message hides the follow-up suggestions under the thread, so its viewport grows
		// in the same update that appends the row. The virtualizer moves the offset up to keep the end
		// anchored; that move is not the reader scrolling up, so the new row must still be followed.
		const screen = await renderAtEnd({ messages: history(12), height: 400 });
		await screen.rerender({
			messages: [...history(12), { id: 'u-new', role: 'user', content: 'Ship it.' }],
			height: 434
		});
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		await settle();
		expect(distanceToEnd()).toBeLessThan(2);
		expect(scrollButton()).toBeNull();
	});

	test('a following thread keeps following when its viewport shrinks and grows back', async () => {
		// A question docked in place of the composer shrinks the thread; dismissing it grows the
		// thread back, which clamps the offset upward onto the end. That clamp is not the reader
		// scrolling up: output that arrives next must still be followed.
		const screen = await renderAtEnd({ messages: streamingThread('Starting'), streaming: true });
		await screen.rerender({ messages: streamingThread('Starting'), streaming: true, height: 220 });
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		await screen.rerender({ messages: streamingThread('Starting'), streaming: true, height: 400 });
		await settle();
		const longer = 'Starting, then a reply that grows past the fold. '.repeat(12);
		await screen.rerender({ messages: streamingThread(longer), streaming: true, height: 400 });
		await expect.poll(() => distanceToEnd()).toBeLessThan(2);
		expect(scrollButton()).toBeNull();
	});

	test('a layout change that leaves a reader at the end does not make the thread follow again', async () => {
		const long = 'A long streamed paragraph that fills the viewport. '.repeat(30);
		const screen = await renderAtEnd({ messages: streamingThread(long), streaming: true });
		await dragUp(150);
		await expect.poll(() => scrollButton()).not.toBeNull();
		await settle();

		// The last row shrinks under the reader: the view is clamped to the new end without them
		// scrolling there, so it must not follow when the row grows again.
		await screen.rerender({ messages: streamingThread('Short now.'), streaming: true });
		await settle();
		// What the reader sees: the row at the top of the view, and where it sits on screen.
		const top = viewport().getBoundingClientRect().top;
		const anchor = [...viewport().querySelectorAll<HTMLElement>('[data-index]')].find(
			(row) => row.getBoundingClientRect().bottom > top
		)!;
		const anchorTop = anchor.getBoundingClientRect().top;
		await screen.rerender({ messages: streamingThread(long), streaming: true });
		await settle();
		await settle();
		// Following would move it by the row's whole growth (over 300px here); the virtualizer may
		// still settle a few pixels of a correction it could not apply while the view was clamped.
		expect(Math.abs(anchor.getBoundingClientRect().top - anchorTop)).toBeLessThan(10);
		expect(distanceToEnd()).toBeGreaterThan(100);
	});

	test('rows mounted by a pinned re-measure raise no ResizeObserver loop error', async () => {
		const errors: string[] = [];
		const record = (event: ErrorEvent) => {
			if (/ResizeObserver/.test(event.message)) {
				errors.push(event.message);
				event.preventDefault();
			}
		};
		window.addEventListener('error', record);
		try {
			const long = 'A long streamed paragraph that fills the viewport. '.repeat(60);
			const screen = await renderAtEnd({ messages: streamingThread(long), streaming: true });
			// The last row shrinks while pinned: the virtualizer re-measures it from its resize
			// observer, the view moves up to the new end, and earlier rows mount in that same pass.
			for (const text of ['Short now.', long, 'Short again.']) {
				await screen.rerender({ messages: streamingThread(text), streaming: true });
				await settle();
			}
			await expect.poll(() => distanceToEnd()).toBeLessThan(2);
			expect(errors).toEqual([]);
		} finally {
			window.removeEventListener('error', record);
		}
	});

	test('a reply that has not started shows the pending row', async () => {
		await render(Harness, {
			props: { messages: [{ id: 'u', role: 'user', content: 'Hello' }], streaming: true }
		});
		await expect
			.poll(() => document.querySelector('[data-slot="ai-thread-pending-label"]')?.textContent)
			.toContain('Thinking');
		expect(
			document.querySelector('[data-slot="ai-thread-pending-label"]')?.classList.contains('shimmer')
		).toBe(true);
		expect(document.querySelector('[data-slot="ai-thread-live-region"]')?.textContent?.trim()).toBe(
			'Thinking…'
		);
	});

	test('the streaming reply shows a caret until it ends', async () => {
		const messages: AIThreadItem[] = [
			{ id: 'u', role: 'user', content: 'Hello' },
			{ id: 'a', role: 'assistant', content: 'Hi th' }
		];
		const screen = await render(Harness, { props: { messages, streaming: true } });
		await expect
			.poll(() => document.querySelector('[data-slot="ai-message-caret"]'))
			.not.toBeNull();
		await screen.rerender({ messages, streaming: false });
		await expect.poll(() => document.querySelector('[data-slot="ai-message-caret"]')).toBeNull();
	});
});

describe('turn units and status rows', () => {
	test('latest mode shows the final assistant bar and hover-hides the rest', async () => {
		await render(Harness, { props: { messages: history(2), height: 900 } });
		await expect
			.poll(() => document.querySelectorAll('[data-slot="ai-message-actions"]').length)
			.toBe(4);
		const opacities = Array.from(
			document.querySelectorAll<HTMLElement>('[data-slot="ai-message-actions"]')
		).map((node) => getComputedStyle(node).opacity);
		expect(opacities).toEqual(['0', '0', '0', '1']);
		// Hidden bars still take their row's height, so nothing is drawn under them.
		const bar = document.querySelectorAll<HTMLElement>('[data-slot="ai-message-actions"]')[1]!;
		expect(bar.getBoundingClientRect().height).toBeGreaterThan(20);
		expect(getComputedStyle(bar).position).toBe('static');
	});

	test('an error shows inline with a Retry button and no empty state behind it', async () => {
		const onErrorRetry = vi.fn();
		const screen = await render(Harness, {
			props: { messages: [], error: new Error('Provider down'), onErrorRetry }
		});
		await expect
			.poll(() => document.querySelector('[data-slot="ai-thread-error"]')?.textContent)
			.toContain('Provider down');
		expect(document.querySelector('[data-slot="ai-thread-empty"]')).toBeNull();
		document.querySelector<HTMLElement>('[data-slot="ai-thread-error-retry"]')!.click();
		expect(onErrorRetry).toHaveBeenCalledOnce();
		await screen.rerender({ error: undefined });
		await expect.poll(() => document.querySelector('[data-slot="ai-thread-empty"]')).not.toBeNull();
	});

	test('follow-up suggestions show after an assistant turn, not while streaming', async () => {
		const onSelect = vi.fn();
		const screen = await render(Harness, {
			props: { messages: history(1), suggestions: ['Add owners', 'List risks'], onSelect }
		});
		await expect
			.poll(() => document.querySelector('[data-slot="ai-thread-follow-ups"]')?.textContent)
			.toContain('Add owners');
		document.querySelector<HTMLElement>('[data-slot="ai-thread-follow-ups"] button')!.click();
		expect(onSelect).toHaveBeenCalledWith('Add owners');
		await screen.rerender({ streaming: true });
		await expect
			.poll(() => document.querySelector('[data-slot="ai-thread-follow-ups"]'))
			.toBeNull();
	});

	test('a pick in the table of contents holds, from the end and while a reply streams', async () => {
		const screen = await renderAtEnd({ showToc: true, streaming: true });
		await expect.poll(() => document.querySelector('[data-slot="ai-thread-toc"]')).not.toBeNull();
		document.querySelector<HTMLElement>('[data-slot="ai-thread-toc"] button')!.click();
		await settle();
		await settle();
		expect(viewport().scrollTop).toBeLessThan(100);
		await screen.rerender({
			messages: [...history(12), { id: 'more', role: 'assistant', content: 'More output' }]
		});
		await settle();
		expect(viewport().scrollTop).toBeLessThan(100);
		expect(scrollButton()).not.toBeNull();
	});

	test('a narrow thread drops the table of contents and its gutter', async () => {
		const screen = await renderAtEnd({ showToc: true, messages: history(12), width: 720 });
		await expect.poll(() => document.querySelector('[data-slot="ai-thread-toc"]')).not.toBeNull();
		expect(parseFloat(getComputedStyle(viewport()).paddingLeft)).toBeGreaterThan(0);
		await screen.rerender({ width: 360 });
		await expect.poll(() => document.querySelector('[data-slot="ai-thread-toc"]')).toBeNull();
		expect(getComputedStyle(viewport()).paddingLeft).toBe('0px');
	});
});

describe('turn layout', () => {
	const turns: AIThreadItem[] = [
		{ id: 'u1', role: 'user', content: 'Plan the launch' },
		{
			id: 'a1',
			role: 'assistant',
			parts: [
				{ type: 'reasoning', text: 'Weighing the gates.', state: 'done' },
				{ type: 'text', text: 'First part of the answer.' },
				{
					type: 'tool-search',
					toolCallId: 's1',
					state: 'output-available',
					input: { query: 'gates' },
					output: { hits: 2 }
				},
				{ type: 'text', text: 'Second part of the answer.' }
			]
		},
		{ id: 'u2', role: 'user', content: 'Thanks' },
		{ id: 'a2', role: 'assistant', content: 'Any time.' }
	];
	const rows = () =>
		[...document.querySelectorAll<HTMLElement>('[data-slot="ai-thread-item"]')].sort(
			(a, b) => Number(a.dataset.index) - Number(b.dataset.index)
		);
	const contentRect = (row: HTMLElement) =>
		row.querySelector('[data-slot="ai-thread-item-content"]')!.getBoundingClientRect();

	test('rows of a turn share one gap and turns are a larger fixed gap apart', async () => {
		await render(Harness, { props: { messages: turns, height: 560 } });
		await expect.poll(() => rows().length).toBe(8);
		expect(rows().map((row) => row.dataset.kind)).toEqual([
			'message',
			'reasoning',
			'message',
			'tool-group',
			'message',
			'actions',
			'message',
			'message'
		]);
		const [user, reasoning, first, tools, second, , nextUser] = rows();
		const gap = (a: HTMLElement, b: HTMLElement) => contentRect(b).top - contentRect(a).bottom;
		const inTurn = [gap(reasoning!, first!), gap(first!, tools!), gap(tools!, second!)];
		// Rows sit on whole-pixel offsets, so allow a subpixel of rounding.
		expect(Math.max(...inTurn) - Math.min(...inTurn)).toBeLessThan(1.5);
		// Every turn here ends with an action bar (hover-hidden, still taking its space). The bar
		// stands in for the turn gap: from a bar to the next turn is the in-turn gap.
		const betweenTurns = [gap(user!, reasoning!), gap(rows()[5]!, nextUser!)];
		expect(Math.abs(betweenTurns[0]! - betweenTurns[1]!)).toBeLessThan(1.5);
		expect(Math.abs(betweenTurns[0]! - inTurn[0]!)).toBeLessThan(1.5);
		// What the eye sees after a user bubble whose bar is hidden: larger than the in-turn gap, but
		// the hidden bar is not added on top of a full turn gap.
		const bubble = user!.querySelector('[data-slot="ai-message-content"]')!.getBoundingClientRect();
		const bar = user!.querySelector('[data-slot="ai-message-actions"]')!.getBoundingClientRect();
		expect(getComputedStyle(user!.querySelector('[data-slot="ai-message-actions"]')!).opacity).toBe(
			'0'
		);
		const visible = contentRect(reasoning!).top - bubble.bottom;
		expect(visible).toBeGreaterThan(inTurn[0]! + 4);
		expect(visible - bar.height - inTurn[0]!).toBeLessThan(8);
	});

	test('a turn without an action bar is a full turn gap from the next one', async () => {
		await render(Harness, {
			props: { messages: turns, height: 560, messageActionsVisibility: 'none' }
		});
		await expect.poll(() => rows().length).toBe(8);
		const [user, reasoning, first] = rows();
		const gap = (a: HTMLElement, b: HTMLElement) => contentRect(b).top - contentRect(a).bottom;
		expect(gap(user!, reasoning!)).toBeGreaterThan(gap(reasoning!, first!) + 4);
	});

	test('hovering any row of an earlier turn reveals that turn’s action bar', async () => {
		await render(Harness, { props: { messages: turns, height: 560 } });
		await expect.poll(() => rows().length).toBe(8);
		const bar = () =>
			rows()
				.find((row) => row.dataset.kind === 'actions')!
				.querySelector<HTMLElement>('[data-slot="ai-message-actions"]')!;
		await userEvent.unhover(rows()[0]!);
		await expect.poll(() => getComputedStyle(bar()).opacity).toBe('0');

		await userEvent.hover(rows()[2]!.querySelector('p')!);
		await expect.poll(() => getComputedStyle(bar()).opacity).toBe('1');

		await userEvent.hover(rows()[6]!.querySelector('p')!);
		await expect.poll(() => getComputedStyle(bar()).opacity).toBe('0');
	});

	test('a trailing system notice keeps the follow-ups and the latest bar', async () => {
		await render(Harness, {
			props: {
				messages: [
					{ id: 'u', role: 'user', content: 'hi' },
					{ id: 'a', role: 'assistant', content: 'Hello there.' },
					{ id: 's', role: 'system', content: 'Model switched' }
				],
				suggestions: ['Tell me more']
			}
		});
		await expect
			.poll(() => document.querySelector('[data-slot="ai-thread-follow-ups"]')?.textContent)
			.toContain('Tell me more');
		const assistant = document.querySelector<HTMLElement>('[data-from="assistant"]')!;
		expect(assistant.dataset.actionsVisibility).toBe('always');
	});

	test('horizontal resize above TOC threshold avoids clientWidth/clientHeight reads and still toggles TOC across threshold', async () => {
		await render(Harness, {
			props: { messages: history(8), width: 900, height: 320, showToc: true }
		});
		const container = document.querySelector<HTMLElement>('[data-testid="container"]')!;
		const viewport = document.querySelector<HTMLElement>('[data-slot="ai-thread-viewport"]')!;
		await expect.poll(() => document.querySelector('[data-slot="ai-thread-toc"]')).not.toBeNull();
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

		const cwDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!;
		let clientWidthReads = 0;
		Object.defineProperty(viewport, 'clientWidth', {
			configurable: true,
			get() {
				clientWidthReads += 1;
				return cwDesc.get!.call(this);
			}
		});
		try {
			for (const w of [940, 980, 1020, 1060]) {
				container.style.width = `${w}px`;
				await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
			}
			expect(clientWidthReads).toBe(0);
			expect(document.querySelector('[data-slot="ai-thread-toc"]')).not.toBeNull();

			// Crossing below TOC_MIN_VIEWPORT_WIDTH (480px) hides the TOC without clientWidth reads.
			container.style.width = '400px';
			await expect.poll(() => document.querySelector('[data-slot="ai-thread-toc"]')).toBeNull();
			expect(clientWidthReads).toBe(0);
		} finally {
			delete (viewport as unknown as Record<string, unknown>).clientWidth;
		}
	});
});

describe('a tool call that waits for approval', () => {
	const messages = [
		{
			id: 'a',
			role: 'assistant',
			parts: [
				{
					type: 'tool-deployPreview',
					toolCallId: 'call-1',
					state: 'approval-requested',
					input: { branch: 'main' },
					approval: { id: 'approval-1' }
				}
			]
		}
	] as AIThreadItem[];

	test('is answered from the transcript, with the id the AI SDK expects', async () => {
		const onToolApprovalResponse = vi.fn();
		await render(Harness, { props: { messages, onToolApprovalResponse } });
		await page.getByRole('button', { name: 'Approve', exact: true }).click();
		expect(onToolApprovalResponse).toHaveBeenCalledTimes(1);
		const [{ tool, approved }] = onToolApprovalResponse.mock.calls[0];
		expect([tool.approval.id, approved]).toEqual(['approval-1', true]);
	});

	test('shows its status alone when the app takes no answer', async () => {
		await render(Harness, { props: { messages } });
		await expect.element(page.getByText('Awaiting approval')).toBeVisible();
		expect(page.getByRole('button', { name: 'Approve', exact: true }).elements()).toEqual([]);
	});
});
