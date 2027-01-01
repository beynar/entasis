// A day of the browser's calendar as a `Date` at noon, so no clock change moves it to another day.

export const createCalendarDate = (year: number, month: number, day: number) => {
	// The Date constructor would read years 0 to 99 as 1900 to 1999.
	const date = new Date(0);
	date.setFullYear(year, month, day);
	date.setHours(12, 0, 0, 0);
	return date;
};

export const addCalendarDays = (date: Date, amount: number) =>
	createCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + amount);

export const normalizeCalendarDate = (date: Date) => {
	const noon = addCalendarDays(date, 0);
	// Noon may be past the last instant a `Date` holds, which apps use for a range without an end.
	return Number.isNaN(noon.getTime()) ? date : noon;
};

export const isSameCalendarDay = (first: Date, second: Date) =>
	first.getFullYear() === second.getFullYear() &&
	first.getMonth() === second.getMonth() &&
	first.getDate() === second.getDate();
