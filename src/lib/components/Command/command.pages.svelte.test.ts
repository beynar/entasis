import '@testing-library/jest-dom/vitest';
import { fireEvent, screen, waitFor } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import { renderInTheme } from '../Theme/renderInTheme.test-helper.js';
import Command from './Command.svelte';

const items = [
	{
		items: [
			{ label: 'Move later', value: 'later' },
			{
				label: 'Move to',
				value: 'move',
				children: [
					{
						items: [
							{ label: 'Blocked', value: 'blocked', disabled: true },
							{
								label: 'Projects',
								value: 'projects',
								children: [{ items: [{ label: 'Atlas', value: 'atlas' }] }]
							}
						]
					}
				]
			}
		]
	}
];
const input = () => screen.getByRole('combobox');
const key = (key: string) => fireEvent.keyDown(input(), { key });
const active = () =>
	document
		.getElementById(input().getAttribute('aria-activedescendant')!)
		?.getAttribute('data-value');

test('branches restore the search and cursor, only leaves select', async () => {
	const onSelect = vi.fn(),
		onValueChange = vi.fn();
	renderInTheme(Command, { items, onSelect, onValueChange });
	await fireEvent.input(input(), { target: { value: 'move' } });
	await key('ArrowDown');
	await key('Enter');
	expect(input()).toHaveValue('');
	expect(active()).toBe('projects');
	await key('ArrowRight');
	expect(active()).toBe('atlas');
	expect(onSelect).not.toHaveBeenCalled();
	await key('Enter');
	expect(onSelect).toHaveBeenCalledExactlyOnceWith('atlas');
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith('atlas');
	await key('Backspace');
	await key('Escape');
	expect(input()).toHaveValue('move');
	expect(active()).toBe('move');
});
test('Escape pops a page before the dialog handles it, even with text', async () => {
	const onOpenChange = vi.fn();
	renderInTheme(Command, { items, dialog: true, defaultOpen: true, onOpenChange });
	await fireEvent.click(await screen.findByRole('option', { name: 'Move to' }));
	await fireEvent.input(input(), { target: { value: 'wrong' } });
	await key('Escape');
	expect(onOpenChange).not.toHaveBeenCalled();
	expect(screen.getByRole('option', { name: 'Move to' })).toBeVisible();
	await key('Escape');
	await waitFor(() => expect(onOpenChange).toHaveBeenCalledTimes(1));
});
test('replacing a parent withdraws its children', async () => {
	const { rerender } = renderInTheme(Command, { items });
	await fireEvent.click(screen.getByRole('option', { name: 'Move to' }));
	await rerender({ items: [{ items: [{ label: 'New', value: 'new' }] }] });
	expect(screen.queryByRole('option', { name: 'Projects' })).toBeNull();
	expect(active()).toBe('new');
});
test('lazy pages load on entry, abort on back, reject stale results and retry failures', async () => {
	let signal!: AbortSignal;
	let resolve!: (items: typeof result) => void;
	const result = [{ items: [{ value: 'remote', label: 'Remote project' }] }];
	const children = vi.fn(({ signal: current }: { signal: AbortSignal }) => {
		signal = current;
		return new Promise<typeof result>((finish) => {
			resolve = finish;
		});
	});
	renderInTheme(Command, { items: [{ items: [{ value: 'browse', label: 'Browse', children }] }] });
	expect(children).not.toHaveBeenCalled();
	await key('Enter');
	await waitFor(() => expect(children).toHaveBeenCalledOnce());
	expect(screen.getAllByText('Loading...').length).toBeGreaterThan(0);
	expect(input()).toHaveAttribute('aria-busy', 'true');
	await key('Escape');
	expect(signal.aborted).toBe(true);
	resolve(result);
	await waitFor(() => expect(active()).toBe('browse'));
	expect(screen.queryByRole('option', { name: 'Remote project' })).not.toBeInTheDocument();
	children.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(result);
	await key('Enter');
	await fireEvent.click(await screen.findByRole('button', { name: 'Retry Browse' }));
	await waitFor(() => expect(active()).toBe('remote'));
	expect(children).toHaveBeenCalledTimes(3);
	expect(input()).not.toHaveAttribute('aria-busy');
	await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('1 result'), {
		timeout: 2000
	});
});

test('filtering preserves a surviving option when earlier groups and siblings vanish', async () => {
	renderInTheme(Command, {
		items: [
			{ items: [{ value: 'first', label: 'First' }] },
			{
				items: [
					{ value: 'apple', label: 'Apple' },
					{ value: 'banana', label: 'Banana' }
				]
			}
		]
	});
	const apple = screen.getByRole('option', { name: 'Apple' });
	for (const search of ['ap', 'app', '']) {
		await fireEvent.input(input(), { target: { value: search } });
		expect(screen.getByRole('option', { name: 'Apple' })).toBe(apple);
	}
});
