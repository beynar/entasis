import { expect, test } from 'vitest';
import { renderInThemeServer } from '../../Theme/renderInThemeServer.test-helper.js';
import MultiStepForm from './MultiStepForm.svelte';
import type { MultiStepFormItems } from './multiStepForm.props.js';

const items: MultiStepFormItems = [
	{ title: 'Account', inputs: { name: { type: 'text' as const } } },
	{ inputs: { email: { type: 'email' as const } } }
];
test('the named header has one current step, one tab stop and labelled panels before hydration', async () => {
	const { body } = await renderInThemeServer(MultiStepForm, { items, progress: 'steps' });
	const header = body.match(/data-slot="multi-step-form-steps"[\s\S]*?<\/div>/)?.[0] ?? '';
	expect(header).toContain('aria-label="Step 1 Account"');
	expect(header).toContain('aria-label="Step 2"');
	expect(header.match(/aria-current="step"/g)).toHaveLength(1);
	expect(header.match(/tabindex="0"/g)).toHaveLength(1);
	expect(header.match(/type="button"/g)).toHaveLength(2);
	for (const [, id] of header.matchAll(/aria-controls="([^"]+)"/g))
		expect(body).toContain(`id="${id}"`);
});
