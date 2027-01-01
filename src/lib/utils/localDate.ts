/**
 * Reads a date string. A bare `YYYY-MM-DD` is that day where the user is: `new Date('2026-11-03')`
 * is UTC midnight, which is the day before in the Americas.
 */
export function parseLocalDate(text: string): Date {
	return new Date(/^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T00:00` : text);
}
