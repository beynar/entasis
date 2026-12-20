import type { ThemeDesignTokens } from './theme.designTokens.js';
import type { ThemeComponentTokens } from './theme.componentTokens.js';
import type {
	SidebarActiveVariant,
	SidebarDensity,
	SidebarSize,
	SidebarVariant
} from '../Sidebar/sidebar.props.js';

// A scheme's component tokens laid over the look's shared ones, group by group.
const mergeComponents = (
	shared: ThemeComponentTokens,
	scheme: ThemeComponentTokens
): ThemeComponentTokens => {
	const merged: Record<string, object> = { ...shared };
	for (const [group, tokens] of Object.entries(scheme)) {
		merged[group] = { ...(merged[group] ?? {}), ...tokens };
	}
	return merged as ThemeComponentTokens;
};

/**
 * A whole look: colours, fonts, scales and exact sizes, for the light and the dark scheme.
 * Drop it into `<Theme designTokens={{ light: preset.light, dark: preset.dark }}>`; the app
 * loads the fonts it names (`googleFonts` lists the ones Google Fonts serves).
 */
export type ThemeBrandPreset = {
	label: string;
	description: string;
	/** Font families the stacks name, as Google Fonts lists them. */
	googleFonts: readonly string[];
	/**
	 * How the product arranges its frame. Tokens cannot choose a component's props, so an app
	 * passes these to `AppShell` and its sidebar itself.
	 */
	layout: ThemeBrandLayout;
	light: ThemeDesignTokens;
	dark: ThemeDesignTokens;
};

/** The product's app frame, as `AppShell` and `Sidebar` props. */
export type ThemeBrandLayout = {
	/** `AppShell` `variant`. */
	variant: Exclude<SidebarVariant, 'framed'>;
	/** Whether the product shows an icon rail beside its navigation (`Sidebar` `activityBar`). */
	activityBar: boolean;
	/** `Sidebar` `size`, `density` and `activeVariant`. */
	size: SidebarSize;
	density: SidebarDensity;
	activeVariant: SidebarActiveVariant;
};

export const themeBrandPresetNames = ['linear', 'shopify', 'vercel', 'cloudflare'] as const;

export type ThemeBrandPresetName = (typeof themeBrandPresetNames)[number];

// Linear is the densest of the four: tighter semantic steps and page gutters.
const linearScales = {
	spacing: 1,
	spacingScale: { xs: 1, sm: 1.25, md: 1.75, lg: 2.5, xl: 3.5 },
	radius: 1,
	typeScale: 'compact',
	elevation: 'normal',
	raisedWithBorder: true,
	fonts: {
		sans: '"Inter Variable", Inter, "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif',
		mono: '"Berkeley Mono", "SFMono Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace'
	}
} as const satisfies ThemeDesignTokens;

// Linear's app: 12/13/15 text, 24/32/36 controls, pill buttons, 8px inputs and cards, 12px menus.
const linearType = {
	'--layout-space-sm': 'calc(var(--spacing) * 4)',
	'--layout-space-md': 'calc(var(--spacing) * 5)',
	'--layout-space-lg': 'calc(var(--spacing) * 6)',
	'--layout-space-xl': 'calc(var(--spacing) * 10)',
	'--text-xs': '0.75rem',
	'--text-xs--line-height': '1rem',
	'--text-sm': '0.8125rem',
	'--text-sm--line-height': '1.25rem',
	'--text-base': '0.9375rem',
	'--text-base--line-height': '1.5rem',
	'--text-lg': '1.125rem',
	'--text-lg--line-height': '1.625rem',
	'--text-xl': '1.25rem',
	'--text-xl--line-height': '1.75rem',
	'--text-2xl': '1.125rem',
	'--text-2xl--line-height': '1.625rem',
	'--text-3xl': '1.25rem',
	'--text-3xl--line-height': '1.75rem',
	'--text-4xl': '1.5rem',
	'--text-4xl--line-height': '2rem',
	'--font-weight-normal': '450',
	'--control-height-sm': '1.75rem',
	'--control-height-md': '2rem',
	'--control-height-lg': '2.25rem',
	'--radius-lg': '0.5rem',
	'--radius-xl': '0.75rem',
	'--row-height-md': '2.75rem'
} as const;

const linearComponents = {
	text: {
		size: '0.8125rem',
		lineHeight: '1.25rem',
		smoothing: 'antialiased',
		weight: '450'
	},
	// The login screen's large pills are 44px.
	button: {
		radius: '9999px',
		heightLarge: '2.75rem',
		backgroundClip: 'border-box',
		outlineBorder: 'transparent'
	},
	pagination: {
		radius: '9999px'
	},
	panel: {
		radius: '0.75rem'
	},
	chip: {
		outlineFill: '100%',
		outlineBorder: '0%',
		textSize: '0.75rem'
	},
	table: {
		headerSize: '0.75rem'
	},
	sidebar: {
		itemRadius: '0.5rem',
		itemHeight: '1.75rem',
		labelSize: '0.75rem'
	},
	checkbox: {
		radius: '3px'
	},
	select: {
		radius: '9999px'
	}
} as const satisfies ThemeComponentTokens;

const shopifyScales = {
	spacing: 1,
	radius: 1,
	typeScale: 'compact',
	elevation: 'normal',
	raisedWithBorder: true,
	fonts: {
		sans: `Inter, -apple-system, BlinkMacSystemFont, "San Francisco", "Segoe UI", Roboto, "Helvetica Neue", sans-serif`,
		mono: `ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace`
	}
} as const satisfies ThemeDesignTokens;

// Polaris: body 13/20 at weight 450, buttons and badges 12/16 at 550, headings 650 and 700.
const shopifyType = {
	'--text-xs': '0.75rem',
	'--text-xs--line-height': '1rem',
	'--text-sm': '0.8125rem',
	'--text-sm--line-height': '1.25rem',
	'--text-base': '0.875rem',
	'--text-base--line-height': '1.25rem',
	'--text-lg': '1rem',
	'--text-lg--line-height': '1.5rem',
	'--text-xl': '1.25rem',
	'--text-xl--line-height': '1.5rem',
	'--text-2xl': '1.25rem',
	'--text-2xl--line-height': '1.5rem',
	'--text-3xl': '1.25rem',
	'--text-3xl--line-height': '1.5rem',
	'--text-4xl': '1.5rem',
	'--text-4xl--line-height': '2rem',
	'--text-5xl': '1.875rem',
	'--text-5xl--line-height': '2.5rem',
	'--font-weight-normal': '450',
	'--font-weight-medium': '550',
	'--font-weight-semibold': '650',
	'--font-weight-bold': '700',
	'--tracking-tight': '-0.01em',
	'--control-height-sm': '2rem',
	'--control-height-md': '2rem',
	'--control-height-lg': '2.25rem',
	'--row-height-md': '2.25rem'
} as const;

const shopifyComponents = {
	text: {
		size: '0.8125rem',
		lineHeight: '1.25rem',
		smoothing: 'antialiased',
		headingLetterSpacing: 'max(-0.015em, min(0px, calc((16px - 1em) * 0.05)))',
		weight: '450',
		// Section and banner headings are 650 at body size.
		titleWeight: '650'
	},
	chip: {
		height: '1.25rem',
		paddingX: '0.4375rem',
		backgroundClip: 'border-box',
		outlineFill: '100%',
		outlineBorder: '0%',
		radius: '0.5rem',
		textSize: '0.75rem'
	},
	field: {
		textSmall: '0.8125rem',
		labelGap: '0.25rem'
	},
	button: {
		textSize: '0.75rem',
		height: '1.75rem',
		heightSmall: '1.75rem',
		heightLarge: '2rem',
		// Bevels draw the edge, so no border; 13px sides keep Polaris widths.
		borderWidth: '0px',
		paddingX: '0.75rem',
		outlineBorder: 'transparent'
	},
	// A 16px box flush with the row start, the label 8px after it; a 32 by 16 switch.
	checkbox: {
		border: '#8a8a8a',
		radius: '0.25rem',
		size: '1rem',
		inset: '0px',
		labelStart: '1.5rem',
		markInset: '0.1875rem'
	},
	switch: {
		width: '2rem',
		height: '1rem',
		offBorder: '#8a8a8a',
		labelGap: '0.5rem'
	},
	card: {
		gap: '0.5rem'
	},
	// Banners sit on the lighter surface tint with no edge.
	alert: {
		softStrength: '50%',
		softBorder: 'transparent',
		softIconInk: 'currentColor',
		radius: '0.5rem',
		paddingX: '0.5625rem',
		paddingY: '0.375rem',
		gap: '0.5rem'
	},
	table: {
		headerSize: '0.75rem'
	},
	sidebar: {
		itemRadius: '0.5rem',
		itemHeight: '1.75rem',
		labelSize: '0.75rem',
		labelWeight: '550'
	}
} as const satisfies ThemeComponentTokens;

// Vercel is the airiest: wider semantic steps and page gutters.
const vercelScales = {
	spacing: 1,
	spacingScale: { xs: 1, sm: 2, md: 3, lg: 4, xl: 6 },
	radius: 0.75,
	typeScale: 'compact',
	elevation: 'normal',
	raisedWithBorder: true,
	fonts: {
		sans: 'Geist, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif',
		mono: '"Geist Mono", Menlo, Monaco, "Lucida Console", "Liberation Mono", "DejaVu Sans Mono", "Bitstream Vera Sans Mono", "Courier New", monospace'
	}
} as const satisfies ThemeDesignTokens;

// Geist: copy 14/20, label 13/16 and 12/16, headings 600.
const vercelType = {
	'--layout-space-sm': 'calc(var(--spacing) * 6)',
	'--layout-space-md': 'calc(var(--spacing) * 8)',
	'--layout-space-lg': 'calc(var(--spacing) * 12)',
	'--layout-space-xl': 'calc(var(--spacing) * 16)',
	'--text-xs': '0.75rem',
	'--text-xs--line-height': '1rem',
	'--text-sm': '0.875rem',
	'--text-sm--line-height': '1.25rem',
	'--text-base': '1rem',
	'--text-base--line-height': '1.5rem',
	'--text-lg': '1.125rem',
	'--text-lg--line-height': '1.75rem',
	'--text-xl': '1.25rem',
	'--text-xl--line-height': '1.625rem',
	'--text-2xl': '1.5rem',
	'--text-2xl--line-height': '2rem',
	'--text-3xl': '2rem',
	'--text-3xl--line-height': '2.5rem',
	'--text-4xl': '2.5rem',
	'--text-4xl--line-height': '3rem',
	'--text-5xl': '3rem',
	'--text-5xl--line-height': '3.5rem',
	'--control-height-sm': '2rem',
	'--control-height-md': '2.25rem',
	'--control-height-lg': '2.5rem',
	'--radius-sm': '0.25rem',
	'--radius-md': '0.375rem',
	'--radius': '0.375rem',
	'--radius-lg': '0.375rem',
	'--radius-xl': '0.75rem',
	'--row-height-md': '2.25rem'
} as const;

const vercelComponents = {
	text: {
		size: '0.875rem',
		lineHeight: '1.25rem',
		smoothing: 'antialiased',
		headingLetterSpacing: 'max(-0.04em, min(-0.02em, calc(-0.02em - (1em - 20px) * 0.12)))'
	},
	sidebar: {
		itemRadius: '0.375rem',
		labelWeight: '500',
		itemHeight: '2.25rem'
	},
	field: {
		textSmall: '0.875rem',
		labelSize: '0.8125rem'
	},
	// Geist labels sit 16px from the button edge (10px padding and 6px around the label), 20px on
	// the large one, which also has 16px text and an 8px radius.
	button: {
		heightLarge: '2.5rem',
		backgroundClip: 'border-box',
		paddingX: '0.9375rem',
		paddingXLarge: '1.1875rem',
		textSizeLarge: '1rem',
		radiusLarge: '0.5rem'
	},
	// Table rows: a 36px header and 40px rows (10px cell padding).
	table: {
		cellPaddingY: '0.59375rem'
	},
	// Measured on vercel.com/geist: 24px pill badges, a 16px box flush with the row, a 28 by 14
	// toggle, and notes as a borderless tint with 8 by 12 padding.
	chip: {
		height: '1.5rem',
		paddingX: '0.6875rem',
		backgroundClip: 'border-box',
		// Geist badges sit a step deeper than its notes (green-subtle oklch .94 .034 145).
		softTint: '8%',
		textSize: '0.75rem',
		outlineFill: '100%',
		outlineBorder: '0%'
	},
	checkbox: {
		border: '#8f8f8f',
		size: '1rem',
		inset: '0px',
		labelStart: '1.5rem',
		markInset: '0.1875rem',
		labelSize: '0.8125rem'
	},
	switch: {
		width: '1.75rem',
		height: '0.875rem',
		labelGap: '0.5rem'
	},
	alert: {
		softBorder: 'transparent',
		radius: '0.375rem',
		paddingX: '0.75rem',
		paddingY: '0.375rem',
		gap: '0.5rem'
	}
} as const satisfies ThemeComponentTokens;

const cloudflareScales = {
	spacing: 1,
	radius: 1,
	typeScale: 'compact',
	elevation: 'normal',
	raisedWithBorder: true,
	fonts: {
		sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif',
		mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
	}
} as const satisfies ThemeDesignTokens;

// Kumo: 12/13/14/16 text, 26/36/40 controls, 8px on controls and panels, 12px on dialogs.
const cloudflareType = {
	'--text-xl': '1.25rem',
	'--text-xl--line-height': '1.75rem',

	'--text-xs': '0.75rem',
	'--text-xs--line-height': '1rem',
	'--text-sm': '0.875rem',
	'--text-sm--line-height': '1.3125rem',
	'--text-base': '0.9375rem',
	'--text-base--line-height': '1.5rem',
	'--text-lg': '1rem',
	'--text-lg--line-height': '1.5rem',

	'--control-height-sm': '1.625rem',
	'--control-height-md': '2.25rem',
	'--control-height-lg': '2.5rem',
	'--radius-lg': '0.5rem',
	'--radius-xl': '0.75rem',
	'--font-weight-bold': '600',
	'--tracking-tight': '0em',
	// Table rows: 12px cell padding around 21px text.
	'--row-height-md': '2.875rem'
} as const;

const cloudflareComponents = {
	text: {
		size: '0.875rem',
		lineHeight: '1.3125rem',
		smoothing: 'antialiased'
	},
	chip: {
		height: '1.25rem',
		paddingX: '0.4375rem',
		backgroundClip: 'border-box',
		textSize: '0.75rem',
		outlineFill: '100%',
		outlineBorder: '0%'
	},
	// Kumo controls have no border, so 1px less padding keeps its widths.
	button: {
		paddingX: '0.6875rem',
		paddingXLarge: '0.9375rem'
	},
	field: {
		textSmall: '0.8125rem',
		labelWeight: '500'
	},
	sidebar: {
		labelWeight: '500',
		itemRadius: '0.375rem',
		itemHeight: '2.125rem'
	},
	table: {
		headerWeight: '600',
		cellPaddingX: '0.75rem',
		cellPaddingY: '0.75rem'
	},
	// Kumo 2.19 sizes: a 38 by 20 switch and a 16px box flush with the row start, each 8px from
	// its label; banners have no edge. The switch keeps the squared 5px corners of the
	// Cloudflare dashboard rather than Kumo's pill.
	switch: {
		width: '2.375rem',
		height: '1.25rem',
		radius: '5px',
		thumbRadius: '3px',
		labelGap: '0.5rem'
	},
	checkbox: {
		size: '1rem',
		inset: '0px',
		labelStart: '1.5rem',
		markInset: '0.1875rem'
	},
	alert: {
		softBorder: 'transparent',
		textSize: '0.8125rem',
		lineHeight: '1.125rem'
	}
} as const satisfies ThemeComponentTokens;

/**
 * Four complete looks after well-known product interfaces, shipped so an app can start from a
 * finished theme instead of a palette and five scales.
 */
// The app frame and the navigation pieces each look is recognised by before any control: the top
// bar, the tabs, the segmented control and the menus. Colours and scales alone leave four
// near-identical white pages; these are what tell them apart at a glance.

// Linear: the current tab is a soft grey button like the current sidebar row, segments sit on a
// recessed track as white keys, and menus are 12px panels.
const linearLightChrome = {
	shell: {
		navInk: '#5b5c5e',
		navActiveFill: '#e6e6e7',
		navActiveInk: '#1b1b1b'
	},
	tabs: {
		ink: '#5b5c5e',
		activeInk: '#1b1b1b',
		weight: '500',
		activeFill: '#e6e6e7',
		radius: '0.375rem',
		indicatorFill: 'transparent',
		baseline: 'transparent',
		gap: '0.125rem'
	},
	segmentedControl: {
		fill: '#eeeeef',
		radius: '0.5rem',
		ink: '#5b5c5e',
		indicatorFill: '#ffffff',
		indicatorInk: '#1b1b1b',
		indicatorShadow: '0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.06)'
	},
	popover: { radius: '0.75rem' }
} as const satisfies ThemeComponentTokens;

const linearDarkChrome = {
	shell: {
		navInk: '#9c9c9e',
		navActiveFill: '#222325',
		navActiveInk: '#ffffff'
	},
	tabs: {
		ink: '#9c9c9e',
		activeInk: '#ffffff',
		weight: '500',
		activeFill: '#222325',
		radius: '0.375rem',
		indicatorFill: 'transparent',
		baseline: 'transparent',
		gap: '0.125rem'
	},
	segmentedControl: {
		fill: '#09090a',
		radius: '0.5rem',
		ink: '#9c9c9e',
		indicatorFill: '#222325',
		indicatorInk: '#ffffff',
		indicatorShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 1px 2px rgba(0,0,0,0.4)'
	},
	popover: { radius: '0.75rem' }
} as const satisfies ThemeComponentTokens;

// Shopify: the admin's near-black top bar above the grey page, Polaris tabs as grey-filled
// buttons with no underline, and an 8px segmented control with the button bevel.
const shopifyLightChrome = {
	shell: {
		headerFill: '#1a1a1a',
		headerInk: '#e3e3e3',
		headerBorder: 'transparent',
		headerHeight: '3.75rem',
		navInk: '#b5b5b5',
		navActiveFill: '#303030',
		navActiveInk: '#ffffff'
	},
	tabs: {
		ink: '#616161',
		activeInk: '#303030',
		weight: '550',
		activeFill: 'rgba(0,0,0,0.08)',
		radius: '0.5rem',
		indicatorFill: 'transparent',
		baseline: 'transparent',
		gap: '0.25rem'
	},
	segmentedControl: {
		fill: '#ebebeb',
		radius: '0.5rem',
		ink: '#616161',
		indicatorShadow:
			'0 -1px 0 1px rgba(0,0,0,.22) inset, 0 0.5px 0 1.5px rgba(255,255,255,.25) inset'
	},
	popover: { radius: '0.75rem' }
} as const satisfies ThemeComponentTokens;

const shopifyDarkChrome = {
	shell: {
		headerFill: '#0f0f0f',
		headerInk: '#e3e3e3',
		headerBorder: 'transparent',
		headerHeight: '3.75rem',
		navInk: '#8a8a8a',
		navActiveFill: '#303030',
		navActiveInk: '#ffffff'
	},
	tabs: {
		ink: '#b5b5b5',
		activeInk: '#e3e3e3',
		weight: '550',
		activeFill: 'rgba(255,255,255,0.1)',
		radius: '0.5rem',
		indicatorFill: 'transparent',
		baseline: 'transparent',
		gap: '0.25rem'
	},
	segmentedControl: {
		fill: '#262626',
		radius: '0.5rem',
		ink: '#b5b5b5',
		indicatorShadow:
			'0 -1px 0 1px rgba(0,0,0,.4) inset, 0 0.5px 0 1.5px rgba(255,255,255,.18) inset'
	},
	popover: { radius: '0.75rem' }
} as const satisfies ThemeComponentTokens;

// Vercel: monochrome. Grey nav links with the current one in full black, a 2px black underline
// on a hairline, Geist's switch control (white key on a grey track) and 12px menus.
const vercelLightChrome = {
	shell: {
		navInk: '#666666',
		navActiveFill: 'transparent',
		navActiveInk: '#171717'
	},
	tabs: {
		ink: '#666666',
		activeInk: '#171717',
		weight: '400',
		indicatorFill: '#171717',
		indicatorSize: '2px',
		baseline: '#ebebeb',
		gap: '0'
	},
	segmentedControl: {
		fill: '#f2f2f2',
		radius: '0.375rem',
		ink: '#666666',
		indicatorFill: '#ffffff',
		indicatorInk: '#171717',
		indicatorShadow: '0 0 0 1px rgba(0,0,0,0.08), 0 2px 2px rgba(0,0,0,0.04)'
	},
	popover: { radius: '0.75rem' }
} as const satisfies ThemeComponentTokens;

const vercelDarkChrome = {
	shell: {
		navInk: '#a1a1a1',
		navActiveFill: 'transparent',
		navActiveInk: '#ededed'
	},
	tabs: {
		ink: '#a1a1a1',
		activeInk: '#ededed',
		weight: '400',
		indicatorFill: '#ededed',
		indicatorSize: '2px',
		baseline: '#2e2e2e',
		gap: '0'
	},
	segmentedControl: {
		fill: '#1a1a1a',
		radius: '0.375rem',
		ink: '#a1a1a1',
		indicatorFill: '#0a0a0a',
		indicatorInk: '#ededed',
		indicatorShadow: '0 0 0 1px rgba(255,255,255,0.14)'
	},
	popover: { radius: '0.75rem' }
} as const satisfies ThemeComponentTokens;

// Cloudflare: the orange carries the navigation (the current nav link and the tab underline)
// while blue stays on actions; a firmer line under the header and squarer 4px segments.
const cloudflareLightChrome = {
	shell: {
		headerBorder: '#d9d9d9',
		navInk: '#404040',
		navActiveFill: '#fdeedf',
		navActiveInk: '#9b4a00'
	},
	tabs: {
		ink: '#525252',
		activeInk: '#171717',
		weight: '500',
		indicatorFill: '#f6821f',
		indicatorSize: '2px',
		baseline: '#d9d9d9'
	},
	segmentedControl: {
		radius: '0.375rem',
		ink: '#525252'
	},
	popover: { radius: '0.5rem' }
} as const satisfies ThemeComponentTokens;

const cloudflareDarkChrome = {
	shell: {
		headerBorder: '#2e2e2e',
		navInk: '#a3a3a3',
		navActiveFill: 'rgba(246,130,31,0.16)',
		navActiveInk: '#fbad41'
	},
	tabs: {
		ink: '#a3a3a3',
		activeInk: '#f5f5f5',
		weight: '500',
		indicatorFill: '#f6821f',
		indicatorSize: '2px',
		baseline: '#2e2e2e'
	},
	segmentedControl: {
		radius: '0.375rem',
		ink: '#a3a3a3'
	},
	popover: { radius: '0.5rem' }
} as const satisfies ThemeComponentTokens;

export const themeBrandPresets = {
	linear: {
		label: 'Linear',
		description: 'Quiet greys, indigo accent, pill buttons, Inter at 13px.',
		googleFonts: ['Inter'],
		// One nav column on a tinted frame, the page an inset panel; small, dense rows.
		layout: {
			variant: 'inset',
			activityBar: false,
			size: 'small',
			density: 'compact',
			activeVariant: 'soft'
		},
		light: {
			...linearScales,
			colors: {
				surface: '#f8f8f9',
				surfaceCanvas: '#f8f8f9',
				surfaceRaised: '#ffffff',
				surfaceFloating: '#ffffff',
				surfaceRecessed: '#eeeeef',
				neutral: {
					base: '#2f2f31',
					light: '#5b5c5e',
					lighter: '#9c9c9e',
					dark: '#1b1b1b',
					muted: '#dedede',
					contrast: '#fefeff',
					readable: '#2f2f31',
					mutedReadable: '#2f2f31'
				},
				primary: {
					base: '#6d78d5',
					dark: '#5e69c1',
					muted: '#e7e8f3',
					contrast: '#fefeff',
					readable: '#4f5ac4',
					mutedReadable: '#4f5ac4'
				},
				secondary: {
					base: '#fefeff',
					muted: '#f0f0f1',
					contrast: '#2f2f31',
					readable: '#5b5c5e',
					mutedReadable: '#2f2f31'
				},
				danger: {
					base: '#f34e52',
					contrast: '#fefeff',
					readable: '#e1243a',
					mutedReadable: '#e1243a'
				},
				success: {
					base: '#43bc58',
					contrast: '#fefeff',
					readable: '#008e08',
					mutedReadable: '#008e08'
				},
				warning: {
					base: '#f0bf00',
					muted: '#fbf3d0',
					contrast: '#2f2f31',
					readable: '#947100',
					mutedReadable: '#947100'
				},
				info: {
					base: '#55ccff',
					contrast: '#0b2537',
					readable: '#007eff',
					mutedReadable: '#007eff'
				},
				hoverOpacity: 0.05,
				pressedOpacity: 0.08,
				selectedOpacity: 0.06
			},
			focusColor: 'primary',
			components: mergeComponents(linearComponents, {
				...linearLightChrome,
				button: {
					solidShadow: '0px 3px 6px -2px rgba(0,0,0,0.02), 0px 1px 1px rgba(0,0,0,0.04)',
					neutralFill: '#6d78d5',
					neutralInk: '#fefeff',
					outlineFill: '#fefeff',
					// Measured on linear.app/login: a 1px #dfdfe0 edge and the soft drop under it.
					outlineBorder: '#dfdfe0',
					outlineShadow: 'none'
				},
				checkbox: {
					border: '#bbbbbb'
				},
				text: {
					color: '#2f2f31',
					headingColor: '#2f2f31'
				},
				select: {
					fill: '#fefeff',
					border: 'transparent',
					shadow:
						'0 0 0 1px rgba(0,0,0,0.086), 0px 3px 6px -2px rgba(0,0,0,0.02), 0px 1px 1px rgba(0,0,0,0.04)'
				},
				chip: {
					neutralFill: '#e9e9ea',
					fill: '#f1f1f1',
					border: '#dedede',
					ink: '#5b5c5e'
				},
				sidebar: {
					labelInk: '#9c9c9e',
					fill: '#eeeeef',
					activeFill: '#e6e6e7',
					activeInk: '#1b1b1b'
				},
				stat: {
					fill: '#ffffff'
				},
				chart: {
					fill: '#ffffff'
				},
				table: {
					fill: '#ffffff',
					headerFill: '#ffffff',
					rowBorder: '#f1f1f1',
					headerInk: '#5b5c5e'
				},
				pagination: {
					currentFill: '#e7e8f3',
					currentInk: '#1b1b1b',
					currentBorder: '#cdcdd3'
				},
				field: {
					border: '#d2d2d2',
					fill: '#f8f8f9',
					placeholder: '#9c9c9e'
				},
				switch: {
					fill: '#6d78d5',
					thumb: '#fefeff'
				}
			}),
			variables: {
				...linearType,
				'--elevation-1': '0px 3px 6px -2px rgba(0,0,0,0.02), 0px 1px 1px rgba(0,0,0,0.04)',
				'--elevation-2': '0px 3px 6px -2px rgba(0,0,0,0.02), 0px 1px 1px rgba(0,0,0,0.04)',
				'--elevation-3':
					'0 6px 18px rgba(0,0,0,0.02), 0 3px 9px rgba(0,0,0,0.04), 0 1px 1px rgba(0,0,0,0.04)',
				'--elevation-4':
					'0 6px 18px rgba(0,0,0,0.02), 0 3px 9px rgba(0,0,0,0.04), 0 1px 1px rgba(0,0,0,0.04)',
				'--elevation-5':
					'0 9px 48px rgba(0,0,0,0.08), 0 6px 24px rgba(0,0,0,0.1), 0 1px 1px rgba(0,0,0,0.04)'
			}
		},
		dark: {
			...linearScales,
			colors: {
				surface: '#111212',
				surfaceCanvas: '#09090a',
				surfaceRaised: '#151617',
				surfaceFloating: '#202022',
				surfaceRecessed: '#09090a',
				neutral: {
					base: '#e2e3e5',
					light: '#ffffff',
					lighter: '#ffffff',
					dark: '#949597',
					muted: '#232325',
					contrast: '#111212',
					readable: '#e2e3e5',
					mutedReadable: '#e2e3e5'
				},
				primary: {
					base: '#5e69d1',
					light: '#6974e1',
					dark: '#6974e1',
					muted: '#1b1e37',
					contrast: '#fefeff',
					readable: '#8f99f5',
					mutedReadable: '#aab2f8'
				},
				secondary: {
					base: '#1b1b1c',
					muted: '#232324',
					contrast: '#e2e3e5',
					readable: '#949597',
					mutedReadable: '#e2e3e5'
				},
				danger: {
					base: '#f34e52',
					muted: 'color-mix(in oklab, #f34e52 12%, #111212)',
					contrast: '#fefeff',
					readable: '#ff8583',
					mutedReadable: '#ff8583'
				},
				success: {
					base: '#26a544',
					muted: 'color-mix(in oklab, #26a544 12%, #111212)',
					contrast: '#fefeff',
					readable: '#4cb782',
					mutedReadable: '#4cb782'
				},
				warning: {
					base: '#f0bf00',
					muted: 'color-mix(in oklab, #f0bf00 12%, #111212)',
					contrast: '#111212',
					readable: '#edbf0a',
					mutedReadable: '#edbf0a'
				},
				info: {
					base: '#55ccff',
					muted: 'color-mix(in oklab, #55ccff 12%, #111212)',
					contrast: '#111212',
					readable: '#00ceff',
					mutedReadable: '#00ceff'
				},
				hoverOpacity: 0.04,
				pressedOpacity: 0.07,
				selectedOpacity: 0.12
			},
			focusColor: 'primary',
			components: mergeComponents(linearComponents, {
				...linearDarkChrome,
				button: {
					outlineFill: '#1b1b1c',
					// Dark login pills are a flat #1b1b1c with a barely lighter 1px edge.
					outlineBorder: '#1e1e1f',
					outlineShadow: 'none',
					solidShadow: '0px 0.5px 1px 1px rgba(0,0,0,0.3)',
					neutralFill: '#5e69d1',
					neutralInk: '#fefeff'
				},
				select: {
					fill: '#1b1b1c',
					border: 'transparent',
					shadow: '0 0 0 1px rgba(255,255,255,0.133), 0px 0.5px 1px 1px rgba(0,0,0,0.3)'
				},
				chip: {
					neutralFill: 'rgba(255,255,255,0.04)',
					fill: '#1a1b1d',
					border: '#232325',
					ink: '#949597'
				},
				text: {
					color: '#e2e3e5',
					headingColor: '#e2e3e5'
				},
				sidebar: {
					labelInk: '#68696b',
					activeFill: '#222325',
					activeInk: '#ffffff'
				},
				card: {
					ring: '#232325'
				},
				checkbox: {
					border: '#3f4042'
				},
				stat: {
					fill: '#151617'
				},
				chart: {
					fill: '#151617'
				},
				table: {
					fill: '#151617',
					headerFill: '#151617',
					rowBorder: '#1a1b1d',
					headerInk: '#949597'
				},
				pagination: {
					currentFill: '#1b1e37',
					currentInk: '#ffffff',
					currentBorder: '#2b2d4b'
				},
				field: {
					border: '#27282a',
					fill: '#111212',
					placeholder: '#565658'
				},
				switch: {
					fill: '#5e69d1',
					thumb: '#fefeff'
				}
			}),
			variables: {
				...linearType,
				'--elevation-1': '0px 0.5px 1px 1px rgba(0,0,0,0.3)',
				'--elevation-2': '0px 0.5px 1px 1px rgba(0,0,0,0.3)',
				'--elevation-3':
					'0 3px 8px rgba(0,0,0,0.12), 0 2px 5px rgba(0,0,0,0.12), 0 1px 1px rgba(0,0,0,0.12)',
				'--elevation-4':
					'0 3px 8px rgba(0,0,0,0.12), 0 2px 5px rgba(0,0,0,0.12), 0 1px 1px rgba(0,0,0,0.12)',
				'--elevation-5':
					'0 4px 40px rgba(0,0,0,0.1), 0 3px 20px rgba(0,0,0,0.12), 0 3px 12px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.12), 0 1px 1px rgba(0,0,0,0.12)',
				'--elevation-tint-1': 'transparent',
				'--elevation-tint-2': 'transparent',
				'--elevation-tint-3': 'transparent',
				'--elevation-tint-4': 'transparent',
				'--elevation-tint-5': 'transparent'
			}
		}
	},
	shopify: {
		label: 'Shopify',
		description: 'Grey canvas, white cards, bevelled green actions, Inter at 13px.',
		googleFonts: ['Inter'],
		// The admin: a flat grey nav under one near-black top bar that runs across the screen.
		layout: {
			variant: 'admin',
			activityBar: false,
			size: 'small',
			density: 'compact',
			activeVariant: 'soft'
		},
		light: {
			...shopifyScales,
			colors: {
				surface: '#ffffff',
				surfaceCanvas: '#f1f1f1',
				surfaceRaised: '#ffffff',
				surfaceFloating: '#ffffff',
				surfaceRecessed: '#f7f7f7',
				neutral: {
					base: '#303030',
					light: '#4a4a4a',
					lighter: '#616161',
					dark: '#1a1a1a',
					muted: '#e3e3e3',
					contrast: '#ffffff',
					readable: '#303030',
					mutedReadable: '#616161'
				},
				primary: {
					base: '#008060',
					dark: '#006e52',
					light: '#00a47c',
					lighter: '#95bf47',
					muted: '#e3f5ec',
					contrast: '#ffffff',
					readable: '#006e52',
					mutedReadable: '#004c3f'
				},
				secondary: {
					base: '#ffffff',
					muted: '#f1f1f1',
					contrast: '#303030',
					readable: '#616161',
					mutedReadable: '#303030'
				},
				danger: {
					base: '#c70a24',
					dark: '#a30a24',
					muted: '#fed1d7',
					contrast: '#fffafb',
					readable: '#8e0b21',
					mutedReadable: '#8e0b21'
				},
				success: {
					base: '#047b5d',
					dark: '#035e4c',
					muted: '#affebf',
					contrast: '#fafffb',
					readable: '#014b40',
					mutedReadable: '#014b40'
				},
				warning: {
					base: '#ffb800',
					dark: '#e5a500',
					muted: '#ffd6a4',
					contrast: '#251a00',
					readable: '#5e4200',
					mutedReadable: '#5e4200'
				},
				info: {
					base: '#005bd3',
					dark: '#004299',
					muted: '#d5ebff',
					contrast: '#ffffff',
					readable: '#005bd3',
					mutedReadable: '#003a5a'
				},
				hoverOpacity: 0.04,
				pressedOpacity: 0.08,
				selectedOpacity: 0.06
			},
			focusColor: 'primary',
			selectedColor: 'primary',
			components: mergeComponents(shopifyComponents, {
				...shopifyLightChrome,
				button: {
					// Polaris bevel: a darker bottom, an edge in the tone's dark step, a top highlight.
					solidShadow:
						'0 -1px 0 1px rgba(0,0,0,.22) inset, 0 0.5px 0 1.5px rgba(255,255,255,.25) inset',
					solidEdge: '100%',
					neutralEdge: '#006e52',
					outlineFill: '#ffffff',
					solidImage:
						'linear-gradient(180deg, rgba(48,48,48,0) 63.53%, rgba(255,255,255,.15) 100%)',
					outlineShadow:
						'0 -1px 0 0 #b5b5b5 inset, 0 0 0 1px rgba(0,0,0,.1) inset, 0 0.5px 0 1.5px #ffffff inset',
					neutralFill: '#008060',
					neutralInk: '#ffffff'
				},
				// Polaris draws field, checkbox and switch edges 0.66px wide in #8a8a8a; at 1px the
				// same weight is #b5b5b5, where #8a8a8a reads as a heavy outline.
				switch: {
					offFill: '#fdfdfd',
					offThumb: '#8a8a8a',
					offBorder: '#b5b5b5'
				},
				checkbox: {
					border: '#b5b5b5'
				},
				field: {
					border: '#b5b5b5',
					fill: '#fdfdfd',
					placeholder: '#8a8a8a'
				},
				select: {
					fill: '#fdfdfd'
				},
				// The bevel in `--elevation-1` is the card's edge.
				card: {
					ring: 'transparent'
				},
				chip: {
					neutralFill: '#f0f0f0'
				},
				sidebar: {
					// The sidebar's header starts the top bar the page header continues.
					headerFill: '#1a1a1a',
					headerInk: '#e3e3e3',
					headerHeight: '3.75rem',
					labelInk: '#616161',
					// No `fill`: the shell keeps the page grey (#f1f1f1). The admin's darker #ebebeb nav
					// reads as a grey slab beside the white docs page.
					activeFill: '#fafafa',
					activeInk: '#303030',
					activeShadow: '0 0 0 1px #e3e3e3 inset, 0 1px 0 0 rgba(26,26,26,.07)'
				},
				text: {
					color: '#303030'
				},
				table: {
					headerFill: '#f7f7f7',
					headerInk: '#616161'
				}
			}),
			variables: {
				...shopifyType,
				// Polaris cards: shadow-100 under the bevel-100 edges, darker at the bottom. Without the
				// edges a card on a white page has no outline at all.
				'--elevation-1':
					'0 1px 0 0 rgba(26,26,26,.07), 1px 0 0 0 rgba(0,0,0,.13) inset, -1px 0 0 0 rgba(0,0,0,.13) inset, 0 -1px 0 0 rgba(0,0,0,.17) inset, 0 1px 0 0 rgba(204,204,204,.5) inset',
				'--elevation-2':
					'0 3px 1px -1px rgba(26,26,26,.07), 1px 0 0 0 rgba(0,0,0,.13) inset, -1px 0 0 0 rgba(0,0,0,.13) inset, 0 -1px 0 0 rgba(0,0,0,.17) inset, 0 1px 0 0 rgba(204,204,204,.5) inset',
				'--elevation-3':
					'0 8px 24px -8px rgba(0,0,0,.28), 0 8px 16px -4px rgba(0,0,0,.05), 0 3px 6px 0 rgba(0,0,0,.05), 0 2px 4px 0 rgba(0,0,0,.05), 0 1px 2px 0 rgba(0,0,0,.05)',
				'--elevation-4': '0 12px 20px -8px rgba(26,26,26,.24), 0 4px 6px -2px rgba(26,26,26,.08)',
				'--elevation-5':
					'0 20px 32px -12px rgba(0,0,0,.2), 0 10px 16px -6px rgba(0,0,0,.08), 0 3px 6px 0 rgba(0,0,0,.08), 0 2px 4px 0 rgba(0,0,0,.08), 0 1px 2px 0 rgba(0,0,0,.05)',
				'--raised-border': '0 solid transparent'
			}
		},
		dark: {
			...shopifyScales,
			// The admin's page is Polaris `bg` (#1a1a1a) with #303030 cards on it, the shell a
			// step darker: a #303030 page reads as one flat grey slab.
			colors: {
				surface: '#1a1a1a',
				surfaceCanvas: '#0f0f0f',
				surfaceRaised: '#303030',
				surfaceFloating: '#303030',
				surfaceRecessed: '#262626',
				neutral: {
					base: '#e3e3e3',
					light: '#ebebeb',
					lighter: '#f3f3f3',
					dark: '#b5b5b5',
					muted: '#4a4a4a',
					contrast: '#303030',
					readable: '#e3e3e3',
					mutedReadable: '#b5b5b5'
				},
				primary: {
					base: '#008060',
					dark: '#006e52',
					light: '#29a37a',
					lighter: '#95bf47',
					muted: 'rgba(0,128,96,0.32)',
					contrast: '#ffffff',
					readable: '#4fc49a',
					mutedReadable: '#5fd4ae'
				},
				secondary: {
					base: '#303030',
					muted: '#3c3c3c',
					contrast: '#e3e3e3',
					readable: '#b5b5b5',
					mutedReadable: '#e3e3e3'
				},
				danger: {
					base: '#e22c38',
					muted: '#fed1d7',
					contrast: '#ffffff',
					readable: '#e22c38',
					mutedReadable: '#8e0b21'
				},
				success: {
					base: '#29845a',
					muted: '#affebf',
					contrast: '#ffffff',
					readable: '#2fb582',
					mutedReadable: '#014b40'
				},
				warning: {
					base: '#ffb800',
					muted: '#ffd6a4',
					contrast: '#251a00',
					readable: '#ffc94d',
					mutedReadable: '#5e4200'
				},
				info: {
					base: '#51c0ff',
					muted: '#d5ebff',
					contrast: '#0a1b2c',
					readable: '#91d0ff',
					mutedReadable: '#003a5a'
				},
				hoverOpacity: 0.08,
				pressedOpacity: 0.14,
				selectedOpacity: 0.12
			},
			focusColor: 'primary',
			selectedColor: 'primary',
			components: mergeComponents(shopifyComponents, {
				...shopifyDarkChrome,
				card: {
					ring: 'rgba(255,255,255,0.06)'
				},
				sidebar: {
					headerFill: '#0f0f0f',
					headerInk: '#e3e3e3',
					headerHeight: '3.75rem',
					labelInk: '#b5b5b5',
					activeFill: '#3a3a3a',
					activeShadow: 'inset 0 0 0 1px #4a4a4a, 0 1px 0 rgba(0,0,0,.4)',
					activeInk: '#e3e3e3'
				},
				chip: {
					neutralFill: 'rgba(255,255,255,0.11)'
				},
				text: {
					color: '#e3e3e3'
				},
				table: {
					rowBorder: '#4a4a4a',
					headerFill: '#3a3a3a',
					headerInk: '#b5b5b5'
				},
				button: {
					outlineShadow:
						'inset 0 0 0 1px rgba(204,204,204,.16), inset 0 1px 0 0 rgba(204,204,204,.16)',
					neutralFill: '#008060',
					neutralInk: '#ffffff',
					solidShadow:
						'0 0 0 1px rgba(255,255,255,.12) inset, 0 1px 0 0 rgba(255,255,255,.25) inset',
					solidImage:
						'linear-gradient(180deg, rgba(48,48,48,0) 63.53%, rgba(255,255,255,.12) 100%)',
					outlineFill: '#3a3a3a'
				},
				// The light #8a8a8a edge reads as white on #1a1a1a; #6b6b6b keeps 3:1 against the page.
				field: {
					border: '#6b6b6b',
					fill: '#262626',
					placeholder: '#8a8a8a'
				},
				checkbox: {
					border: '#6b6b6b'
				},
				switch: {
					thumb: '#ffffff',
					offFill: '#262626',
					offBorder: '#6b6b6b',
					offThumb: '#b5b5b5'
				}
			}),
			variables: {
				...shopifyType,
				// The green ring in the readable step: #008060 at half strength vanishes on #1a1a1a.
				'--color-focus': 'var(--color-primary-readable)',
				'--elevation-1':
					'1px 0 0 0 rgba(204,204,204,.08) inset, -1px 0 0 0 rgba(204,204,204,.08) inset, 0 -1px 0 0 rgba(204,204,204,.08) inset, 0 1px 0 0 rgba(204,204,204,.16) inset',
				'--raised-border': '0 solid transparent',
				'--elevation-2':
					'1px 0 0 0 rgba(204,204,204,.08) inset, -1px 0 0 0 rgba(204,204,204,.08) inset, 0 -1px 0 0 rgba(204,204,204,.08) inset, 0 1px 0 0 rgba(204,204,204,.16) inset',
				'--elevation-3-outline': 'rgba(255,255,255,.08)',
				'--elevation-3': '0 8px 16px -4px rgba(0,0,0,.5), 0 0 0 1px var(--elevation-3-outline)',
				'--elevation-4': '0 12px 20px -8px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08)',
				'--elevation-5': '0 20px 20px -8px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08)',
				'--elevation-tint-1': 'transparent',
				'--elevation-tint-2': 'transparent',
				'--elevation-tint-3': 'transparent',
				'--elevation-tint-4': 'transparent',
				'--elevation-tint-5': 'transparent'
			}
		}
	},
	vercel: {
		label: 'Vercel',
		description: 'Black and white, Geist, 1px rings, blue focus.',
		googleFonts: ['Geist', 'Geist Mono'],
		// Flat white columns split by hairlines, with room around every row.
		layout: {
			variant: 'admin',
			activityBar: false,
			size: 'normal',
			density: 'comfortable',
			activeVariant: 'soft'
		},
		light: {
			...vercelScales,
			colors: {
				surface: '#ffffff',
				surfaceCanvas: '#fafafa',
				surfaceRaised: '#ffffff',
				surfaceFloating: '#ffffff',
				surfaceRecessed: '#f2f2f2',
				neutral: {
					base: '#171717',
					light: '#383838',
					lighter: '#4d4d4d',
					dark: '#0a0a0a',
					muted: '#ebebeb',
					contrast: '#ffffff',
					readable: '#171717',
					mutedReadable: '#171717'
				},
				primary: {
					base: '#171717',
					light: '#383838',
					lighter: '#4d4d4d',
					dark: '#0a0a0a',
					muted: '#f2f2f2',
					contrast: '#ffffff',
					readable: '#171717',
					mutedReadable: '#171717'
				},
				secondary: {
					base: '#f2f2f2',
					muted: '#f2f2f2',
					contrast: '#171717',
					readable: '#4d4d4d',
					mutedReadable: '#171717'
				},
				danger: {
					base: '#da2f35',
					dark: '#ae292f',
					muted: '#ffebeb',
					contrast: '#f5f5f5',
					readable: '#cb2a2f',
					mutedReadable: '#cb2a2f'
				},
				success: {
					base: '#45a557',
					muted: '#ebfaeb',
					contrast: '#ffffff',
					readable: '#297a3a',
					mutedReadable: '#297a3a'
				},
				warning: {
					base: '#ff990a',
					dark: '#d27504',
					muted: '#fff4d6',
					contrast: '#0a0a0a',
					readable: '#a35200',
					mutedReadable: '#a35200'
				},
				info: {
					base: '#0072f5',
					muted: '#ebf5ff',
					contrast: '#ffffff',
					readable: '#0068d6',
					mutedReadable: '#0068d6'
				},
				hoverOpacity: 0.05,
				pressedOpacity: 0.08,
				selectedOpacity: 0.06
			},
			focusColor: 'info',
			components: mergeComponents(vercelComponents, {
				...vercelLightChrome,
				sidebar: {
					activeFill: '#ebebeb',
					activeInk: '#171717',
					itemInk: '#4d4d4d',
					labelInk: '#171717'
				},
				card: {
					ring: 'rgba(0,0,0,0.08)'
				},
				// Geist draws control edges as a ring outside the box.
				button: {
					outlineFill: '#ffffff',
					outlineBorder: 'transparent',
					outlineShadow: '0 0 0 1px #ebebeb'
				},
				text: {
					color: '#171717'
				},
				chip: {
					neutralFill: '#ebebeb'
				},
				switch: {
					offThumb: '#ffffff'
				},
				table: {
					rowBorder: 'transparent',
					headerInk: '#4d4d4d',
					cellInk: '#4d4d4d'
				},
				pagination: {
					currentFill: '#ebebeb',
					currentInk: '#171717',
					currentBorder: '#ebebeb'
				},
				field: {
					placeholder: '#8f8f8f',
					labelInk: '#4d4d4d'
				}
			}),
			variables: {
				...vercelType,
				'--elevation-1': '0 2px 2px rgba(0,0,0,0.04)',
				'--elevation-2': '0 0 0 1px rgba(0,0,0,0.08), 0px 1px 1px rgba(0,0,0,0.02)',
				'--raised-border': '0 solid transparent',
				'--elevation-3-outline': 'rgba(0,0,0,0.08)',
				'--elevation-3':
					'0 0 0 1px var(--elevation-3-outline), 0px 1px 1px rgba(0,0,0,0.02), 0px 4px 8px -4px rgba(0,0,0,0.04), 0px 16px 24px -8px rgba(0,0,0,0.06)',
				'--elevation-4':
					'0 0 0 1px rgba(0,0,0,0.08), 0px 2px 2px rgba(0,0,0,0.04), 0px 8px 16px -4px rgba(0,0,0,0.04)',
				'--elevation-5':
					'0 0 0 1px rgba(0,0,0,0.08), 0px 1px 1px rgba(0,0,0,0.02), 0px 8px 16px -4px rgba(0,0,0,0.04), 0px 24px 32px -8px rgba(0,0,0,0.06)'
			}
		},
		dark: {
			...vercelScales,
			colors: {
				surface: '#0a0a0a',
				surfaceCanvas: '#000000',
				surfaceRaised: '#0a0a0a',
				surfaceFloating: '#0a0a0a',
				surfaceRecessed: '#1a1a1a',
				neutral: {
					base: '#ededed',
					light: '#ffffff',
					lighter: '#ffffff',
					dark: '#a1a1a1',
					muted: '#2e2e2e',
					contrast: '#0a0a0a',
					readable: '#ededed',
					mutedReadable: '#ededed'
				},
				primary: {
					base: '#ededed',
					light: '#ffffff',
					lighter: '#ffffff',
					dark: '#cccccc',
					muted: '#1f1f1f',
					contrast: '#0a0a0a',
					readable: '#ededed',
					mutedReadable: '#ededed'
				},
				secondary: {
					base: '#1f1f1f',
					muted: '#1f1f1f',
					contrast: '#ededed',
					readable: '#a1a1a1',
					mutedReadable: '#ededed'
				},
				danger: {
					base: '#d93036',
					dark: '#ff6166',
					muted: '#3c1618',
					contrast: '#ffffff',
					readable: '#ff6166',
					mutedReadable: '#ff6166'
				},
				success: {
					base: '#45a557',
					muted: '#0f2e18',
					contrast: '#ffffff',
					readable: '#62c073',
					mutedReadable: '#62c073'
				},
				warning: {
					base: '#ff990a',
					dark: '#d27504',
					muted: '#331b00',
					contrast: '#0a0a0a',
					readable: '#f2a20d',
					mutedReadable: '#f2a20d'
				},
				info: {
					base: '#0072f5',
					muted: '#10233d',
					contrast: '#ffffff',
					readable: '#52a8ff',
					mutedReadable: '#52a8ff'
				},
				hoverOpacity: 0.07,
				pressedOpacity: 0.12,
				selectedOpacity: 0.12
			},
			focusColor: 'info',
			components: mergeComponents(vercelComponents, {
				...vercelDarkChrome,
				card: {
					ring: 'rgba(255,255,255,0.145)'
				},
				sidebar: {
					activeFill: '#1f1f1f',
					activeInk: '#ededed',
					itemInk: '#a1a1a1',
					labelInk: '#ededed'
				},
				button: {
					outlineFill: '#0a0a0a',
					outlineBorder: 'transparent',
					outlineShadow: '0 0 0 1px #2e2e2e'
				},
				text: {
					color: '#ededed'
				},
				chip: {
					neutralFill: '#2d2d2d'
				},
				switch: {
					offThumb: '#d8d8d8'
				},
				table: {
					rowBorder: 'transparent',
					headerBorder: '#1f1f1f',
					headerInk: '#a1a1a1',
					cellInk: '#a1a1a1'
				},
				pagination: {
					currentFill: '#1f1f1f',
					currentInk: '#ededed',
					currentBorder: '#1f1f1f'
				},
				field: {
					placeholder: '#8f8f8f',
					labelInk: '#a1a1a1'
				}
			}),
			variables: {
				...vercelType,
				'--elevation-1': '0 0 #0000',
				'--raised-border': '0 solid transparent',
				'--elevation-2': '0 0 0 1px rgba(255,255,255,0.145)',
				'--elevation-3-outline': 'rgba(255,255,255,0.145)',
				'--elevation-3':
					'0 0 0 1px var(--elevation-3-outline), 0px 1px 1px rgba(0,0,0,0.02), 0px 4px 8px -4px rgba(0,0,0,0.04), 0px 16px 24px -8px rgba(0,0,0,0.06)',
				'--elevation-4':
					'0 0 0 1px rgba(255,255,255,0.145), 0px 2px 2px rgba(0,0,0,0.04), 0px 8px 16px -4px rgba(0,0,0,0.04)',
				'--elevation-5':
					'0 0 0 1px rgba(255,255,255,0.145), 0px 1px 1px rgba(0,0,0,0.02), 0px 8px 16px -4px rgba(0,0,0,0.04), 0px 24px 32px -8px rgba(0,0,0,0.06)',
				'--elevation-tint-1': 'transparent',
				'--elevation-tint-2': 'transparent',
				'--elevation-tint-3': 'transparent',
				'--elevation-tint-4': 'transparent',
				'--elevation-tint-5': 'transparent'
			}
		}
	},
	cloudflare: {
		label: 'Cloudflare',
		description: 'Blue actions, orange brand touches, hairline rings, 8px corners.',
		googleFonts: [],
		// A product rail beside a bordered nav card, the page's header and footer cards on the canvas.
		layout: {
			variant: 'floating',
			activityBar: true,
			size: 'normal',
			density: 'normal',
			activeVariant: 'soft'
		},
		light: {
			...cloudflareScales,
			colors: {
				surface: '#ffffff',
				surfaceCanvas: '#fbfbfb',
				surfaceRaised: '#ffffff',
				surfaceFloating: '#ffffff',
				surfaceRecessed: '#f3f3f3',
				neutral: {
					base: '#171717',
					light: '#404040',
					lighter: '#737373',
					dark: '#0a0a0a',
					muted: 'rgba(10,10,10,0.1)',
					contrast: '#ffffff',
					readable: '#171717',
					mutedReadable: '#171717'
				},
				primary: {
					base: '#056dff',
					dark: '#1447e6',
					light: '#3c87ff',
					lighter: '#619eff',
					muted: '#dcebff',
					contrast: '#ffffff',
					readable: '#193cb8',
					mutedReadable: '#193cb8'
				},
				// The brand orange: Cloudflare's second colour, for the brand's touches (accents, badges,
				// highlights) next to the blue that carries every action.
				secondary: {
					base: '#f6821f',
					dark: '#d96a0b',
					light: '#fbad41',
					lighter: '#fdc77f',
					muted: '#fff1e3',
					contrast: '#ffffff',
					readable: '#b5520a',
					mutedReadable: '#9a4409'
				},
				danger: {
					base: '#fb2c36',
					muted: '#fff1f1',
					contrast: '#ffffff',
					readable: '#c10007',
					mutedReadable: '#c10007'
				},
				success: {
					base: '#009966',
					muted: '#e9fcef',
					contrast: '#ffffff',
					readable: '#006045',
					mutedReadable: '#006045'
				},
				warning: {
					base: '#fa8900',
					muted: 'rgba(255,230,150,0.2)',
					contrast: '#000000',
					readable: '#bd6500',
					mutedReadable: '#bd6500'
				},
				info: {
					base: '#00a6f4',
					muted: '#f0f6ff',
					contrast: '#000000',
					readable: '#193cb8',
					mutedReadable: '#193cb8'
				},
				hoverOpacity: 0.04,
				pressedOpacity: 0.08,
				selectedOpacity: 0.03
			},
			focusColor: 'primary',
			selectedColor: 'primary',
			components: mergeComponents(cloudflareComponents, {
				...cloudflareLightChrome,
				button: {
					solidShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.05)',
					solidImage: 'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0))',
					outlineShadow: '0 1px 2px 0 rgba(0,0,0,0.05)',
					neutralFill: '#056dff',
					neutralInk: '#ffffff',
					outlineFill: '#ffffff'
				},
				checkbox: {
					border: '#d4d4d4'
				},
				field: {
					placeholder: '#a1a1a1'
				},
				sidebar: {
					activeFill: '#f5f5f5',
					activeInk: '#171717'
				},
				text: {
					color: '#171717'
				},
				chip: {
					neutralFill: '#e5e5e5'
				},
				table: {
					rowBorder: '#ededed'
				},
				pagination: {
					currentFill: '#f5f5f5',
					currentInk: '#171717',
					currentBorder: '#f5f5f5'
				},
				switch: {
					fill: '#056dff',
					thumb: '#ffffff',
					offFill: '#e5e5e5',
					offBorder: '#d4d4d4'
				}
			}),
			variables: {
				...cloudflareType,
				'--elevation-1': '0 1px 2px 0 rgba(0,0,0,0.05)',
				'--elevation-3': '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)',
				'--elevation-4': '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
				'--elevation-5': '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
				'--elevation-2': '0 1px 2px 0 rgba(0,0,0,0.05)'
			}
		},
		dark: {
			...cloudflareScales,
			colors: {
				surface: '#0f0f0f',
				surfaceCanvas: '#030303',
				surfaceRaised: '#0f0f0f',
				surfaceFloating: '#171717',
				surfaceRecessed: '#0b0b0b',
				neutral: {
					base: '#f5f5f5',
					light: '#fafafa',
					lighter: '#ffffff',
					dark: '#a1a1a1',
					muted: '#333333',
					contrast: '#0a0a0a',
					readable: '#f5f5f5',
					mutedReadable: '#f5f5f5'
				},
				primary: {
					base: '#005beb',
					dark: '#1447e6',
					light: '#2b7aed',
					lighter: '#5c92ec',
					muted: '#13254d',
					contrast: '#ffffff',
					readable: '#50a2ff',
					mutedReadable: '#8ec5ff'
				},
				secondary: {
					base: '#f6821f',
					dark: '#d96a0b',
					light: '#fbad41',
					lighter: '#fdc77f',
					muted: '#3a2008',
					contrast: '#ffffff',
					readable: '#fbad41',
					mutedReadable: '#fdc77f'
				},
				danger: {
					base: '#e7000b',
					muted: '#2a0d0d',
					contrast: '#ffffff',
					readable: '#ff6467',
					mutedReadable: '#ffa2a2'
				},
				success: {
					base: '#00d492',
					muted: '#0e1f15',
					contrast: '#002c22',
					readable: '#00d492',
					mutedReadable: '#a4f4cf'
				},
				warning: {
					base: '#db6809',
					muted: 'rgba(87,49,0,0.37)',
					contrast: '#ffffff',
					readable: '#ff8904',
					mutedReadable: '#ff8904'
				},
				info: {
					base: '#00a6f4',
					muted: '#131a2b',
					contrast: '#000000',
					readable: '#50a2ff',
					mutedReadable: '#8ec5ff'
				},
				hoverOpacity: 0.1,
				pressedOpacity: 0.16,
				selectedOpacity: 0.14
			},
			focusColor: 'primary',
			selectedColor: 'primary',
			components: mergeComponents(cloudflareComponents, {
				...cloudflareDarkChrome,
				button: {
					solidShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.05)',
					outlineShadow: '0 1px 2px 0 rgba(0,0,0,0.05)',
					solidImage: 'linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0))',
					neutralFill: '#005deb',
					neutralInk: '#ffffff',
					outlineFill: '#0f0f0f',
					outlineBorder: '#333333'
				},
				checkbox: {
					border: '#404040'
				},
				field: {
					fill: '#171717',
					border: '#333333',
					placeholder: '#737373'
				},
				card: {
					ring: '#333333'
				},
				sidebar: {
					activeFill: '#262626',
					activeInk: '#f5f5f5'
				},
				table: {
					rowBorder: '#262626',
					headerFill: '#0f0f0f'
				},
				text: {
					color: '#f5f5f5'
				},
				chip: {
					neutralFill: '#262626'
				},
				pagination: {
					currentFill: '#262626',
					currentInk: '#f5f5f5',
					currentBorder: '#262626'
				},
				switch: {
					fill: '#045ede',
					thumb: '#fafafa',
					offFill: '#404040',
					offBorder: '#525252',
					offThumb: '#0f0f0f'
				}
			}),
			variables: {
				...cloudflareType,
				'--elevation-1': '0 1px 2px 0 rgba(0,0,0,0.05)',
				'--elevation-2': '0 1px 2px 0 rgba(0,0,0,0.05)',
				'--elevation-3': '0 4px 6px -1px rgba(0,0,0,0.3), 0 2px 4px -2px rgba(0,0,0,0.3)',
				'--elevation-4': '0 10px 15px -3px rgba(0,0,0,0.4), 0 4px 6px -4px rgba(0,0,0,0.4)',
				'--elevation-5': '0 10px 15px -3px rgba(0,0,0,0.5), 0 4px 6px -4px rgba(0,0,0,0.5)',
				'--elevation-tint-1': 'transparent',
				'--elevation-tint-2': 'transparent',
				'--elevation-tint-3': 'transparent',
				'--elevation-tint-4': 'transparent',
				'--elevation-tint-5': 'transparent'
			}
		}
	}
} as const satisfies Record<ThemeBrandPresetName, ThemeBrandPreset>;
