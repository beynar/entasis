import '../../../app.css';
import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import AIFilePreview from './AIFilePreview.svelte';

test('only a clipped file name needs a title, measured when hovered', async () => {
	const file = { name: 'plan.pdf' };
	const { container, rerender } = await render(AIFilePreview, { props: { file } });
	const label = container.querySelector<HTMLElement>('.truncate')!;
	await userEvent.hover(label);
	expect(label).not.toHaveAttribute('title');
	await userEvent.unhover(label);
	const name = 'Annual report for the entire international sales team.pdf';
	await rerender({ file, name });
	await userEvent.hover(label);
	expect(label).toHaveAttribute('title', name);
	await rerender({ file, name: 'budget.pdf' });
	await expect.poll(() => label.hasAttribute('title')).toBe(false);
	await rerender({ file, name });
	await expect.poll(() => label.title).toBe(name);
	await userEvent.unhover(label);
	expect(label).not.toHaveAttribute('title');
});
