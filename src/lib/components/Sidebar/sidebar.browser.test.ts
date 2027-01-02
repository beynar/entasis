// Sidebar rows in a real browser (Base UI adoption plan, lane R4, SB-1): menus, flyouts and
// tooltips open toward the page from either screen edge and in either reading direction, and a
// collapsed row's flyout of links takes Tab like NavigationMenu's panels: in from the open
// trigger, out past the last link (closing it), back with Shift+Tab.
import { tick } from 'svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { animationsSettled, tab } from '$lib/testing/browser.test-helper.js';
import type { SidebarGroup, SidebarMenuSide } from './sidebar.props.js';
import SidebarRowsHarness from './SidebarRowsHarness.test.svelte';
import SidebarResizeHarness from './SidebarResizeHarness.test.svelte';

const items = (menuSide?: SidebarMenuSide): SidebarGroup[] => [
	{
		label: 'Pages',
		items: [
			{
				label: 'Planning',
				icon: 'P',
				items: [
					{ label: 'Roadmap', href: '#roadmap' },
					{ label: 'Guide', href: '#guide' }
				]
			},
			{ label: 'Docs', icon: 'D', href: '#docs' },
			{
				label: 'Workspace',
				icon: 'W',
				menuSide,
				menu: [{ type: 'option', title: 'Rename' }]
			}
		]
	}
];

const button = (name: RegExp) => page.getByRole('button', { name }).element() as HTMLElement;
const link = (name: RegExp) => page.getByRole('link', { name }).element() as HTMLElement;
const rect = (element: Element) => element.getBoundingClientRect();
/** The placed panel of the popup `trigger` opened. */
const panelOf = (trigger: HTMLElement) => {
	const id = trigger.getAttribute('aria-controls');
	const owner = id ? document.getElementById(id) : null;
	return owner?.closest<HTMLElement>('[data-side]') ?? owner;
};
const openMenu = async (name: RegExp) => {
	const trigger = button(name);
	await userEvent.click(trigger);
	await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
	await expect.poll(() => trigger.getAttribute('data-popup-side')).not.toBeNull();
	await animationsSettled();
	const panel = panelOf(trigger);
	if (!panel) throw new Error('no panel');
	return { trigger, panel };
};

// The pointer stays where the last test left it; park it away from the sidebar.
beforeEach(async () => {
	await userEvent.hover(document.documentElement, {
		position: { x: window.innerWidth - 2, y: window.innerHeight - 2 }
	});
});

describe('row badges', () => {
	test('a badge steps aside while the menu of its own row action is open, and no other does', async () => {
		const action = (label: string) => ({ icon: '+', label });
		render(SidebarRowsHarness, {
			props: {
				items: [
					{
						label: 'Pages',
						items: [
							{
								label: 'Planning',
								badge: 1,
								action: action('Planning actions'),
								collapsible: false,
								items: [
									{ label: 'Roadmap', href: '#a', badge: 2, action: action('Roadmap actions') },
									{ label: 'Guide', href: '#b', badge: 3, action: action('Guide actions') }
								]
							},
							{ label: 'Docs', href: '#c', badge: 4, action: action('Docs actions') }
						]
					}
				]
			}
		});
		const opacities = () =>
			['menu-badge', 'menu-sub-badge']
				.flatMap((name) => [...document.querySelectorAll(`[data-sidebar="${name}"]`)])
				.map((badge) => `${badge.textContent?.trim()}:${getComputedStyle(badge).opacity}`)
				.sort();
		await expect.poll(opacities).toEqual(['1:1', '2:1', '3:1', '4:1']);

		// What the trigger of an open menu carries, without the focus and the pointer that hide the
		// badge too.
		for (const [name, hidden] of [
			[/Planning actions/, '1'],
			[/Roadmap actions/, '2'],
			[/Docs actions/, '4']
		] as const) {
			const trigger = button(name);
			trigger.setAttribute('aria-expanded', 'true');
			await expect
				.poll(opacities)
				.toEqual(['1', '2', '3', '4'].map((n) => `${n}:${n === hidden ? 0 : 1}`));
			trigger.removeAttribute('aria-expanded');
			await expect.poll(opacities).toEqual(['1:1', '2:1', '3:1', '4:1']);
		}
	});
});

describe('positions toward the page', () => {
	test('a row menu of a left sidebar opens at its inline end', async () => {
		render(SidebarRowsHarness, { props: { items: items() } });
		const { trigger, panel } = await openMenu(/Workspace/);
		expect(trigger.getAttribute('data-popup-side')).toBe('inline-end');
		expect(rect(panel).left).toBeGreaterThanOrEqual(rect(trigger).right - 1);
	});

	test('a row menu of a right sidebar opens at its inline start, on its left', async () => {
		render(SidebarRowsHarness, { props: { items: items(), side: 'right' } });
		const { trigger, panel } = await openMenu(/Workspace/);
		expect(trigger.getAttribute('data-popup-side')).toBe('inline-start');
		expect(rect(panel).right).toBeLessThanOrEqual(rect(trigger).left + 1);
	});

	test('in right-to-left a left sidebar sits on the right and its menus open on the left', async () => {
		render(SidebarRowsHarness, { props: { items: items(), dir: 'rtl' } });
		const { trigger, panel } = await openMenu(/Workspace/);
		expect(rect(trigger).left).toBeGreaterThan(500);
		expect(trigger.getAttribute('data-popup-side')).toBe('inline-end');
		expect(rect(panel).right).toBeLessThanOrEqual(rect(trigger).left + 1);
	});

	test('an explicit menuSide wins over the default', async () => {
		render(SidebarRowsHarness, { props: { items: items('bottom') } });
		const { trigger, panel } = await openMenu(/Workspace/);
		expect(trigger.getAttribute('data-popup-side')).toBe('bottom');
		expect(rect(panel).top).toBeGreaterThanOrEqual(rect(trigger).bottom - 1);
	});

	for (const [side, dir] of [
		['right', 'ltr'],
		['left', 'rtl']
	] as const) {
		test(`a collapsed ${side} sidebar in ${dir} opens its flyout and tooltips on its left`, async () => {
			render(SidebarRowsHarness, {
				props: { items: items(), side, dir, displayState: 'collapsed' }
			});
			const row = button(/Planning/);
			await userEvent.hover(row);
			const tooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]');
			await expect.poll(() => tooltip()?.textContent).toBe('Planning');
			await animationsSettled();
			expect(rect(tooltip()!).right).toBeLessThanOrEqual(rect(row).left + 1);

			const { panel } = await openMenu(/Planning/);
			expect(row.getAttribute('data-popup-side')).toBe(
				side === 'right' ? 'inline-start' : 'inline-end'
			);
			expect(rect(panel).right).toBeLessThanOrEqual(rect(row).left + 1);
		});
	}

	test('a tooltip follows a reading direction changed after the rows rendered', async () => {
		render(SidebarRowsHarness, { props: { items: items(), displayState: 'collapsed' } });
		const row = button(/Planning/);
		// Nothing reactive changes: only the computed direction does, as with `document.dir`.
		row.closest('[dir]')!.setAttribute('dir', 'rtl');
		await expect.poll(() => rect(row).left).toBeGreaterThan(500);
		await userEvent.hover(row);
		const tooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]');
		await expect.poll(() => tooltip()?.textContent).toBe('Planning');
		await animationsSettled();
		expect(rect(tooltip()!).right).toBeLessThanOrEqual(rect(row).left + 1);
	});
});

describe('collapsed flyout keyboard', () => {
	const mount = () =>
		render(SidebarRowsHarness, { props: { items: items(), displayState: 'collapsed' } });

	test('a11y:sidebar.flyout-tab opening keeps focus on the row; Tab walks in and out past the last link, closing it', async () => {
		mount();
		const row = button(/Planning/);
		row.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => row.getAttribute('aria-expanded')).toBe('true');
		expect(document.activeElement).toBe(row);
		expect(row).not.toHaveAttribute('aria-haspopup', 'menu');

		await tab();
		await expect.poll(() => document.activeElement).toBe(link(/Roadmap/));
		await tab();
		expect(document.activeElement).toBe(link(/Guide/));
		await tab();
		// Past the last link, focus continues after the row and the flyout closes.
		await expect.poll(() => document.activeElement).toBe(link(/Docs/));
		await expect.poll(() => row.getAttribute('aria-expanded')).toBe('false');
	});

	test('Shift+Tab from the first link returns to the row', async () => {
		mount();
		const row = button(/Planning/);
		row.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => row.getAttribute('aria-expanded')).toBe('true');
		await tab();
		await expect.poll(() => document.activeElement).toBe(link(/Roadmap/));
		await tab({ shift: true });
		expect(document.activeElement).toBe(row);
		expect(row.getAttribute('aria-expanded')).toBe('true');
	});

	test('flyout shows a header with the group label and renders item.action menu above the links', async () => {
		const onRename = vi.fn();
		const groups: SidebarGroup[] = [
			{
				label: 'Workspace',
				items: [
					{
						label: 'Projects',
						icon: 'P',
						action: {
							label: 'Project actions',
							menu: [{ type: 'option', title: 'Rename project', onclick: onRename }]
						},
						items: [
							{ label: 'Alpha', href: '#alpha' },
							{ label: 'Beta', href: '#beta' }
						]
					}
				]
			}
		];
		render(SidebarRowsHarness, { props: { items: groups, displayState: 'collapsed' } });
		await openMenu(/Projects/);

		const header = document.querySelector<HTMLElement>('[data-slot="sidebar-flyout-header"]');
		expect(header).not.toBeNull();
		expect(header!.textContent).toContain('Projects');

		const actionBtn = page
			.getByRole('button', { name: 'Project actions' })
			.element() as HTMLElement;
		expect(header!.contains(actionBtn)).toBe(true);
		// Header sits above the links list.
		const alphaLink = link(/Alpha/);
		expect(rect(header!).bottom).toBeLessThanOrEqual(rect(alphaLink).top + 1);

		await userEvent.click(actionBtn);
		const renameOpt = page.getByRole('menuitem', { name: 'Rename project' });
		await expect.element(renameOpt).toBeVisible();
		await userEvent.click(renameOpt);
		expect(onRename).toHaveBeenCalledTimes(1);
	});
});

describe('icon rail', () => {
	test('a hover peek keeps the active row against the moving panel edge throughout the slide', async () => {
		const items = [
			{ label: 'Files', items: [{ label: 'Documents', icon: 'D', href: '#docs', isActive: true }] }
		];
		await render(SidebarRowsHarness, {
			props: { items, displayState: 'collapsed', expandOnHover: true }
		});
		await animationsSettled();
		const row = link(/Documents/);
		const shell = row.closest<HTMLElement>('[data-slot="sidebar"]')!;
		const panel = row.closest<HTMLElement>('[data-slot="sidebar-container"]')!;
		const inset = () => rect(panel).right - rect(row).right;
		const start = inset();
		panel.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await tick();
		// Stacking must lift on frame 0 so the widening panel is never clipped behind `<main>`
		// (a `step-end` z-index transition on open would keep it at z-0 until the slide ends).
		expect(Number(getComputedStyle(shell).zIndex)).toBeGreaterThanOrEqual(30);
		const animations = panel.getAnimations({ subtree: true });
		const slide = panel
			.getAnimations()
			.find(
				(animation) =>
					animation instanceof CSSTransition && animation.transitionProperty === 'width'
			)!;
		const duration = Number(slide.effect!.getComputedTiming().endTime);
		for (const animation of animations) animation.pause();
		const sample = (progress: number) => {
			for (const animation of animations) animation.currentTime = duration * progress;
			return inset();
		};
		const label = page.getByText('Documents', { exact: true }).element();
		const gaps = [0.25, 0.5, 0.75].map((progress) => {
			const gap = sample(progress);
			const panelRect = rect(panel);
			const rowRect = rect(row);
			// The widening right edge of the panel must sit above `<main>`, never occluded by it.
			const hit = document.elementFromPoint(panelRect.right - 12, rowRect.top + rowRect.height / 2);
			expect(hit && panel.contains(hit)).toBe(true);
			// A short label should never flash an ellipsis as the row grows.
			if (Number(getComputedStyle(label).opacity) > 0) {
				expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
			}
			return gap;
		});
		const end = sample(1);
		for (const gap of gaps) {
			expect(gap).toBeGreaterThanOrEqual(Math.min(start, end) - 1);
			expect(gap).toBeLessThanOrEqual(Math.max(start, end) + 1);
		}
	});

	test('collapsed static group labels have pointer-events: none and do not block clicks on the button above them', async () => {
		const onTopClick = vi.fn();
		const groups: SidebarGroup[] = [
			{
				items: [{ label: 'Back', icon: 'B', onclick: onTopClick }]
			},
			{
				label: 'Section',
				items: [{ label: 'Home', icon: 'H', href: '#home' }]
			}
		];
		render(SidebarRowsHarness, { props: { items: groups, displayState: 'collapsed' } });
		await animationsSettled();

		const groupLabel = document.querySelector<HTMLElement>('[data-sidebar="group-label"]')!;
		expect(groupLabel).not.toBeNull();
		expect(getComputedStyle(groupLabel).pointerEvents).toBe('none');

		const topBtn = button(/Back/);
		const box = rect(topBtn);
		const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
		expect(hit && topBtn.contains(hit)).toBe(true);

		await userEvent.click(topBtn);
		expect(onTopClick).toHaveBeenCalledTimes(1);
	});
});

describe('drag-to-collapse elastic content settle', () => {
	test('crossing the collapse threshold mid-drag runs a real CSS transition on panel content translate', async () => {
		render(SidebarResizeHarness, {
			props: { collapsible: 'icon', rail: true, resizable: { minWidth: 200, maxWidth: 400 } }
		});
		const grip = document.querySelector<HTMLElement>('[data-slot="sidebar-resize-handle"]')!;
		const panel = document.querySelector<HTMLElement>('[data-slot="sidebar-panel"]')!;
		const nav = panel.querySelector<HTMLElement>('[data-slot="sidebar-nav"]')!;
		const startRect = document
			.querySelector<HTMLElement>('[data-slot="sidebar-container"]')!
			.getBoundingClientRect();

		const dispatch = (type: string, clientX: number) =>
			grip.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					button: 0,
					clientX,
					clientY: startRect.top + 40
				})
			);

		dispatch('pointerdown', startRect.right);
		// Drag into negative overdrag below minWidth (200px) without collapsing.
		dispatch('pointermove', startRect.left + 120);
		await tick();
		// Let the browser commit the pre-collapse translated frame.
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		expect(Number.parseFloat(nav.style.translate)).toBeLessThan(0);

		// Cross collapse threshold (50px) while pointer is still down.
		dispatch('pointermove', startRect.left + 20);
		await tick();
		expect(
			document.querySelector<HTMLElement>('[data-slot="sidebar-wrapper"]')?.dataset.displayState
		).toBe('collapsed');
		expect(nav.style.transition).toContain('translate');
		const translateAnim = nav
			.getAnimations()
			.find((a) => 'transitionProperty' in a && a.transitionProperty === 'translate');
		expect(translateAnim).toBeDefined();

		dispatch('pointerup', startRect.left + 20);
	});

	test('resize handle line runs full height and stays above a sticky z-20 header in main', async () => {
		render(SidebarResizeHarness, {
			props: { collapsible: 'icon', rail: true, resizable: { minWidth: 200, maxWidth: 400 } }
		});
		const grip = document.querySelector<HTMLElement>('[data-slot="sidebar-resize-handle"]')!;
		const main = document.querySelector<HTMLElement>('[data-slot="sidebar-main"]')!;

		// Inject a sticky z-20 header matching PageShell's header inside `<main>`.
		const stickyHeader = document.createElement('header');
		stickyHeader.style.cssText =
			'position: sticky; top: 0; z-index: 20; height: 56px; width: 100%; background: rgb(20, 20, 20);';
		main.prepend(stickyHeader);

		const afterStyle = getComputedStyle(grip, '::after');
		expect(afterStyle.top).toBe('0px');
		expect(afterStyle.bottom).toBe('0px');

		// The right half of the grip overlapping the sticky z-20 header must still hit the grip,
		// not be clipped behind the header.
		const gripRect = grip.getBoundingClientRect();
		const headerRect = stickyHeader.getBoundingClientRect();
		const hitTop = document.elementFromPoint(gripRect.right - 1, headerRect.top + 8);
		const hitMid = document.elementFromPoint(gripRect.right - 1, headerRect.top + 28);
		expect(hitTop).toBe(grip);
		expect(hitMid).toBe(grip);
	});

	test('a resize lays out the rows on screen only, and the list stays where it was', async () => {
		const rows = (group: number) =>
			Array.from({ length: 12 }, (_, i) => ({
				label: `Page ${group}-${i}`,
				href: `#${group}-${i}`
			}));
		render(SidebarResizeHarness, {
			props: {
				resizable: { minWidth: 200, maxWidth: 400 },
				items: [
					{
						label: 'Groups',
						items: Array.from({ length: 10 }, (_, group) => ({
							label: `Group ${group}`,
							collapsible: false,
							items: rows(group)
						}))
					},
					{
						label: 'Pages',
						items: rows(10).map((row, i) => ({
							...row,
							isActive: i === 11,
							// Taller than the height a row never drawn is given.
							description: i % 2 ? 'Two lines' : undefined
						}))
					}
				]
			}
		});
		document.querySelector<HTMLElement>('[data-slot="sidebar-wrapper"]')!.style.height = '600px';
		const grip = document.querySelector<HTMLElement>('[data-slot="sidebar-resize-handle"]')!;
		const nav = document.querySelector<HTMLElement>('[data-slot="sidebar-nav"]')!;
		const scroller = [nav, ...nav.querySelectorAll<HTMLElement>('*')].find(
			(node) => node.scrollHeight > node.clientHeight + 200
		)!;
		const row = (label: string) => link(new RegExp(`^${label}( |$)`));
		const isDrawn = (node: Element) => node.checkVisibility({ contentVisibilityAuto: true });
		const drawn = (label: string) => isDrawn(row(label));
		const onScreen = () =>
			[...nav.querySelectorAll('a')].filter(
				(node) => rect(node).bottom > rect(scroller).top && rect(node).top < rect(scroller).bottom
			);
		const frames = () =>
			new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
		const dispatch = (type: string, clientX: number) =>
			grip.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					button: 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX,
					clientY: 40
				})
			);
		const place = () => [
			scroller.scrollHeight,
			scroller.scrollTop,
			rect(row('Page 5-0')).top,
			rect(row('Page 10-11')).bottom
		];

		scroller.scrollTop = scroller.scrollHeight / 2;
		await frames();
		const before = place();
		const start = rect(grip).left;
		expect(drawn('Page 0-0')).toBe(true);

		dispatch('pointerdown', start);
		dispatch('pointermove', start + 30);
		await frames();
		expect(onScreen().length).toBeGreaterThan(5);
		expect(onScreen().every(isDrawn)).toBe(true);
		expect(drawn('Page 0-0')).toBe(false);
		expect(drawn('Page 10-0')).toBe(false);
		// The active row may carry a shadow, which a contained row would clip.
		expect(drawn('Page 10-11')).toBe(true);
		expect(place()).toEqual(before);

		dispatch('pointerup', start + 30);
		await frames();
		expect(drawn('Page 0-0')).toBe(true);
		expect(place()).toEqual(before);
	});

	test('overdragging past maxWidth stretches elastically without clipping panel children on the far edge', async () => {
		render(SidebarResizeHarness, {
			props: { collapsible: 'icon', rail: true, resizable: { minWidth: 200, maxWidth: 320 } }
		});
		const grip = document.querySelector<HTMLElement>('[data-slot="sidebar-resize-handle"]')!;
		const panel = document.querySelector<HTMLElement>('[data-slot="sidebar-panel"]')!;
		const nav = panel.querySelector<HTMLElement>('[data-slot="sidebar-nav"]')!;
		const startRect = document
			.querySelector<HTMLElement>('[data-slot="sidebar-container"]')!
			.getBoundingClientRect();

		const dispatch = (type: string, clientX: number) =>
			grip.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					button: 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX,
					clientY: startRect.top + 40
				})
			);

		dispatch('pointerdown', startRect.right);
		dispatch('pointermove', startRect.right + 240);
		await tick();
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

		const panelRect = panel.getBoundingClientRect();
		const navRect = nav.getBoundingClientRect();
		expect(panelRect.width).toBeGreaterThan(320);
		expect(Number.parseFloat(panel.style.paddingLeft)).toBeGreaterThan(0);
		expect(nav.style.translate).toBe('');
		// No right-edge clipping: the stretched child stays flush inside the panel's bounds.
		expect(navRect.right).toBeLessThanOrEqual(panelRect.right + 1);
		expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth + 1);

		dispatch('pointerup', startRect.right + 240);
		await tick();
		expect(panel.style.paddingLeft).toBe('');
		expect(panel.style.transition).toContain('padding-left');
	});

	test('single-clicking the combined rail handle leaves state alone while double-clicking collapses and reopens', async () => {
		render(SidebarResizeHarness, {
			props: { collapsible: 'icon', rail: true, resizable: { minWidth: 200, maxWidth: 360 } }
		});
		const wrapper = document.querySelector<HTMLElement>('[data-slot="sidebar-wrapper"]')!;
		const grip = document.querySelector<HTMLElement>('[data-slot="sidebar-resize-handle"]')!;

		await userEvent.click(grip);
		await tick();
		expect(wrapper.dataset.displayState).toBe('expanded');

		await userEvent.dblClick(grip);
		await expect.poll(() => wrapper.dataset.displayState).toBe('collapsed');
		await animationsSettled();

		await userEvent.click(grip);
		await tick();
		expect(wrapper.dataset.displayState).toBe('collapsed');

		await userEvent.dblClick(grip);
		await expect.poll(() => wrapper.dataset.displayState).toBe('expanded');
	});

	test('dragging out of icon mode stretches elastically until the threshold, springs back on early release, and opens smoothly past it', async () => {
		render(SidebarResizeHarness, {
			props: { collapsible: 'icon', rail: true, resizable: { minWidth: 200, maxWidth: 360 } }
		});
		const wrapper = document.querySelector<HTMLElement>('[data-slot="sidebar-wrapper"]')!;
		const container = document.querySelector<HTMLElement>('[data-slot="sidebar-container"]')!;
		const panel = document.querySelector<HTMLElement>('[data-slot="sidebar-panel"]')!;
		const grip = document.querySelector<HTMLElement>('[data-slot="sidebar-resize-handle"]')!;

		// Collapse to icons first via double-click.
		await userEvent.dblClick(grip);
		await expect.poll(() => wrapper.dataset.displayState).toBe('collapsed');
		await animationsSettled();

		const collapsedRect = container.getBoundingClientRect();
		const collapsedWidth = collapsedRect.width;
		const dispatch = (type: string, clientX: number) =>
			grip.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					cancelable: true,
					pointerId: 1,
					button: 0,
					buttons: type === 'pointerup' ? 0 : 1,
					clientX,
					clientY: collapsedRect.top + 40
				})
			);

		// Pull outward by +40px (below default expand threshold ~124px): stays collapsed with elastic stretch.
		dispatch('pointerdown', collapsedRect.right);
		dispatch('pointermove', collapsedRect.right + 40);
		await tick();
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		expect(wrapper.dataset.displayState).toBe('collapsed');
		const stretchedWidth = container.getBoundingClientRect().width;
		expect(stretchedWidth).toBeGreaterThan(collapsedWidth);
		expect(stretchedWidth).toBeLessThan(collapsedWidth + 40);
		expect(Number.parseFloat(panel.style.paddingLeft)).toBeGreaterThan(0);

		// Releasing before the threshold springs back to icon width cleanly.
		dispatch('pointerup', collapsedRect.right + 40);
		await tick();
		expect(wrapper.dataset.displayState).toBe('collapsed');
		expect(panel.style.paddingLeft).toBe('');
		expect(panel.style.transition).toContain('padding-left');
		await animationsSettled();
		expect(container.getBoundingClientRect().width).toBeCloseTo(collapsedWidth, 0);

		// Pull again past the expand threshold (+100px -> ~148px >= 124px): pops open smoothly!
		dispatch('pointerdown', collapsedRect.right);
		dispatch('pointermove', collapsedRect.right + 40);
		await tick();
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		expect(wrapper.dataset.displayState).toBe('collapsed');

		dispatch('pointermove', collapsedRect.right + 100);
		await tick();
		expect(wrapper.dataset.displayState).toBe('expanded');
		expect(panel.style.paddingLeft).toBe('');
		expect(panel.style.transition).toContain('padding-left');
		const padAnim = panel
			.getAnimations()
			.find((a) => 'transitionProperty' in a && a.transitionProperty === 'padding-left');
		expect(padAnim).toBeDefined();

		dispatch('pointerup', collapsedRect.right + 100);
		await animationsSettled();
		expect(wrapper.dataset.displayState).toBe('expanded');
		expect(container.getBoundingClientRect().width).toBeGreaterThanOrEqual(200);
	});
});
