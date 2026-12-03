// A group label can carry a decorative leading icon, in both the collapsible and the plain
// branch: before the text, hidden from assistive technology, the label staying the name.
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/svelte';
import { describe, expect, test } from 'vitest';
import type { SidebarGroup } from './sidebar.props.js';
import SidebarRowsHarness from './SidebarRowsHarness.test.svelte';

const items = (): SidebarGroup[] => [
	{
		label: 'Personal space',
		icon: '🔒',
		collapsible: true,
		items: [{ label: 'Notes', href: '#notes' }]
	},
	{ label: 'Shared', icon: '★', items: [{ label: 'Docs', href: '#docs' }] },
	{ label: 'Plain', items: [{ label: 'Inbox', href: '#inbox' }] }
];

describe('group label icon', () => {
	test('a collapsible group draws the icon before its text, and the label stays the name', () => {
		render(SidebarRowsHarness, { props: { items: items() } });
		const toggle = screen.getByRole('button', { name: 'Personal space' });
		const icon = toggle.querySelector('[data-slot="sidebar-group-icon"]');
		expect(icon).toHaveAttribute('aria-hidden', 'true');
		expect(icon).toHaveTextContent('🔒');
		expect(toggle.firstElementChild).toBe(icon);
	});

	test('a plain group label draws the icon before its text', () => {
		const { container } = render(SidebarRowsHarness, { props: { items: items() } });
		const labels = container.querySelectorAll('[data-sidebar="group-label"]');
		const shared = [...labels].find((label) => label.textContent?.includes('Shared'));
		const icon = shared?.querySelector('[data-slot="sidebar-group-icon"]');
		expect(icon).toHaveAttribute('aria-hidden', 'true');
		expect(shared?.firstElementChild).toBe(icon);
		const plain = [...labels].find((label) => label.textContent?.includes('Plain'));
		expect(plain?.querySelector('[data-slot="sidebar-group-icon"]')).toBeNull();
	});
});
