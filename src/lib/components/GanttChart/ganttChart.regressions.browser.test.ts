import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import GanttChartRegressionsHarness from './GanttChartRegressionsHarness.test.svelte';

describe('GanttChart browser regressions', () => {
	test('a time header reveals its label only when it is clipped', async () => {
		await page.viewport(1024, 800);
		const { container } = await render(GanttChartRegressionsHarness);
		const selector = '[data-gantt-chart-part="time-header-upper"]';
		await expect.poll(() => container.querySelector(selector)).not.toBeNull();
		const header = container.querySelector<HTMLElement>(selector)!;
		header.style.width = '500px';
		header.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		expect(header).not.toHaveAttribute('title');
		header.style.width = '10px';
		await expect.poll(() => header.title).toBe(header.textContent!.trim());
		header.style.width = '500px';
		await expect.poll(() => header.hasAttribute('title')).toBe(false);
	});

	test('task progress fill and milestone border resolve non-transparent computed colors (C1)', async () => {
		await page.viewport(1024, 800);
		render(GanttChartRegressionsHarness);

		const progress = await expect
			.poll(() => document.querySelector<HTMLElement>('[data-gantt-chart-part="progress"]'))
			.not.toBeNull()
			.then(() => document.querySelector<HTMLElement>('[data-gantt-chart-part="progress"]')!);

		const bg = getComputedStyle(progress).backgroundColor;
		expect(bg).not.toBe('rgba(0, 0, 0, 0)');
		expect(bg).not.toBe('transparent');

		const milestone = document.querySelector<HTMLElement>('[data-gantt-chart-part="milestone"]')!;
		expect(milestone).not.toBeNull();
		const borderColor = getComputedStyle(milestone).borderTopColor;
		expect(borderColor).not.toBe('rgba(0, 0, 0, 0)');
		expect(borderColor).not.toBe('transparent');
	});

	test('row-0 task tooltip is portaled and fully visible in viewport (H3)', async () => {
		await page.viewport(1024, 800);
		render(GanttChartRegressionsHarness);

		const taskBar = await expect
			.poll(() =>
				document.querySelector<HTMLElement>(
					'[data-gantt-task-group="t1"] [data-gantt-chart-part="task"]'
				)
			)
			.not.toBeNull()
			.then(() =>
				document.querySelector<HTMLElement>(
					'[data-gantt-task-group="t1"] [data-gantt-chart-part="task"]'
				)!
			);

		taskBar.dispatchEvent(
			new PointerEvent('pointerenter', { bubbles: true, pointerType: 'mouse' })
		);

		const tooltip = await expect
			.poll(() => document.querySelector<HTMLElement>('[role="tooltip"]'), { timeout: 1500 })
			.not.toBeNull()
			.then(() => document.querySelector<HTMLElement>('[role="tooltip"]')!);

		await expect.poll(() => getComputedStyle(tooltip).visibility).toBe('visible');
		const rect = tooltip.getBoundingClientRect();
		expect(rect.height).toBeGreaterThan(10);
		expect(rect.top).toBeGreaterThanOrEqual(0);
		expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight);
	});

	test('last-row dependency editor is unclipped, saves numeric lag without throwing, and Backspace does not delete dependency (C2, H4, H5)', async () => {
		await page.viewport(1024, 800);
		let latestDeps: Array<{ id: string; lag?: { value: number; unit: string } }> = [];
		render(GanttChartRegressionsHarness, {
			props: {
				onDependenciesChange: (deps) => {
					latestDeps = deps;
				}
			}
		});

		const depBtn = await expect
			.poll(() =>
				document.querySelector<HTMLButtonElement>(
					'[data-gantt-chart-part="connector-control"][data-dependency-id="d2"]'
				)
			)
			.not.toBeNull()
			.then(() =>
				document.querySelector<HTMLButtonElement>(
					'[data-gantt-chart-part="connector-control"][data-dependency-id="d2"]'
				)!
			);

		depBtn.focus();
		await userEvent.keyboard('{Enter}');

		const editor = await expect
			.poll(() =>
				document.querySelector<HTMLElement>('[data-gantt-chart-part="dependency-editor"]')
			)
			.not.toBeNull()
			.then(() =>
				document.querySelector<HTMLElement>('[data-gantt-chart-part="dependency-editor"]')!
			);

		await expect.poll(() => getComputedStyle(editor).visibility).toBe('visible');
		const editorRect = editor.getBoundingClientRect();
		expect(editorRect.height).toBeGreaterThan(60);
		expect(editorRect.top).toBeGreaterThanOrEqual(0);
		expect(editorRect.bottom).toBeLessThanOrEqual(window.innerHeight);

		// Focus Cancel button and press Backspace: must NOT delete dependency d2 (H5).
		const buttons = [...editor.querySelectorAll<HTMLButtonElement>('button')];
		const cancelBtn = buttons[0]!;
		const applyBtn = buttons[1]!;
		cancelBtn.focus();
		await userEvent.keyboard('{Backspace}');
		expect(
			document.querySelector('[data-gantt-chart-part="connector-control"][data-dependency-id="d2"]')
		).not.toBeNull();
		expect(document.querySelector('[data-gantt-chart-part="dependency-editor"]')).not.toBeNull();

		// Type numeric lag 3 and click Apply (C2).
		const lagInput = editor.querySelector<HTMLInputElement>('input[type="number"]')!;
		expect(lagInput).not.toBeNull();
		lagInput.focus();
		await userEvent.fill(lagInput, '3');
		applyBtn.click();

		await expect
			.poll(() => document.querySelector('[data-gantt-chart-part="dependency-editor"]'))
			.toBeNull();
		const updated = latestDeps.find((d) => d.id === 'd2');
		expect(updated?.lag).toEqual({ value: 3, unit: 'day' });
	});

	test('explicit dir="rtl" renders RTL and splitter ignores right-click (H6)', async () => {
		await page.viewport(1024, 800);
		render(GanttChartRegressionsHarness, { props: { dir: 'rtl' } });

		const root = await expect
			.poll(() => document.querySelector<HTMLElement>('[data-gantt-chart-part="root"]'))
			.not.toBeNull()
			.then(() => document.querySelector<HTMLElement>('[data-gantt-chart-part="root"]')!);

		expect(root.getAttribute('dir')).toBe('rtl');
		expect(getComputedStyle(root).direction).toBe('rtl');

		const splitter = document.querySelector<HTMLElement>('[role="separator"]')!;
		expect(splitter).not.toBeNull();
		const beforeNow = splitter.getAttribute('aria-valuenow');
		splitter.dispatchEvent(
			new PointerEvent('pointerdown', {
				bubbles: true,
				button: 2,
				clientX: 300,
				pointerId: 1
			})
		);
		window.dispatchEvent(
			new PointerEvent('pointermove', {
				bubbles: true,
				button: 2,
				clientX: 420,
				pointerId: 1
			})
		);
		window.dispatchEvent(
			new PointerEvent('pointerup', {
				bubbles: true,
				button: 2,
				clientX: 420,
				pointerId: 1
			})
		);
		expect(splitter.getAttribute('aria-valuenow')).toBe(beforeNow);
	});

	test('dependency editor keeps focus on lag input during task updates and Tab past Apply closes it (MEDIUM 1, LOW 1)', async () => {
		await page.viewport(1024, 800);
		const { component } = await render(GanttChartRegressionsHarness);

		const depBtn = await expect
			.poll(() =>
				document.querySelector<HTMLButtonElement>(
					'[data-gantt-chart-part="connector-control"][data-dependency-id="d2"]'
				)
			)
			.not.toBeNull()
			.then(() =>
				document.querySelector<HTMLButtonElement>(
					'[data-gantt-chart-part="connector-control"][data-dependency-id="d2"]'
				)!
			);

		depBtn.focus();
		await userEvent.keyboard('{Enter}');

		const editor = await expect
			.poll(() =>
				document.querySelector<HTMLElement>('[data-gantt-chart-part="dependency-editor"]')
			)
			.not.toBeNull()
			.then(() =>
				document.querySelector<HTMLElement>('[data-gantt-chart-part="dependency-editor"]')!
			);

		const lagInput = editor.querySelector<HTMLInputElement>('input[type="number"]')!;
		lagInput.focus();
		expect(document.activeElement).toBe(lagInput);

		// Mutate tasks while typing in lag input: focus must stay on lagInput, not jump to Type select.
		await userEvent.type(lagInput, '12');
		component.bumpTasks();
		await new Promise((r) => setTimeout(r, 40));
		expect(document.activeElement).toBe(lagInput);
		await userEvent.type(lagInput, '34');
		expect(lagInput.value).toBe('1234');

		// Tab past Apply button must close the editor and move focus outside.
		const buttons = [...editor.querySelectorAll<HTMLButtonElement>('button')];
		const applyBtn = buttons[buttons.length - 1]!;
		applyBtn.focus();
		await userEvent.keyboard('{Tab}');
		await expect
			.poll(() => document.querySelector('[data-gantt-chart-part="dependency-editor"]'))
			.toBeNull();
	});

	test('continuous horizontal resize avoids clientWidth reads and defers visible-range churn until settled', async () => {
		await page.viewport(1280, 800);
		await render(GanttChartRegressionsHarness, { props: { zoom: 'hour' } });

		const content = await expect
			.poll(() => document.querySelector<HTMLElement>('[data-gantt-chart-part="content"]'))
			.not.toBeNull()
			.then(() => document.querySelector<HTMLElement>('[data-gantt-chart-part="content"]')!);
		const tlVp = document.querySelector<HTMLElement>(
			'[data-gantt-chart-part="timeline-viewport"]'
		)!;
		const wrapper = content.closest<HTMLElement>('[data-gantt-chart-part="root"]')!
			.parentElement as HTMLElement;

		// Let initial ResizeObserver delivery settle before measuring resize-time work.
		await new Promise((r) => setTimeout(r, 150));
		const initialEnd = tlVp.getAttribute('data-visible-end');
		expect(initialEnd).toBeTruthy();

		const cwDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!;
		const chDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight')!;
		let layoutReads = 0;
		const spyLayout = (el: HTMLElement) => {
			Object.defineProperty(el, 'clientWidth', {
				configurable: true,
				get() {
					layoutReads += 1;
					return cwDesc.get!.call(this);
				}
			});
			Object.defineProperty(el, 'clientHeight', {
				configurable: true,
				get() {
					layoutReads += 1;
					return chDesc.get!.call(this);
				}
			});
		};
		spyLayout(content);
		spyLayout(tlVp);

		let visibleAttrMutations = 0;
		const mo = new MutationObserver(() => {
			visibleAttrMutations += 1;
		});
		mo.observe(tlVp, { attributes: true, attributeFilter: ['data-visible-end'] });

		try {
			// Simulate a 60fps sidebar collapse transition (960px -> 1140px in 30px steps).
			for (const w of [990, 1020, 1050, 1080, 1110, 1140]) {
				wrapper.style.width = `${w}px`;
				await new Promise((r) => setTimeout(r, 16));
			}
			expect(layoutReads).toBe(0);
			expect(visibleAttrMutations).toBe(0);

			// Once resize settles, data-visible-end updates once to reflect the wider viewport.
			await expect.poll(() => tlVp.getAttribute('data-visible-end')).not.toBe(initialEnd);
			expect(visibleAttrMutations).toBe(1);
			expect(layoutReads).toBe(0);
		} finally {
			mo.disconnect();
			delete (content as unknown as Record<string, unknown>).clientWidth;
			delete (content as unknown as Record<string, unknown>).clientHeight;
			delete (tlVp as unknown as Record<string, unknown>).clientWidth;
			delete (tlVp as unknown as Record<string, unknown>).clientHeight;
		}
	});
});
