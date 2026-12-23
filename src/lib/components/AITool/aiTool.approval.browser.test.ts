import '../../../app.css';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Harness from './AIToolApprovalHarness.test.svelte';
import type { AIToolApprovalResponse, AIToolCall } from './aiTool.props.js';

const call = (id: string, over: Partial<AIToolCall> = {}): AIToolCall => ({
	id,
	name: 'delete_file',
	status: 'approval-requested',
	input: { path: `src/${id}.ts` },
	approval: { id: `approval-${id}` },
	...over
});
const answered = (id: string, approved = true) =>
	call(id, {
		status: approved ? 'approval-responded' : 'output-denied',
		approval: { id: `approval-${id}`, approved }
	});
const button = (name: string) => page.getByRole('button', { name, exact: true });
const open = () => document.querySelector('[data-testid=open]')?.textContent;

describe('a call that waits for approval', () => {
	test('shows no buttons, and stays closed, when the app takes no answer', async () => {
		await render(Harness, { props: { tools: [call('a')] } });
		await expect.element(page.getByText('Awaiting approval')).toBeVisible();
		expect(document.querySelector('[data-slot=ai-tool-approval]')).toBeNull();
		expect(open()).toBe('');
	});

	test('is open to be read, and its answer names the call', async () => {
		const onApprovalResponse = vi.fn();
		const tool = call('a');
		await render(Harness, { props: { tools: [tool], onApprovalResponse } });
		expect(open()).toBe('a');
		expect(document.querySelector('[data-slot=ai-tool-call-panel-content]')?.textContent).toContain(
			'src/a.ts'
		);
		await expect.element(page.getByRole('group', { name: 'Delete file' })).toBeVisible();
		await button('Deny').click();
		await button('Approve').click();
		const answers = onApprovalResponse.mock.calls.map(([answer]) => answer);
		expect(answers.map(({ approved }: AIToolApprovalResponse) => approved)).toEqual([false, true]);
		expect(answers[0].tool.approval.id).toBe('approval-a');
		expect(answers[0].index).toBe(0);
	});

	test('takes one answer while the handler works, then takes another if it failed', async () => {
		let fail = () => {};
		const onApprovalResponse = vi.fn(
			() => new Promise<void>((_, reject) => (fail = () => reject(new Error('offline'))))
		);
		const seen = vi.fn((event: PromiseRejectionEvent) => event.preventDefault());
		window.addEventListener('unhandledrejection', seen);
		await render(Harness, { props: { tools: [call('a')], onApprovalResponse } });
		await button('Approve').click();
		await expect.element(button('Deny')).toBeDisabled();
		await expect.element(button('Approve')).toHaveAttribute('aria-busy', 'true');
		await userEvent.keyboard('{Enter}');
		expect(onApprovalResponse).toHaveBeenCalledTimes(1);
		fail();
		await expect.element(button('Deny')).toBeEnabled();
		await button('Deny').click();
		expect(onApprovalResponse).toHaveBeenCalledTimes(2);
		expect(seen).toHaveBeenCalledTimes(1);
		window.removeEventListener('unhandledrejection', seen);
	});

	test('opens when the request comes, and closes once it is answered', async () => {
		const onValueChange = vi.fn();
		const props = { onApprovalResponse: () => {}, onValueChange };
		const { rerender } = await render(Harness, {
			props: { ...props, tools: [call('a', { status: 'streaming' })] }
		});
		expect(open()).toBe('');
		await rerender({ ...props, tools: [call('a')] });
		expect(open()).toBe('a');
		await rerender({ ...props, tools: [answered('a')] });
		expect(open()).toBe('');
		expect(onValueChange.mock.calls).toEqual([[['a']], [[]]]);
	});

	test('closes once answered when it was waiting from the start', async () => {
		const props = { onApprovalResponse: () => {} };
		const { rerender } = await render(Harness, { props: { ...props, tools: [call('a')] } });
		expect(open()).toBe('a');
		await rerender({ ...props, tools: [answered('a')] });
		expect(open()).toBe('');
	});

	test('leaves open what the person had opened', async () => {
		const props = { onApprovalResponse: () => {}, value: ['a'] };
		const { rerender } = await render(Harness, { props: { ...props, tools: [call('a')] } });
		await rerender({ ...props, tools: [answered('a')] });
		expect(open()).toBe('a');
	});

	test('hands the focus on: to the next request, then to the row', async () => {
		const props = { onApprovalResponse: () => {} };
		const { rerender } = await render(Harness, {
			props: { ...props, tools: [call('a'), call('b')] }
		});
		const requests = document.querySelectorAll('[data-slot=ai-tool-approval]');
		expect(requests).toHaveLength(2);
		requests[0].querySelectorAll('button')[1].focus();
		await rerender({ ...props, tools: [answered('a'), call('b')] });
		await expect
			.poll(() => document.activeElement?.closest('[data-slot=ai-tool-approval]'))
			.toBe(requests[1]);
		await rerender({ ...props, tools: [answered('a'), answered('b', false)] });
		await expect
			.poll(() => document.activeElement?.matches('[data-slot=ai-tool] button[aria-expanded]'))
			.toBe(true);
	});

	test('keeps its answer on its way when the call is closed and opened again', async () => {
		const onApprovalResponse = vi.fn(() => new Promise<void>(() => {}));
		await render(Harness, { props: { tools: [call('a')], onApprovalResponse } });
		await button('Approve').click();
		const row = page.getByRole('button', { name: /Delete file/ });
		await row.click();
		await expect.poll(() => button('Approve').elements().length).toBe(0);
		await row.click();
		await expect.element(button('Deny')).toBeDisabled();
		expect(onApprovalResponse).toHaveBeenCalledTimes(1);
	});

	test('does not take the focus of someone who is elsewhere', async () => {
		const props = { onApprovalResponse: () => {} };
		const { rerender } = await render(Harness, { props: { ...props, tools: [call('a')] } });
		await rerender({ ...props, tools: [answered('a')] });
		await new Promise((done) => setTimeout(done, 50));
		expect(document.activeElement).toBe(document.body);
	});
});

describe('browser agents', () => {
	const page = document as unknown as { modelContext?: unknown };
	afterEach(() => delete page.modelContext);

	test('are offered the buttons of the page, not the answer', async () => {
		type Tool = { name: string; inputSchema: { properties: { id?: { enum?: string[] } } } };
		const offered = new Map<string, Tool>();
		Object.defineProperty(document, 'modelContext', {
			configurable: true,
			value: { registerTool: async (tool: Tool) => void offered.set(tool.name, tool) }
		});
		await render(Harness, {
			props: { tools: [call('a')], onApprovalResponse: () => {}, outside: 'Archive' }
		});
		await expect.element(button('Approve')).toBeVisible();
		await expect
			.poll(() => offered.get('click_button')?.inputSchema.properties.id?.enum)
			.toEqual(['archive']);
	});
});
