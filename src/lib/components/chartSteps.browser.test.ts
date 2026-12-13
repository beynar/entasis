import '../../app.css';
import { test, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tab } from '$lib/testing/browser.test-helper.js';
import Harness from './ChartStepsHarness.test.svelte';

const tip = () => document.querySelector('[role=tooltip]')?.textContent?.trim();
test('a11y:chart-steps.navigation a single stop per chart, full readings, keyboard navigation and Escape', async () => {
	const { container, rerender } = await render(Harness);
	await userEvent.hover(container.querySelector('[data-slot=number-ticker]')!);
	expect(tip()).toBeUndefined();
	container.querySelector('button')!.focus();
	await tab();
	await expect.poll(tip).toBe('Costs · -10 · 40 → 30');
	await userEvent.keyboard('{ArrowRight}');
	await expect.poll(tip).toBe('Refund · +5 · 30 → 35');
	await userEvent.keyboard('{Home}');
	await expect.poll(tip).toBe('Costs · -10 · 40 → 30');
	await userEvent.keyboard('{End}');
	await expect.poll(tip).toBe('Refund · +5 · 30 → 35');
	await tab();
	await expect
		.poll(tip)
		.toBe('Paid · 300 · 25% · Compared with Visits (1,200) · Change (Visits) -900 · -75%');
	await userEvent.keyboard('{Escape}');
	await expect.poll(tip).toBeUndefined();
	await rerender({ showValues: false });
	await userEvent.keyboard('{Home}');
	await expect.poll(tip).toBe('Visits · 1,200');
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(tip).toContain('Paid · 300');
	await rerender({ enabled: false });
	expect(container.querySelectorAll('li[tabindex]')).toHaveLength(0);
});

test('hover details follow the data, while keyboard focus follows step identity and direction', async () => {
	const { container, rerender } = await render(Harness);
	const chart = container.querySelector<HTMLElement>('[data-slot=funnel]')!;
	const last = chart.querySelector<HTMLElement>('li:last-child')!;
	await userEvent.hover(page.getByTestId('series'), { position: { x: 4, y: 4 } });
	await userEvent.hover(last);
	await expect
		.poll(tip)
		.toBe('Paid · 300 · 25% · Compared with Visits (1,200) · Change (Visits) -900 · -75%');
	last.focus();
	await rerender({ reverse: true, showValues: false });
	expect(chart.querySelector('li')).toBe(last);
	expect(chart.querySelector('li[tabindex="0"]')).toBe(last);
	chart.dir = 'rtl';
	last.focus();
	await userEvent.keyboard('{ArrowLeft}');
	expect(document.activeElement).toBe(last.nextElementSibling);
	await rerender({ enabled: false });
	await expect.poll(tip).toBeUndefined();
});

test('the demo button updates all readings under reduced motion and WebMCP only exposes the real action', async () => {
	type Tool = {
		name: string;
		inputSchema: { properties: { id: { enum: string[] } } };
		execute: (input: { id: string }, options: object) => Promise<unknown>;
	};
	const tools = new Map<string, Tool>();
	const prior = Object.getOwnPropertyDescriptor(document, 'modelContext');
	Object.defineProperty(document, 'modelContext', {
		configurable: true,
		value: {
			registerTool: (tool: Tool, { signal }: { signal: AbortSignal }) => {
				tools.set(tool.name, tool);
				signal.addEventListener('abort', () => {
					if (tools.get(tool.name) === tool) tools.delete(tool.name);
				});
				return Promise.resolve();
			}
		}
	});
	try {
		const { container } = await render(Harness, { props: { webmcp: true } });
		await expect
			.poll(() => tools.get('click_button')?.inputSchema.properties.id.enum)
			.toEqual(['add_visitor']);
		await tools.get('click_button')!.execute({ id: 'add_visitor' }, {});
		await expect
			.poll(() => container.querySelector('[data-slot=funnel-value]')?.textContent?.trim())
			.toBe('1,201');
		expect(container.querySelector('[data-slot=animated-number-text]')?.textContent).toBe('1,201');
		expect(container.querySelector('[data-animating]')).toBeNull();
	} finally {
		if (prior) Object.defineProperty(document, 'modelContext', prior);
		else Reflect.deleteProperty(document, 'modelContext');
	}
});
