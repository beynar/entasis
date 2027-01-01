import { describe, expect, test } from 'vitest';
import type { AIThreadItem } from '../AIThread/aiThread.props.js';
import { findActiveAskUserQuestion } from '../AIThread/threadAskUserQuestion.js';
import {
	createAskUserQuestionToolMutation,
	updateAIConversationMessageTool
} from './AIConversationToolLifecycle.js';

const input = { questions: [{ id: 'size', title: 'Which size?' }] };
const sdkMessage: AIThreadItem = {
	id: 'a',
	role: 'assistant',
	parts: [
		{ type: 'text', text: 'One thing first.' },
		{ type: 'tool-search', toolCallId: 's', state: 'output-available', output: 'Found' },
		{ type: 'tool-askUserQuestion', toolCallId: 'q', state: 'input-available', input }
	]
};
const find = (message: AIThreadItem) =>
	findActiveAskUserQuestion([message], (item) => String(item.id), {});

describe('a question asked by an AI SDK tool part', () => {
	const settle = (state: 'completed' | 'discarded') => {
		const mutation = createAskUserQuestionToolMutation([sdkMessage], find(sdkMessage)!, state);
		return updateAIConversationMessageTool(sdkMessage, mutation.toolTarget, mutation.update);
	};

	test('is answered in the part that asked it', () => {
		const { message, toolIndex } = settle('completed');
		expect(toolIndex).toBe(1);
		expect(message.parts?.slice(0, 2)).toEqual(sdkMessage.parts?.slice(0, 2));
		expect(message.parts?.[2]).toMatchObject({
			type: 'tool-askUserQuestion',
			toolCallId: 'q',
			state: 'output-available',
			input,
			output: { state: 'completed' }
		});
		expect(find(message)).toBeNull();
	});

	test('is put aside with a call that is over', () => {
		const { message } = settle('discarded');
		expect(message.parts?.[2]).toMatchObject({
			state: 'output-available',
			output: { state: 'discarded' }
		});
		expect(find(message)).toBeNull();
	});
});

test('a call that failed says so the way the SDK does', () => {
	const { message } = updateAIConversationMessageTool(sdkMessage, { id: 'q' }, (tool) => ({
		...tool,
		status: 'error',
		error: 'Timed out'
	}));
	expect(message.parts?.[2]).toMatchObject({ state: 'output-error', errorText: 'Timed out' });
});

test('a tool part keeps its call beside it', () => {
	const message: AIThreadItem = { id: 'a', parts: [{ type: 'tool', tool: { id: 't' } }] };
	const next = updateAIConversationMessageTool(
		message,
		{ id: 't' },
		{ id: 't', status: 'success' }
	);
	expect(next.message.parts).toEqual([{ type: 'tool', tool: { id: 't', status: 'success' } }]);
});
