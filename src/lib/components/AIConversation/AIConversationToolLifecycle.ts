import type {
	AIThreadAskUserQuestion,
	AIThreadAskUserQuestionState,
	AIThreadAskUserQuestionStateChange,
	AIThreadItem,
	AIThreadMessageKey,
	AIThreadPart
} from '../AIThread/aiThread.props.js';
import { toolFromPart } from '../AIThread/threadTools.js';
import type { AIToolCall } from '../AITool/aiTool.props.js';
import { getAIToolStatusFromState } from '../AITool/toolRendering.js';
import { isRecord } from '$lib/utils/values.js';

export type AIConversationToolTarget =
	| { id: AIThreadMessageKey }
	| { index: number }
	| { where: (tool: AIToolCall, index: number) => boolean };
export type AIConversationToolUpdate =
	AIToolCall | ((tool: AIToolCall, index: number) => AIToolCall);
export type AIConversationToolUpdateResult<TMessage extends AIThreadItem = AIThreadItem> = {
	message: TMessage;
	tool: AIToolCall;
	previousTool: AIToolCall;
	toolIndex: number;
};
export type AIConversationToolUpdateChange<TMessage extends AIThreadItem = AIThreadItem> =
	AIConversationToolUpdateResult<TMessage> & { previousMessage: TMessage; messageIndex: number };

export function updateAIConversationMessageTool<TMessage extends AIThreadItem>(
	message: TMessage,
	target: AIConversationToolTarget,
	update: AIConversationToolUpdate
): AIConversationToolUpdateResult<TMessage> {
	const slots = messageToolSlots(message);
	if (!slots.length)
		throw new Error('Cannot update an AI conversation tool because the message has no tools.');
	const toolIndex = findToolIndex(
		slots.map((slot) => slot.tool),
		target
	);
	const { tool: previousTool, replace } = slots[toolIndex];
	const tool = typeof update === 'function' ? update(previousTool, toolIndex) : update;
	return { message: replace(tool) as TMessage, tool, previousTool, toolIndex };
}

export function createAskUserQuestionToolMutation<TMessage extends AIThreadItem>(
	messages: TMessage[],
	request: AIThreadAskUserQuestion<TMessage>,
	state: Exclude<AIThreadAskUserQuestionState, 'pending'>,
	detail?: AIThreadAskUserQuestionStateChange<TMessage>['detail']
) {
	const messageIndex =
		request.message.id === undefined
			? request.messageIndex
			: messages.findIndex((message) => message.id === request.message.id);
	if (messageIndex < 0 || messageIndex >= messages.length) {
		throw new Error(
			`Cannot resolve ask-user-question request "${request.key}" because its transcript message is missing.`
		);
	}
	const toolTarget = getQuestionToolTarget(request);
	return {
		messageTarget: { index: messageIndex },
		toolTarget,
		update: (tool: AIToolCall): AIToolCall => ({
			...tool,
			status: state === 'completed' ? 'success' : 'cancelled',
			output: {
				...recordOutput(tool.output),
				state,
				...(detail ? { answers: detail.answers, values: detail.values } : {})
			}
		})
	};
}

type ToolSlot = { tool: AIToolCall; replace: (tool: AIToolCall) => AIThreadItem };

/** The tool calls of a message with how to write each back, in the order the thread reads them. */
function messageToolSlots(message: AIThreadItem): ToolSlot[] {
	const parts = message.parts ?? [];
	const partSlots = parts.flatMap((part, index): ToolSlot[] => {
		const tool = part.type === 'tool' ? part.tool : toolFromPart(part, '');
		if (!tool) return [];
		return [
			{
				tool,
				replace: (next) => ({ ...message, parts: parts.with(index, partWithTool(part, next)) })
			}
		];
	});
	if (partSlots.length) return partSlots;
	const { tools, tool } = message;
	if (tools?.length)
		return tools.map((current, index) => ({
			tool: current,
			replace: (next) => ({ ...message, tools: tools.with(index, next) })
		}));
	if (tool) return [{ tool, replace: (next) => ({ ...message, tool: next }) }];
	return messageAsTool(message).map((current) => ({
		tool: current,
		replace: (next) => ({
			...message,
			name: next.name ?? message.name,
			toolName: next.name ?? message.toolName,
			status: next.status,
			input: next.input,
			output: next.output,
			error: next.error
		})
	}));
}

/** An AI SDK part carries its call itself, and its progress in `state`. */
function partWithTool(part: AIThreadPart, tool: AIToolCall): AIThreadPart {
	if (part.type === 'tool') return { ...part, tool };
	return {
		...part,
		state: partState(part.state, tool),
		input: tool.input,
		output: tool.output,
		structuredContent: tool.structuredContent,
		result: tool.result,
		error: tool.error,
		errorText: typeof tool.error === 'string' ? tool.error : undefined
	};
}

function partState(state: string | undefined, { status, output }: AIToolCall): string | undefined {
	switch (status) {
		case getAIToolStatusFromState(state):
			return state;
		case 'streaming':
			return 'input-streaming';
		case 'pending':
		case 'running':
			return 'input-available';
		case 'success':
			return 'output-available';
		case 'error':
			return 'output-error';
		case 'cancelled':
			// The SDK has no such state: the call is over, with what it gave.
			return output === undefined ? 'output-error' : 'output-available';
		default:
			return status;
	}
}

function getQuestionToolTarget<TMessage extends AIThreadItem>(
	request: AIThreadAskUserQuestion<TMessage>
): AIConversationToolTarget {
	if (request.toolIndex !== undefined) return { index: request.toolIndex };
	if (request.tool.id !== undefined) return { id: request.tool.id };
	throw new Error(
		`Cannot resolve ask-user-question request "${request.key}" because its tool target is missing.`
	);
}

function findToolIndex(tools: AIToolCall[], target: AIConversationToolTarget): number {
	if ('index' in target) {
		if (!Number.isInteger(target.index) || target.index < 0 || target.index >= tools.length)
			throw new Error(`AI conversation tool index ${target.index} is out of range.`);
		return target.index;
	}
	const matches = tools
		.map((tool, index) => ({ tool, index }))
		.filter(({ tool, index }) =>
			'id' in target ? tool.id === target.id : target.where(tool, index)
		);
	if (matches.length > 1) throw new Error('AI conversation tool target matched multiple tools.');
	const [match] = matches;
	if (!match) throw new Error('Cannot find AI conversation tool for the provided target.');
	return match.index;
}

function messageAsTool(message: AIThreadItem): AIToolCall[] {
	if (
		message.role !== 'tool' &&
		message.type !== 'tool' &&
		!message.toolName &&
		!message.name &&
		message.status === undefined &&
		message.input === undefined &&
		message.output === undefined &&
		message.error === undefined
	)
		return [];
	return [
		{
			id: message.id,
			name: message.toolName ?? message.name,
			status: message.status,
			input: message.input,
			output: message.output,
			error: message.error
		}
	];
}

function recordOutput(value: unknown): Record<string, unknown> {
	if (isRecord(value)) return value;
	return value === undefined ? {} : { value };
}
