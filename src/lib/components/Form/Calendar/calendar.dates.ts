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
