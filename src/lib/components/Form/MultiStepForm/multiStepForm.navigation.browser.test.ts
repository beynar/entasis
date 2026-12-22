import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import Harness from '../../Theme/ThemeProviderHarness.test.svelte';
import MultiStepForm from './MultiStepForm.svelte';
import { tab } from '$lib/testing/browser.test-helper.js';

const steps = [
	{ title: 'Account', inputs: { name: { type: 'text', label: 'Name', required: true } } },
	{ title: 'Contact', inputs: { email: { type: 'email', label: 'Email', required: true } } },
	{ title: 'Review', inputs: { reminder: { type: 'switch', label: 'Reminders' } } }
] as const;
const mount = (props: Record<string, unknown> = {}) =>
	render(Harness, {
		props: {
			component: MultiStepForm as unknown as Component<Record<string, unknown>>,
			items: steps,
			progress: 'steps',
			...props
		}
	});
const group = () => document.querySelector<HTMLElement>('[data-slot="multi-step-form-steps"]')!;
const buttons = () => [...group().querySelectorAll<HTMLButtonElement>('button')];
const current = () =>
	buttons()
		.find((b) => b.getAttribute('aria-current') === 'step')
		?.getAttribute('aria-label');
const oneTabStop = () => buttons().filter((b) => b.tabIndex === 0);
const field = (name: string) => page.getByRole('textbox', { name: new RegExp(name + '$') });

for (const dir of ['ltr', 'rtl'] as const) {
	test(`named steps keep one tab stop in ${dir} and validate the same way as Next`, async () => {
		const onSubmitStep = vi.fn();
		const onSubmitForm = vi.fn();
		await mount({ onSubmitStep, onSubmitForm });
		expect(group()).not.toBeNull();
		group().setAttribute('dir', dir);
		const [account, contact, review] = buttons();
		expect(current()).toBe('Step 1 Account');
		expect(oneTabStop()).toEqual([account]);
		expect(review.disabled).toBe(true);
		expect(
			document
				.getElementById(account.getAttribute('aria-controls')!)
				?.getAttribute('aria-labelledby')
		).toBe(account.id);
		account.focus();
		await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}');
		expect(document.activeElement).toBe(contact);
		expect(current()).toBe('Step 1 Account');
		await userEvent.keyboard('{Home}');
		expect(document.activeElement).toBe(account);
		await userEvent.keyboard('{End}');
		expect(document.activeElement).toBe(contact);
		await userEvent.keyboard('{Enter}');
		await expect.element(field('Name')).toHaveAttribute('aria-invalid', 'true');
		expect(onSubmitStep).not.toHaveBeenCalled();
		expect(current()).toBe('Step 1 Account');
		await userEvent.fill(field('Name'), 'Anna');
		await userEvent.click(contact);
		await expect.poll(current).toBe('Step 2 Contact');
		expect(review.disabled).toBe(false);
		expect(oneTabStop()).toHaveLength(1);
		await userEvent.fill(field('Email'), 'anna@example.com');
		await userEvent.click(review);
		await expect.poll(current).toBe('Step 3 Review');
		expect(onSubmitStep).toHaveBeenCalledTimes(2);
		expect(onSubmitForm).not.toHaveBeenCalled();
		await userEvent.click(account);
		await expect.poll(current).toBe('Step 1 Account');
		await expect.element(field('Name')).toHaveValue('Anna');
		expect(review.disabled).toBe(true);
		account.focus();
		await tab();
		await expect.element(field('Name')).toHaveFocus();
	});
}

test('disabled and cancelled navigation, including pending validation, cannot skip a step', async () => {
	const decision = Promise.withResolvers<boolean>();
	const onSubmitStep = vi.fn(() => decision.promise);
	const onclick = vi.fn((event: MouseEvent) => event.preventDefault());
	const { rerender } = await mount({
		onSubmitStep,
		nextButtonProps: { disabled: true },
		defaultValue: { name: 'Rita' }
	});
	expect(group()).not.toBeNull();
	expect(buttons()[1].disabled).toBe(true);
	await rerender({ nextButtonProps: { onclick } });
	buttons()[1].click();
	expect(onclick).toHaveBeenCalledOnce();
	expect(onSubmitStep).not.toHaveBeenCalled();
	await rerender({ nextButtonProps: {} });
	const contact = buttons()[1];
	contact.focus();
	contact.click();
	await expect.poll(() => onSubmitStep.mock.calls.length).toBe(1);
	contact.click();
	expect(document.activeElement).toBe(contact);
	expect(group().getAttribute('aria-busy')).toBe('true');
	decision.resolve(false);
	await expect.poll(() => group().hasAttribute('aria-busy')).toBe(false);
	expect(current()).toBe('Step 1 Account');
	expect(onSubmitStep).toHaveBeenCalledOnce();
});

test('the default meter and the legacy opt-out still work', async () => {
	const { rerender } = await mount({ progress: undefined });
	await expect.element(page.getByRole('meter')).toBeVisible();
	expect(group()).toBeNull();
	await rerender({ showMeter: false });
	await expect.element(page.getByRole('meter')).not.toBeInTheDocument();
	expect(group()).toBeNull();
	await rerender({ progress: 'steps' });
	expect(group()).not.toBeNull();
	await rerender({ progress: 'none', showMeter: true });
	expect(group()).toBeNull();
	await expect.element(page.getByRole('meter')).not.toBeInTheDocument();
});
