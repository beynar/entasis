import type { AIToolApprovalResponse } from './aiTool.props.js';

/**
 * The answers on their way, by call. They live in the AITool because a closed call takes its
 * buttons away.
 */
export function createAIToolApprovals(
	handler: () => ((response: AIToolApprovalResponse) => void | Promise<void>) | undefined
) {
	const sending = $state<Record<string, boolean>>({});

	return {
		/** Whether the app takes the answers: without it, a waiting call only shows its status. */
		get answerable() {
			return handler() !== undefined;
		},
		/** The answer being sent for a call, `undefined` when none is. */
		sending: (key: string): boolean | undefined => sending[key],
		async respond(key: string, response: AIToolApprovalResponse) {
			if (key in sending) return;
			sending[key] = response.approved;
			try {
				await handler()?.(response);
			} finally {
				delete sending[key];
			}
		}
	};
}

export type AIToolApprovals = ReturnType<typeof createAIToolApprovals>;
