import type { Colors } from '$lib/types/theme.js';
/** Semantic foreground for icons, markers and currentColor geometry. */
export const foreground = {
	primary: 'text-primary',
	secondary: 'text-secondary',
	neutral: 'text-neutral',
	success: 'text-success',
	warning: 'text-warning',
	info: 'text-info',
	danger: 'text-danger'
} as const satisfies Record<Colors, string>;
