import type { Colors } from '$lib/types/theme.js';

/**
 * One semantic role. A plain colour is a seed the other steps are mixed from (in CSS, so no
 * colour library ships with `Theme`); an object pins any step exactly and mixes only the rest.
 */
export type ThemeColorRoleTokens =
	| string
	| {
			/** The role itself: solid fills, and text for `neutral`. */
			base: string;
			light?: string;
			lighter?: string;
			dark?: string;
			/** The soft tint. For `neutral` it is also the kit's hairline: borders, rings, dividers. */
			muted?: string;
			/** Text on a solid fill. */
			contrast?: string;
			/** The role as text on `surface`. */
			readable?: string;
			/** The role as text on its own `muted` tint. */
			mutedReadable?: string;
	  };

/** The colours a theme block sets: the seven roles, the surface ladder and the state opacities. */
export type ThemeColorTokens = Partial<Record<Colors, ThemeColorRoleTokens>> & {
	/** The page and most panels. */
	surface?: string;
	/** Wells set into a surface: inputs, sidebars, table headers. */
	surfaceRecessed?: string;
	/** What an inset app shell sits on, behind its panels. */
	surfaceCanvas?: string;
	/** Cards. */
	surfaceRaised?: string;
	/** Popovers, menus, dialogs. */
	surfaceFloating?: string;
	/** Opacity of the hover state layer, 0 to 1. */
	hoverOpacity?: number;
	/** Opacity of the pressed state layer, 0 to 1. */
	pressedOpacity?: number;
	/** Opacity of a soft selection fill, 0 to 1. */
	selectedOpacity?: number;
};

/** Font stacks, written to Tailwind's `--font-sans`, `--font-mono` and `--font-serif`. */
export type ThemeFontTokens = {
	sans?: string;
	mono?: string;
	serif?: string;
};

const colorRoles = [
	'primary',
	'secondary',
	'danger',
	'success',
	'warning',
	'info',
	'neutral'
] as const satisfies readonly Colors[];

const surfaceVariables = {
	surface: '--color-surface',
	surfaceRecessed: '--color-surface-recessed',
	surfaceCanvas: '--color-surface-canvas',
	surfaceRaised: '--color-surface-raised',
	surfaceFloating: '--color-surface-floating'
} as const;

const opacityVariables = {
	hoverOpacity: '--state-hover-opacity',
	pressedOpacity: '--state-pressed-opacity',
	selectedOpacity: '--state-selected-opacity'
} as const;

// WCAG relative luminance of a #rgb / #rrggbb colour; undefined for anything else.
const luminance = (color: string) => {
	const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())?.[1];
	if (!hex) return undefined;
	const full =
		hex.length === 3
			? hex
					.split('')
					.map((digit) => digit + digit)
					.join('')
			: hex;
	const [r, g, b] = [0, 2, 4].map((index) => {
		const channel = parseInt(full.slice(index, index + 2), 16) / 255;
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Text on a solid fill: white when it clears 4.5:1, as the Tailwind plugin decides it.
const contrastOn = (color: string) => {
	const fill = luminance(color);
	if (fill === undefined) return '#ffffff';
	return 1.05 / (fill + 0.05) >= 4.5 ? '#ffffff' : '#000000';
};

const roleVariables = (
	role: Colors,
	tokens: ThemeColorRoleTokens,
	scheme: 'light' | 'dark'
): Record<string, string> => {
	const pinned = typeof tokens === 'string' ? { base: tokens } : tokens;
	const { base } = pinned;
	// Text on a surface leans away from it: darker on light schemes, lighter on dark ones.
	const ink = scheme === 'dark' ? 'white' : 'black';
	const muted =
		pinned.muted ??
		`color-mix(in oklab, ${base} ${scheme === 'dark' ? 16 : 12}%, var(--color-surface))`;
	const name = `--color-${role}`;
	return {
		[name]: base,
		[`${name}-light`]: pinned.light ?? `color-mix(in oklab, ${base} 85%, white)`,
		[`${name}-lighter`]: pinned.lighter ?? `color-mix(in oklab, ${base} 70%, white)`,
		[`${name}-dark`]: pinned.dark ?? `color-mix(in oklab, ${base} 85%, black)`,
		[`${name}-muted`]: muted,
		[`${name}-contrast`]: pinned.contrast ?? contrastOn(base),
		[`${name}-readable`]: pinned.readable ?? `color-mix(in oklab, ${base} 80%, ${ink})`,
		[`${name}-muted-readable`]:
			pinned.mutedReadable ?? pinned.readable ?? `color-mix(in oklab, ${base} 75%, ${ink})`
	};
};

/** The `--color-*` and `--state-*` variables a `colors` token block writes. */
export const colorTokenVariables = (colors: ThemeColorTokens, scheme: 'light' | 'dark') => {
	const variables: Record<string, string> = {};
	for (const [key, variable] of Object.entries(surfaceVariables)) {
		const value = colors[key as keyof typeof surfaceVariables];
		if (value !== undefined) variables[variable] = value;
	}
	for (const role of colorRoles) {
		const tokens = colors[role];
		if (tokens !== undefined) Object.assign(variables, roleVariables(role, tokens, scheme));
	}
	for (const [key, variable] of Object.entries(opacityVariables)) {
		const value = colors[key as keyof typeof opacityVariables];
		if (value === undefined) continue;
		if (!Number.isFinite(value) || value < 0 || value > 1) {
			throw new Error(`colors.${key} must be a number between 0 and 1.`);
		}
		variables[variable] = String(value);
	}
	return variables;
};

/** `--font-*` variables for a `fonts` token block. */
export const fontTokenVariables = (fonts: ThemeFontTokens) =>
	Object.fromEntries(
		Object.entries(fonts)
			.filter(([, stack]) => stack !== undefined)
			.map(([family, stack]) => [`--font-${family}`, stack as string])
	);

/** A `variables` token block, checked to hold only custom properties. */
export const customTokenVariables = (variables: Record<string, string>) => {
	for (const name of Object.keys(variables)) {
		if (!/^--[A-Za-z0-9_-]+$/.test(name)) {
			throw new Error(`variables key "${name}" must be a CSS custom property (--name).`);
		}
	}
	return variables;
};
