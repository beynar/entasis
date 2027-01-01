/** What an error says, or `fallback` when it says nothing. */
export const getErrorMessage = (error: unknown, fallback: string): string =>
	(error instanceof Error ? error.message : typeof error === 'string' ? error : '') || fallback;
