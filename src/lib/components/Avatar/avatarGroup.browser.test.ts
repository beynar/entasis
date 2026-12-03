// AvatarGroup in real engines: each disc overlaps the previous one, so stacked initials step down
// one type size to keep their last letter clear of the next disc. A lone Avatar keeps its size.
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Avatar from './Avatar.svelte';
import AvatarGroup from './AvatarGroup.svelte';

const box = (node: Element) => node.getBoundingClientRect();
const fontSize = (node: Element) => parseFloat(getComputedStyle(node).fontSize);
const initials = (root: ParentNode = document) => [
	...root.querySelectorAll<HTMLElement>('[data-avatar-initials]')
];
/** The inked width of the initials text, not the full-size cover it sits in. */
const textRight = (node: HTMLElement) => {
	const range = document.createRange();
	range.selectNodeContents(node);
	return range.getBoundingClientRect().right;
};
const items = [{ name: 'Mia Chen' }, { name: 'Tom Park' }, { name: 'Ada Lin' }];
const sizes = ['small', 'normal', 'large'] as const;
const rootFontSize = () => fontSize(document.documentElement);

/** The initials font size of a lone Avatar and of every avatar in a group, per size. */
const measure = async () => {
	const lone: Record<string, number> = {};
	const stacked: Record<string, number[]> = {};
	for (const size of sizes) {
		const group = await render(AvatarGroup, { props: { size, items } });
		const avatar = await render(Avatar, { props: { size, name: 'Mia Chen' } });
		stacked[size] = initials(group.container).map(fontSize);
		lone[size] = fontSize(initials(avatar.container)[0]);
		group.unmount();
		avatar.unmount();
	}
	return { lone, stacked };
};

describe('AvatarGroup initials', () => {
	test('stacked initials step down one size, lone avatars keep theirs', async () => {
		const { lone, stacked } = await measure();
		for (const size of sizes) {
			expect(stacked[size], size).toHaveLength(items.length);
			for (const value of stacked[size]) expect(value, size).toBeLessThan(lone[size]);
		}
		// One step down the scale: a stacked normal avatar reads like a lone small one, a stacked
		// large one like a lone normal one, and small drops below the scale's smallest step.
		for (const value of stacked.normal) expect(value).toBe(lone.small);
		for (const value of stacked.large) expect(value).toBe(lone.normal);
		for (const value of stacked.small) expect(value).toBeCloseTo(rootFontSize() * 0.625, 2);
	});

	test('the next disc leaves the second letter of the initials clear', async () => {
		for (const size of sizes) {
			const group = await render(AvatarGroup, { props: { size, items } });
			const discs = [...group.container.querySelectorAll('[data-avatar]')];
			const covers = initials(group.container);
			for (let index = 0; index < discs.length - 1; index += 1) {
				const next = box(discs[index + 1]);
				expect(next.left, `${size} ${index}`).toBeLessThan(box(discs[index]).right);
				// The text box includes the glyphs' side bearing, so a pixel past the next disc's edge
				// is still clear ink. At the single-avatar size 'MC' ran 2.1–2.8px under it.
				expect(textRight(covers[index]) - next.left, `${size} ${index}`).toBeLessThan(1.5);
			}
			group.unmount();
		}
	});
});
