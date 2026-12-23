/**
 * Component tokens: the part of a look the colour roles and scales cannot say, such as a pill
 * button next to 8px fields, a bevelled primary, a recessed table header or an opaque nav pill.
 * Every token is optional and compiles to one custom property the component reads with its
 * default as the fallback, so an unset token changes nothing.
 */
export type ThemeComponentTokens = {
	/** Shared outer width (padding included) and inline padding of the page and its chrome. */
	pageShell?: {
		maxWidth?: string;
		gutter?: string;
	};
	/** Text no component colours, and headings. */
	text?: {
		/** Body ink on `html`. */
		color?: string;
		/** Body size and line height on `body`. */
		size?: string;
		lineHeight?: string;
		/** Body weight on `html` (variable fonts read well at 450). */
		weight?: string;
		/** h1–h4 ink. */
		headingColor?: string;
		/** h1–h4 tracking, in em so it scales with each heading. */
		headingLetterSpacing?: string;
		/** Card and Alert title weight. */
		titleWeight?: string;
		/** `-webkit-font-smoothing` and `-moz-osx-font-smoothing`. */
		smoothing?: 'antialiased' | 'subpixel-antialiased';
	};
	button?: {
		radius?: string;
		/** Normal and small heights, apart from the field heights they share by default. */
		height?: string;
		heightSmall?: string;
		heightLarge?: string;
		textSize?: string;
		/** Horizontal padding at the normal and large sizes, and the large size's text and radius. */
		paddingX?: string;
		paddingXLarge?: string;
		/** Edge width (`0px` when bevels or rings draw the edge) and how far the fill reaches:
		 * `border-box` paints under the transparent edge, so the fill is the full control height. */
		borderWidth?: string;
		backgroundClip?: 'padding-box' | 'border-box';
		textSizeLarge?: string;
		radiusLarge?: string;
		/** The default solid button (neutral), painted apart from neutral text. */
		neutralFill?: string;
		neutralInk?: string;
		/** Box shadow and background image of every solid button: a bevel, a gloss. */
		solidShadow?: string;
		solidImage?: string;
		/** Opacity of a 1px inner ring in each solid button's own dark step (0%–100%), and the ring
		 * colour of the neutral one when `neutralFill` repaints it. */
		solidEdge?: string;
		neutralEdge?: string;
		outlineFill?: string;
		/** The neutral outline button's border colour. */
		outlineBorder?: string;
		outlineShadow?: string;
	};
	field?: {
		/** Label colour and size at the normal size. */
		labelInk?: string;
		labelSize?: string;
		/** Label weight (unset, the label inherits) and the space between label and control. */
		labelWeight?: string;
		labelGap?: string;
		border?: string;
		fill?: string;
		placeholder?: string;
		/** Text size of small fields and small buttons. */
		textSmall?: string;
	};
	select?: { fill?: string; border?: string; shadow?: string; radius?: string };
	checkbox?: {
		border?: string;
		radius?: string;
		/** Box size at the normal size, how far it sits from the row's start, and where the label starts. */
		size?: string;
		inset?: string;
		labelStart?: string;
		/** Space between the box edge and its check mark. */
		markInset?: string;
		/** Label size at the normal size. */
		labelSize?: string;
	};
	switch?: {
		fill?: string;
		thumb?: string;
		radius?: string;
		thumbRadius?: string;
		/** Track size at the normal size; the thumb follows the height. */
		width?: string;
		height?: string;
		/** The unchecked track and thumb, apart from the neutral tint. */
		offFill?: string;
		offBorder?: string;
		offThumb?: string;
		/** Space between the switch and its label at the normal size. */
		labelGap?: string;
	};
	alert?: {
		/** How much of the role's muted tint a soft alert keeps over the raised surface (0%–100%). */
		softStrength?: string;
		softBorder?: string;
		/** A soft alert's icon colour; `currentColor` matches the text. */
		softIconInk?: string;
		radius?: string;
		/** Text size and line height at the normal size. */
		textSize?: string;
		lineHeight?: string;
		/** Padding and icon-to-text gap at the normal size. */
		paddingX?: string;
		paddingY?: string;
		gap?: string;
	};
	chip?: {
		height?: string;
		paddingX?: string;
		/** `border-box` paints the fill under the transparent edge, so the fill is the full chip height. */
		backgroundClip?: 'padding-box' | 'border-box';
		/** How much of the role colour a soft chip mixes into its muted tint (0%–100%). */
		softTint?: string;
		radius?: string;
		textSize?: string;
		/** Outline chips: how much of the role's tint to fill with, how much ring to keep (0%–100%). */
		outlineFill?: string;
		outlineBorder?: string;
		/** The neutral tint, apart from the hairline colour. */
		neutralFill?: string;
		/** Absolute outline-chip colours, for looks whose badges ignore the role. */
		fill?: string;
		ink?: string;
		border?: string;
	};
	card?: {
		ring?: string;
		/** Space between header, content and footer at the normal density. */
		gap?: string;
	};
	stat?: { fill?: string };
	chart?: { fill?: string };
	/** The inset app shell's main panel. */
	panel?: { radius?: string };
	sidebar?: {
		fill?: string;
		itemHeight?: string;
		itemRadius?: string;
		itemInk?: string;
		activeFill?: string;
		activeInk?: string;
		activeShadow?: string;
		labelInk?: string;
		labelSize?: string;
		labelWeight?: string;
		/** The header section (the app switcher above the nav): its fill, ink and least height,
		 * to carry a top bar across the sidebar together with `shell.headerHeight`. */
		headerFill?: string;
		headerInk?: string;
		headerHeight?: string;
	};
	table?: {
		fill?: string;
		headerFill?: string;
		headerInk?: string;
		headerSize?: string;
		headerWeight?: string;
		/** The line under the header row. */
		headerBorder?: string;
		cellInk?: string;
		/** Header and body cell padding at the normal density. */
		cellPaddingX?: string;
		cellPaddingY?: string;
		rowBorder?: string;
		/** Corner radius of the header band and of a row's hover and selection tint. */
		radius?: string;
	};
	pagination?: {
		radius?: string;
		currentFill?: string;
		currentInk?: string;
		currentBorder?: string;
	};
	/**
	 * The app shell's page header (`AppShell`, `PageShell`): a dark top bar, a borderless one.
	 * The header paints none of the `nav*` tokens itself: they are for the nav an app puts in it,
	 * read as `--shell-nav-ink`, `--shell-nav-active-fill` and `--shell-nav-active-ink`.
	 */
	shell?: {
		headerFill?: string;
		/** The colour the header's content inherits. */
		headerInk?: string;
		/** The line under the header (`transparent` for none). */
		headerBorder?: string;
		/** The header's least height, its content centred in it. */
		headerHeight?: string;
		/** Header nav links, and the current one. */
		navInk?: string;
		navActiveFill?: string;
		navActiveInk?: string;
	};
	/** `Tabs` and `Tabbar`, the underline variant. */
	tabs?: {
		/** Tab label ink, and the active tab's. */
		ink?: string;
		activeInk?: string;
		weight?: string;
		activeWeight?: string;
		/** The tab's own fill when active, for looks whose current tab is a filled button. */
		activeFill?: string;
		/** A ring or bevel on the active tab, drawn with its fill. */
		activeShadow?: string;
		radius?: string;
		/** The sliding underline's colour (`transparent` hides it) and thickness. */
		indicatorFill?: string;
		indicatorSize?: string;
		/** The line under the whole row (`transparent` for none). */
		baseline?: string;
		/** Space between tabs. */
		gap?: string;
	};
	segmentedControl?: {
		/** The track. */
		fill?: string;
		radius?: string;
		/** Unselected segment ink. */
		ink?: string;
		/** The selected segment's sliding fill, its ink and its shadow. */
		indicatorFill?: string;
		indicatorInk?: string;
		indicatorShadow?: string;
	};
	/** Every floating panel: Popover, Menu, Select and Combobox lists. */
	popover?: {
		fill?: string;
		radius?: string;
	};
};

type Group = keyof ThemeComponentTokens;

// Each token's custom property. The components read these names, so they stay stable.
const componentVariableNames: {
	[G in Group]-?: Record<keyof NonNullable<ThemeComponentTokens[G]>, string>;
} = {
	pageShell: { maxWidth: '--page-shell-max-width', gutter: '--page-shell-gutter' },
	text: {
		color: '--body-color',
		size: '--body-font-size',
		lineHeight: '--body-line-height',
		weight: '--font-weight-body',
		headingColor: '--heading-color',
		headingLetterSpacing: '--heading-letter-spacing',
		titleWeight: '--title-weight',
		smoothing: '--font-smoothing'
	},
	button: {
		radius: '--button-radius',
		height: '--button-height',
		heightSmall: '--button-height-sm',
		heightLarge: '--button-height-lg',
		paddingX: '--button-padding-x',
		paddingXLarge: '--button-padding-x-lg',
		borderWidth: '--button-border-width',
		backgroundClip: '--button-background-clip',
		textSizeLarge: '--button-text-size-lg',
		radiusLarge: '--button-radius-lg',
		textSize: '--button-text-size',
		neutralFill: '--button-neutral-fill',
		neutralInk: '--button-neutral-ink',
		solidShadow: '--button-solid-shadow',
		solidImage: '--button-solid-image',
		solidEdge: '--button-solid-edge',
		neutralEdge: '--button-neutral-edge',
		outlineFill: '--button-outline-fill',
		outlineBorder: '--button-outline-border',
		outlineShadow: '--button-outline-shadow'
	},
	field: {
		labelInk: '--field-label-ink',
		labelSize: '--field-label-size',
		labelWeight: '--field-label-weight',
		labelGap: '--field-label-gap',
		border: '--field-border',
		fill: '--field-fill',
		placeholder: '--field-placeholder',
		textSmall: '--control-text-sm'
	},
	select: {
		fill: '--select-fill',
		border: '--select-border',
		shadow: '--select-shadow',
		radius: '--select-radius'
	},
	checkbox: {
		border: '--checkbox-border',
		radius: '--checkbox-radius',
		size: '--checkbox-size',
		inset: '--checkbox-inset',
		labelStart: '--checkbox-label-start',
		markInset: '--checkbox-mark-inset',
		labelSize: '--checkbox-label-size'
	},
	switch: {
		fill: '--switch-fill',
		thumb: '--switch-thumb',
		radius: '--switch-radius',
		thumbRadius: '--switch-thumb-radius',
		width: '--switch-width',
		height: '--switch-height',
		offFill: '--switch-off-fill',
		offBorder: '--switch-off-border',
		offThumb: '--switch-off-thumb',
		labelGap: '--switch-label-gap'
	},
	alert: {
		softStrength: '--alert-soft-strength',
		softBorder: '--alert-soft-border',
		softIconInk: '--alert-soft-icon-ink',
		radius: '--alert-radius',
		textSize: '--alert-text-size',
		lineHeight: '--alert-line-height',
		paddingX: '--alert-padding-x',
		paddingY: '--alert-padding-y',
		gap: '--alert-gap'
	},
	chip: {
		height: '--chip-height',
		paddingX: '--chip-padding-x',
		backgroundClip: '--chip-background-clip',
		softTint: '--chip-soft-tint',
		radius: '--chip-radius',
		textSize: '--chip-text-size',
		outlineFill: '--chip-outline-fill',
		outlineBorder: '--chip-outline-border',
		neutralFill: '--chip-neutral-fill',
		fill: '--chip-fill',
		ink: '--chip-ink',
		border: '--chip-border'
	},
	card: { ring: '--card-ring', gap: '--card-gap' },
	stat: { fill: '--stat-fill' },
	chart: { fill: '--chart-fill' },
	panel: { radius: '--panel-radius' },
	sidebar: {
		fill: '--sidebar-fill',
		itemHeight: '--sidebar-item-height',
		itemRadius: '--sidebar-item-radius',
		itemInk: '--sidebar-item-ink',
		activeFill: '--sidebar-active-fill',
		activeInk: '--sidebar-active-ink',
		activeShadow: '--sidebar-active-shadow',
		labelInk: '--sidebar-label-ink',
		labelSize: '--sidebar-label-size',
		labelWeight: '--sidebar-label-weight',
		headerFill: '--sidebar-header-fill',
		headerInk: '--sidebar-header-ink',
		headerHeight: '--sidebar-header-height'
	},
	table: {
		fill: '--table-fill',
		headerFill: '--table-header-fill',
		headerInk: '--table-header-ink',
		headerSize: '--table-header-size',
		headerWeight: '--table-header-weight',
		headerBorder: '--table-header-border',
		cellInk: '--table-cell-ink',
		cellPaddingX: '--table-cell-padding-x',
		cellPaddingY: '--table-cell-padding-y',
		rowBorder: '--table-row-border',
		radius: '--table-radius'
	},
	pagination: {
		radius: '--pagination-radius',
		currentFill: '--pagination-current-fill',
		currentInk: '--pagination-current-ink',
		currentBorder: '--pagination-current-border'
	},
	shell: {
		headerFill: '--shell-header-fill',
		headerInk: '--shell-header-ink',
		headerBorder: '--shell-header-border',
		headerHeight: '--shell-header-height',
		navInk: '--shell-nav-ink',
		navActiveFill: '--shell-nav-active-fill',
		navActiveInk: '--shell-nav-active-ink'
	},
	tabs: {
		ink: '--tabs-ink',
		activeInk: '--tabs-active-ink',
		weight: '--tabs-weight',
		activeWeight: '--tabs-active-weight',
		activeFill: '--tabs-active-fill',
		activeShadow: '--tabs-active-shadow',
		radius: '--tabs-radius',
		indicatorFill: '--tabs-indicator-fill',
		indicatorSize: '--tabs-indicator-size',
		baseline: '--tabs-baseline',
		gap: '--tabs-gap'
	},
	segmentedControl: {
		fill: '--segmented-fill',
		radius: '--segmented-radius',
		ink: '--segmented-ink',
		indicatorFill: '--segmented-indicator-fill',
		indicatorInk: '--segmented-indicator-ink',
		indicatorShadow: '--segmented-indicator-shadow'
	},
	popover: {
		fill: '--popover-fill',
		radius: '--popover-radius'
	}
};

/** Every component token as `group.token` with its custom property, for docs and tests. */
export const componentTokenVariables = Object.fromEntries(
	Object.entries(componentVariableNames).flatMap(([group, tokens]) =>
		Object.entries(tokens).map(([token, variable]) => [`${group}.${token}`, variable])
	)
) as Record<string, string>;

/**
 * The corner tokens a scoped radius replaces: those of controls and surfaces, whose default follows
 * the radius scale. A Chip and a Switch are pills of their own and keep the theme's.
 */
export const scopedRadiusVariables = Object.entries(componentTokenVariables)
	.filter(([token]) => /radius/i.test(token) && !/^(chip|switch)\./.test(token))
	.map(([, variable]) => variable);

/** The custom properties a `components` token block writes; an unknown group or token throws. */
export const componentTokensToVariables = (components: ThemeComponentTokens) => {
	const variables: Record<string, string> = {};
	for (const [group, tokens] of Object.entries(components)) {
		const names = componentVariableNames[group as Group] as Record<string, string> | undefined;
		if (!names) throw new Error(`Unknown components group "${group}".`);
		for (const [token, value] of Object.entries(tokens ?? {})) {
			if (value === undefined) continue;
			const name = names[token];
			if (!name) throw new Error(`Unknown component token "${group}.${token}".`);
			variables[name] = String(value);
			// Firefox on macOS reads its own property; grayscale is its antialiased.
			if (name === '--font-smoothing') {
				variables['--font-smoothing-moz'] = value === 'antialiased' ? 'grayscale' : 'auto';
			}
		}
	}
	return variables;
};
