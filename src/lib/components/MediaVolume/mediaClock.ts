/** Seconds as `m:ss`, or `h:mm:ss` past an hour. */
export const formatClock = (value: number): string => {
	const total = Number.isFinite(value) ? Math.floor(Math.max(0, value)) : 0;
	const pad = (part: number) => String(part).padStart(2, '0');
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	return hours > 0
		? `${hours}:${pad(minutes)}:${pad(total % 60)}`
		: `${minutes}:${pad(total % 60)}`;
};
