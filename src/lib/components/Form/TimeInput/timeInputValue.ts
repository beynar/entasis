export type TimeInputValueUnit =
	'minuteSinceMidnight' | 'secondSinceMidnight' | 'millisecondSinceMidnight';

export const normalizeTimeValue = (value: number, unit: TimeInputValueUnit) => {
	return unit === 'minuteSinceMidnight'
		? value * 60000
		: unit === 'secondSinceMidnight'
			? value * 1000
			: value;
};

export const denormalizeTimeValue = (value: number, unit: TimeInputValueUnit) => {
	return unit === 'minuteSinceMidnight'
		? value / 60000
		: unit === 'secondSinceMidnight'
			? value / 1000
			: value;
};
