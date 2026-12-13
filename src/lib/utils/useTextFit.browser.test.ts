import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { useTextFit } from './useTextFit.js';
import Stat from '../components/Stat/Stat.svelte';
import Avatar from '../components/Avatar/Avatar.svelte';
import AvatarGroup from '../components/Avatar/AvatarGroup.svelte';
import Timeline from '../components/Timeline/Timeline.svelte';
import Countdown from '../components/Countdown/Countdown.svelte';
import Meter from '../components/Meter/Meter.svelte';
import Progress from '../components/Progress/Progress.svelte';

const width = (node: Element) => node.getBoundingClientRect().width;
async function fits(root: Element) {
	await expect.poll(() => root.querySelector('[data-fitted]')).not.toBeNull();
	const frame = root.querySelector('[data-fitted]')!;
	const line = frame.querySelector<HTMLElement>('[style*="scale"]')!;
	await expect.poll(() => width(line)).toBeCloseTo(width(frame), 0);
	expect(width(frame)).toBeGreaterThan(0);
	expect(width(frame)).toBeLessThanOrEqual(width(root) + 1);
}

test('recalculates after typography changes, restores the natural size and releases both observations', async () => {
	const frame = document.createElement('div');
	const line = document.createElement('span');
	frame.style.cssText = 'display:flex;justify-content:center;width:120px';
	line.style.cssText = 'flex:none;white-space:nowrap;font:12px monospace';
	line.textContent = '12345678';
	frame.append(line);
	document.body.append(frame);
	const dispose = useTextFit(line)!;
	try {
		line.style.fontSize = '36px';
		// Wait for each observer delivery before reading layout. The fitted width is
		// identical in both states, so width alone cannot tell them apart.
		await expect.poll(() => line.style.scale).not.toBe('');
		const initialScale = Number(line.style.scale);
		expect(width(line)).toBeCloseTo(120, 0);
		line.style.letterSpacing = '8px';
		await expect.poll(() => Number(line.style.scale)).toBeLessThan(initialScale);
		expect(width(line)).toBeCloseTo(120, 0);
		line.style.fontSize = '10px';
		line.style.letterSpacing = 'normal';
		await expect.poll(() => line.style.scale).toBe('');
		dispose();
		frame.style.width = '12px';
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(line.style.scale).toBe('');
	} finally {
		dispose();
		frame.remove();
	}
});

test('both static and animated metrics leave room for their unit', async () => {
	for (const animatedNumber of [false, true]) {
		const view = await render(Stat, {
			props: { class: 'w-40', value: 12345678901, unit: 'USD', animatedNumber }
		});
		const value = view.container.querySelector('[data-slot="stat-value"]')!;
		await fits(value);
		expect(
			value.querySelector('[data-slot="stat-unit"]')!.getBoundingClientRect().right
		).toBeLessThanOrEqual(value.getBoundingClientRect().right + 1);
		view.unmount();
	}
});

test('clock digits fit and the spoken duration stays separate', async () => {
	const view = await render(Countdown, {
		props: { until: Date.now() + 12345678900, format: 'clock', locale: 'en' }
	});
	view.container.style.width = '65px';
	await fits(view.container);
	expect(view.container.querySelector('[data-slot="countdown-spoken"]')?.textContent).toContain(
		'days'
	);
});

test('progress fits the localized value and preserves ARIA', async () => {
	const view = await render(Progress, {
		props: {
			value: 123456789,
			max: 999999999,
			showValue: true,
			locale: 'en',
			format: { style: 'currency', currency: 'USD' }
		}
	});
	view.container.style.width = '70px';
	await fits(view.container);
	expect(view.container.querySelector('[role=progressbar]')).toHaveAttribute(
		'aria-valuetext',
		'$123,456,789.00'
	);
});

test('long initials and group counts stay inside their discs', async () => {
	const name = 'William Walter Winchester West';
	const avatar = await render(Avatar, { props: { name, size: 'small' } });
	await fits(avatar.container.querySelector('[data-avatar]')!);
	expect(avatar.container.querySelector('[data-avatar]')).toHaveAttribute('aria-label', name);
	const group = await render(AvatarGroup, {
		props: { items: Array.from({ length: 1234 }, () => ({ name })), max: 0, size: 'small' }
	});
	await fits(group.container.firstElementChild!.lastElementChild!);
});

test('three-digit timeline positions fit the marker', async () => {
	const view = await render(Timeline, {
		props: {
			items: Array.from({ length: 100 }, (_, id) => ({
				id: String(id),
				title: String(id),
				progress: 'upcoming' as const
			}))
		}
	});
	const marker = view.container.querySelectorAll<HTMLElement>('[data-slot="timeline-marker"]')[99];
	expect(marker).toHaveTextContent('100');
	const number = page.getByText('100', { exact: true }).element();
	await expect.poll(() => width(number)).toBeLessThanOrEqual(width(marker) + 0.5);

	// Some system fonts fit three digits naturally. Force overflow before requiring a scale.
	marker.style.letterSpacing = '0.5em';
	await fits(marker);
});

test('the floating reading can use the whole meter even when the fill is short', async () => {
	const view = await render(Meter, {
		props: {
			value: 123456789,
			max: 999999999,
			showIndicatorAs: 'value',
			locale: 'en',
			format: { style: 'currency', currency: 'USD' }
		}
	});
	view.container.style.width = '82px';
	await fits(view.container);
	expect(view.container.querySelector('[role=meter]')).toHaveAttribute(
		'aria-valuetext',
		'$123,456,789.00'
	);
});
