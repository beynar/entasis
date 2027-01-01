import { formatClock } from '../MediaVolume/mediaClock.js';

export const formatVideoPlayerTime = (
	seconds: number,
	variant: 'elapsed' | 'remaining' | 'duration' = 'elapsed'
) => {
	const clock = formatClock(seconds);
	return variant === 'remaining' && clock !== '0:00' ? `-${clock}` : clock;
};
