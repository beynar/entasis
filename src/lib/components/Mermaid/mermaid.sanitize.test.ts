import { expect, test } from 'vitest';
import { sanitizeMermaidCode } from './mermaid.state.svelte.js';

test('the indentation a mindmap is made of stays, without the one all lines share', () => {
	expect(sanitizeMermaidCode('\t\tmindmap\n\t\t  root\n\n\t\t    A  B  \n\t\t      C\n\t\t')).toBe(
		'mindmap\n  root\n    A B\n      C\n'
	);
});

test('labels and arrows are left as written', () => {
	const chart = 'flowchart LR\n  A["1,000 items"]-->B["my--label"]\n  B-- yes -->C\n';
	expect(sanitizeMermaidCode(chart)).toBe(chart);
	expect(sanitizeMermaidCode('graph TD;\r\nA-->B;')).toBe('graph TD\nA-->B\n');
});
