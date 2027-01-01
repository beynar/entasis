export function clampVoiceInputTime(value: number, max: number) {
	return Math.min(Math.max(0, max), Math.max(0, value));
}

export function normalizeVoiceInputDuration(duration: number | undefined) {
	if (duration === undefined || !Number.isFinite(duration)) return null;
	return Math.max(0, duration);
}
