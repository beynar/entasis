export type CalendarType = 'calendar' | 'calendar-range' | 'calendar-multiple';
export type CalendarValue<T extends CalendarType> = T extends 'calendar'
	? Date | null
	: T extends 'calendar-range'
		? [Date | null, Date | null] | null
		: Date[];

export const getCalendarDateKey = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
		date.getDate()
	).padStart(2, '0')}`;

/**
 * What a calendar submits in a native form: its ISO day, or one per end of a range. Half a range is
 * no value yet, so a required one still blocks the submit.
 */
export const toFormDays = (value: unknown): string[] => {
	const days = value == null ? [] : [value].flat();
	return days.every((day) => day instanceof Date) ? days.map(getCalendarDateKey) : [];
};
