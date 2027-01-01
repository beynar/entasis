import { formatClock } from '../MediaVolume/mediaClock.js';

export function formatAudioPlayerTime(
	currentTime: number,
	duration: number,
	variant: 'elapsed' | 'remaining' | 'duration' = 'elapsed'
) {
	const safeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 0;
	const safeCurrentTime = Number.isFinite(currentTime)
		? Math.min(safeDuration || currentTime, Math.max(0, currentTime))
		: 0;

	if (variant === 'duration') return formatClock(safeDuration);
	if (variant === 'remaining')
		return `-${formatClock(Math.max(0, safeDuration - safeCurrentTime))}`;
	return `${formatClock(safeCurrentTime)} / ${formatClock(safeDuration)}`;
}
