// What the review of the AI, document and media components found, each in the state it broke in.
import '../../app.css';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nextFrame } from '$lib/testing/browser.test-helper.js';
import Harness from './AIReviewHarness.test.svelte';

afterEach(() => vi.unstubAllGlobals());

const editor = () => document.querySelector<HTMLElement>('[contenteditable="true"]')!;
const focusEditor = async () => {
	await userEvent.click(editor());
	await expect.poll(() => editor().contains(document.activeElement)).toBe(true);
};

test('AIChat: once the app has stopped the reply, the composer sends again', async () => {
	const onSubmit = vi.fn();
	await render(Harness, { props: { scenario: 'stop', onSubmit } });
	const stop = page.getByRole('button', { name: 'Stop response' });
	await userEvent.click(stop);
	await expect.element(stop).not.toBeInTheDocument();
	await focusEditor();
	await userEvent.keyboard('Next one{Enter}');
	await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
});

test('RichTextInput: Enter sends when the suggestions have nothing to offer', async () => {
	const onSubmit = vi.fn();
	await render(Harness, { props: { scenario: 'trigger', onSubmit } });
	await focusEditor();
	await userEvent.keyboard('/fi');
	await expect.element(page.getByRole('option', { name: 'Fix' })).toBeVisible();
	await userEvent.keyboard('nothing');
	await expect.element(page.getByRole('option', { name: 'Fix' })).not.toBeInTheDocument();
	await userEvent.keyboard('{Enter}');
	await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
});

describe('RichTextInput links', () => {
	const linkField = page.getByRole('textbox', { name: 'Link URL' });
	const selectAll = async () => {
		await focusEditor();
		await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
		await nextFrame();
	};

	test('Enter in the address applies it, and does not send the form around', async () => {
		const onSubmit = vi.fn();
		await render(Harness, { props: { scenario: 'link', onSubmit } });
		await selectAll();
		await userEvent.click(page.getByRole('button', { name: 'Link' }));
		await userEvent.fill(linkField, 'https://example.com');
		expect(linkField.element().closest('form')!.parentElement!.closest('form')).toBeNull();
		// The Escape that drops a word being composed is not for the field.
		linkField
			.element()
			.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, isComposing: true })
			);
		await nextFrame();
		await userEvent.keyboard('{Enter}');
		await expect
			.element(page.getByText('[some words here](https://example.com)'))
			.toBeInTheDocument();
		expect(onSubmit).not.toHaveBeenCalled();
	});

	test('an address left there does not come back with the next selection', async () => {
		await render(Harness, { props: { scenario: 'link-hover' } });
		await selectAll();
		await userEvent.click(page.getByRole('button', { name: 'Link' }));
		await expect.element(linkField).toBeVisible();
		await userEvent.click(page.getByRole('button', { name: 'Elsewhere' }));
		await expect.element(linkField).not.toBeInTheDocument();
		await selectAll();
		await expect.element(page.getByRole('button', { name: 'Link' })).toBeVisible();
		await expect.element(linkField).not.toBeInTheDocument();
	});
});

/** Ten silent seconds. */
function silence() {
	const rate = 8000;
	const bytes = new Uint8Array(44 + rate * 10).fill(128);
	const view = new DataView(bytes.buffer);
	const text = (offset: number, value: string) =>
		[...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
	text(0, 'RIFF');
	view.setUint32(4, bytes.length - 8, true);
	text(8, 'WAVEfmt ');
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, rate, true);
	view.setUint32(28, rate, true);
	view.setUint16(32, 1, true);
	view.setUint16(34, 8, true);
	text(36, 'data');
	view.setUint32(40, rate * 10, true);
	return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
}

describe('players', () => {
	test('start from the time they are given', async () => {
		await render(Harness, { props: { scenario: 'audio', src: silence() } });
		const audio = document.querySelector('audio')!;
		await expect.poll(() => audio.readyState).toBeGreaterThan(0);
		await expect.poll(() => audio.currentTime).toBeCloseTo(5, 1);
		expect(Number(document.querySelector('output')!.textContent)).toBeCloseTo(5, 1);
	});

	test.each(['audio', 'video'] as const)('%s: a file that is not there says so', async (kind) => {
		await render(Harness, { props: { scenario: kind, src: `data:${kind}/mp4;base64,AAAA` } });
		await expect.element(page.getByText(/playback failed/i).first()).toBeVisible();
	});
});

test('AIReasoning: what the reader opens stays open once the thinking ends', async () => {
	const { rerender } = await render(Harness, { props: { scenario: 'reasoning', reasoning: true } });
	const trigger = page.getByRole('button');
	await userEvent.click(trigger);
	await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
	await rerender({ reasoning: false });
	await new Promise((resolve) => setTimeout(resolve, 100));
	await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
});

test('AIReasoning: nor what they opened before it started', async () => {
	const { rerender } = await render(Harness, {
		props: { scenario: 'reasoning', reasoning: false }
	});
	const trigger = page.getByRole('button');
	await userEvent.click(trigger);
	await rerender({ reasoning: true });
	await rerender({ reasoning: false });
	await new Promise((resolve) => setTimeout(resolve, 100));
	await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
});

describe('DocumentViewer spreadsheets', () => {
	class SpreadsheetWorker {
		onmessage: ((event: MessageEvent) => void) | null = null;
		postMessage() {
			const sheet = (name: string, size: number) => ({
				name,
				rowCount: 3,
				columnCount: 3,
				cells: [{ row: 0, column: 0, text: name, raw: name }],
				merges: [],
				columns: [{ index: 0, size, hidden: false }],
				rows: []
			});
			const value = { warnings: [], sheets: [sheet('January', 80), sheet('February', 200)] };
			queueMicrotask(() =>
				this.onmessage?.(new MessageEvent('message', { data: { ok: true, value } }))
			);
		}
		terminate() {}
	}

	test('stay on their sheet when the same file is read again', async () => {
		vi.stubGlobal('Worker', SpreadsheetWorker);
		const { rerender } = await render(Harness, { props: { scenario: 'sheets' } });
		const tab = page.getByRole('tab', { name: 'February' });
		await expect.element(tab).toHaveAttribute('aria-selected', 'true');
		await rerender({ password: 'open sesame' });
		await nextFrame();
		await expect.element(tab).toHaveAttribute('aria-selected', 'true');
	});

	test('open on the sheet asked for, and each sheet and zoom has its own sizes', async () => {
		vi.stubGlobal('Worker', SpreadsheetWorker);
		await render(Harness, { props: { scenario: 'sheets' } });
		await expect
			.element(page.getByRole('tab', { name: 'February' }))
			.toHaveAttribute('aria-selected', 'true');
		const cell = () => document.querySelector<HTMLElement>('[role="gridcell"]')!;
		await expect.poll(() => cell()?.style.width).toBe('200px');
		await userEvent.click(page.getByRole('tab', { name: 'January' }));
		await expect.poll(() => cell().style.width).toBe('80px');
		await userEvent.click(page.getByRole('button', { name: 'Zoom in' }));
		await expect.poll(() => parseFloat(cell().style.width)).toBeGreaterThan(80);
		const second = document.querySelectorAll<HTMLElement>('[role="gridcell"]')[1];
		expect(parseFloat(second.style.left)).toBeCloseTo(
			parseFloat(cell().style.left) + parseFloat(cell().style.width),
			0
		);
	});
});
