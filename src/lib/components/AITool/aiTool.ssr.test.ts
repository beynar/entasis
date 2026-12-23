import { describe, expect, test } from 'vitest';
import { renderInThemeServer } from '../Theme/renderInThemeServer.test-helper.js';
import AITool from './AITool.svelte';

const tool = {
	id: 'deploy',
	name: 'deploy_preview',
	status: 'approval-requested',
	input: { branch: 'main' }
};

describe('AITool server rendering', () => {
	test('draws a call with its title and status, closed', () => {
		const { body } = renderInThemeServer(AITool, { tool });
		expect(body).toContain('data-slot="ai-tool"');
		expect(body).toContain('Deploy preview');
		expect(body).toContain('Awaiting approval');
		expect(body).toContain('aria-expanded="false"');
		expect(body).not.toContain('data-slot="ai-tool-approval"');
	});

	test('a call that waits for an answer is open, with its buttons', () => {
		const { body } = renderInThemeServer(AITool, { tool, onApprovalResponse: () => {} });
		expect(body).toContain('aria-expanded="true"');
		expect(body).toContain('data-slot="ai-tool-approval"');
		expect(body).toContain('Approve');
		expect(body).toContain('Deny');
	});
});
