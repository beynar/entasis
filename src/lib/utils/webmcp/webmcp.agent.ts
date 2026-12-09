let depth = 0;

export function actAsAgent<T>(run: () => T): T {
	depth++;
	try {
		return run();
	} finally {
		depth--;
	}
}

export const isAgentAction = (): boolean => depth > 0;
