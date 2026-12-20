import { createContext } from 'svelte';
import type { Density } from 'entasis/types';
import { arrowControl, arrowProp, type ArrowChoice } from './components/popover/arrowControl.js';
import type {
	ThemeDesignTokenMap,
	ThemeDesignTokens,
	ThemeElevation,
	ThemeSpacingScale,
	TypeScalePreset
} from '$lib/components/Theme/theme.designTokens.js';
import {
	defaultThemeSpacingScale,
	isThemeDensity
} from '$lib/components/Theme/theme.designTokens.js';
import { spacingValues, type SpacingStep } from '$lib/tailwind/spacing.js';
import {
	themePresetNames,
	themePresets,
	type ThemePresetName,
	type ThemePresetTokens
} from '$lib/components/Theme/theme.presets.js';
import {
	themeBrandPresetNames,
	themeBrandPresets,
	type ThemeBrandPresetName
} from '$lib/components/Theme/theme.brandPresets.js';
import {
	defaultMotionTokens,
	motionDurationSteps,
	motionShapeTokens,
	presetFactor,
	radiusFactors,
	spacingFactors,
	type DeepPartial,
	type MotionEasingTokens,
	type MotionShapeToken,
	type MotionTokens
} from '$lib/tailwind/scales.js';
import {
	runtimeColorPaletteNames,
	runtimeColorPaletteStyle,
	type RuntimeColorPaletteName
} from './playground/runtimeColorPalettes.js';

type RuntimeThemePreset = ThemePresetTokens & {
	label: string;
	description: string;
	palette: RuntimeColorPaletteName;
};

export const runtimeThemePresetNames = themePresetNames;
export type RuntimeThemePresetName = ThemePresetName;

/** Docs-only colour pairing for each shipped preset (colours are not part of a preset). */
const presetPalettes: Record<ThemePresetName, RuntimeColorPaletteName> = {
	dense: 'graphite',
	compact: 'violet',
	balanced: 'default',
	comfortable: 'emerald',
	spacious: 'amber',
	sharp: 'cyan',
	rounded: 'rose',
	display: 'plum',
	editorial: 'graphite',
	glass: 'cyan',
	terminal: 'emerald'
};

// The playground starts from the presets the library ships (`entasis/theme`), so the docs
// can never drift from what an app gets.
export const runtimeThemePresets = Object.fromEntries(
	themePresetNames.map((name) => [
		name,
		{
			...themePresets[name].tokens,
			label: themePresets[name].label,
			description: themePresets[name].description,
			palette: presetPalettes[name]
		}
	])
) as Record<RuntimeThemePresetName, RuntimeThemePreset>;

/**
 * Easing kits for the motion control. Each one re-points the four easing roles at a
 * different family, so a single picker retunes every component that resolves the roles.
 */
export const runtimeMotionEasingPresets = {
	standard: {
		label: 'Standard',
		description: 'Library defaults.',
		easing: defaultMotionTokens.easing
	},
	gentle: {
		label: 'Gentle',
		description: 'Softer acceleration, no overshoot.',
		easing: { standard: 'sineInOut', enter: 'sineOut', exit: 'sineIn', emphasized: 'quadOut' }
	},
	snappy: {
		label: 'Snappy',
		description: 'Fast start, long settle.',
		easing: { standard: 'quintInOut', enter: 'expoOut', exit: 'expoIn', emphasized: 'circOut' }
	},
	playful: {
		label: 'Playful',
		description: 'Overshoots on the way in.',
		easing: { standard: 'backInOut', enter: 'backOut', exit: 'backIn', emphasized: 'backOut' }
	},
	linear: {
		label: 'Linear',
		description: 'No easing at all.',
		easing: { standard: 'linear', enter: 'linear', exit: 'linear', emphasized: 'linear' }
	}
} as const satisfies Record<
	string,
	{ label: string; description: string; easing: MotionEasingTokens }
>;

export type RuntimeMotionEasingPresetName = keyof typeof runtimeMotionEasingPresets;

export const runtimeMotionEasingPresetNames = Object.keys(
	runtimeMotionEasingPresets
) as RuntimeMotionEasingPresetName[];

/**
 * Presets may name a scale step (`radius: 'subtile'`) while the playground sliders drive
 * plain multipliers, so both sides are compared and applied as resolved factors.
 */
const presetSpacingFactor = (preset: RuntimeThemePreset) =>
	presetFactor(preset.spacing ?? 1, spacingFactors, 'spacing');

const presetRadiusFactor = (preset: RuntimeThemePreset) =>
	presetFactor(preset.radius ?? 1, radiusFactors, 'radius');

/** The scales a brand preset sets, read the way the sliders hold them. */
const brandScales = (name: ThemeBrandPresetName) => {
	const light: ThemeDesignTokens = themeBrandPresets[name].light;
	return {
		densityOverride: light.defaultDensity ?? 'auto',
		spacing: presetFactor(light.spacing ?? 1, spacingFactors, 'spacing'),
		radius: presetFactor(light.radius ?? 1, radiusFactors, 'radius'),
		typeScale: (typeof light.typeScale === 'string'
			? light.typeScale
			: 'default') as TypeScalePreset,
		elevation: light.elevation ?? 'normal',
		raisedWithBorder: light.raisedWithBorder ?? true
	};
};

class RuntimeThemePlayground {
	densityOverride = $state<Density | 'auto'>('auto');
	spacing = $state(1);
	spacingScaleValues = $state<number[]>(Object.values(defaultThemeSpacingScale));
	radius = $state(1);
	typeScale = $state<TypeScalePreset>('default');
	elevation = $state<ThemeElevation>('normal');
	raisedWithBorder = $state(true);
	/** How far drawer dialogs stand off the screen edge; presets leave it at the library default. */
	drawerInset = $state<SpacingStep | 'none'>('layout-md');
	popoverArrow = $state<ArrowChoice>('auto');
	get popover() {
		const arrow = arrowProp(this.popoverArrow);
		return arrow === undefined ? undefined : { arrow };
	}
	palette = $state<RuntimeColorPaletteName>('default');
	/** The brand look (colours, fonts, exact sizes) under the sliders; null for the engine's own. */
	brand = $state<ThemeBrandPresetName | null>(null);
	/** Multiplier applied to every duration step, so the whole scale speeds up together. */
	motionSpeed = $state(1);
	motionEasing = $state<RuntimeMotionEasingPresetName>('standard');
	/** The shape tokens: exit share, press scale, surface scale, switch stretch. */
	motionShape = $state<Record<MotionShapeToken, number>>(defaultMotionShape());

	/** The brand preset the levers still match, untouched since it was applied. */
	get selectedBrand() {
		if (!this.brand) return undefined;
		const scales = brandScales(this.brand);
		return scales.densityOverride === this.densityOverride &&
			scales.spacing === this.spacing &&
			this.hasDefaultSpacingScale &&
			scales.radius === this.radius &&
			scales.typeScale === this.typeScale &&
			scales.elevation === this.elevation &&
			scales.raisedWithBorder === this.raisedWithBorder &&
			this.drawerInset === 'layout-md' &&
			this.popoverArrow === 'auto' &&
			this.hasDefaultMotion
			? this.brand
			: undefined;
	}

	get selectedPreset() {
		if (this.brand) return undefined;
		return runtimeThemePresetNames.find((presetName) => {
			const preset = runtimeThemePresets[presetName];
			return (
				(preset.defaultDensity ?? 'auto') === this.densityOverride &&
				presetSpacingFactor(preset) === this.spacing &&
				this.hasDefaultSpacingScale &&
				presetRadiusFactor(preset) === this.radius &&
				preset.typeScale === this.typeScale &&
				preset.elevation === this.elevation &&
				preset.raisedWithBorder === this.raisedWithBorder &&
				this.drawerInset === 'layout-md' &&
				this.popoverArrow === 'auto' &&
				preset.palette === this.palette &&
				this.hasDefaultMotion
			);
		});
	}

	get colorStyle() {
		return runtimeColorPaletteStyle(this.palette);
	}

	get spacingScale(): ThemeSpacingScale {
		const [xs, sm, md, lg, xl] = this.spacingScaleValues;
		return {
			xs: xs ?? defaultThemeSpacingScale.xs,
			sm: sm ?? defaultThemeSpacingScale.sm,
			md: md ?? defaultThemeSpacingScale.md,
			lg: lg ?? defaultThemeSpacingScale.lg,
			xl: xl ?? defaultThemeSpacingScale.xl
		};
	}

	get resolvedSpacingScale() {
		return Object.fromEntries(
			Object.entries(this.spacingScale).map(([step, multiplier]) => [
				step,
				`${Number((4 * this.spacing * multiplier).toFixed(1))}px`
			])
		) as Record<keyof ThemeSpacingScale, string>;
	}

	/** The motion scale the sliders produce: every duration step scaled, roles re-pointed. */
	get motion(): DeepPartial<MotionTokens> {
		return {
			duration: Object.fromEntries(
				motionDurationSteps.map((step) => [
					step,
					Math.round(defaultMotionTokens.duration[step] * this.motionSpeed)
				])
			) as MotionTokens['duration'],
			easing: runtimeMotionEasingPresets[this.motionEasing].easing,
			...this.motionShape
		};
	}

	get hasDefaultMotion() {
		return (
			this.motionSpeed === 1 &&
			this.motionEasing === 'standard' &&
			motionShapeTokens.every((token) => this.motionShape[token] === defaultMotionTokens[token])
		);
	}

	get hasDefaultSpacingScale() {
		return Object.values(defaultThemeSpacingScale).every(
			(multiplier, index) => this.spacingScaleValues[index] === multiplier
		);
	}

	get designTokens(): ThemeDesignTokenMap<readonly ['light', 'dark']> {
		const tokens = {
			...(this.densityOverride === 'auto' ? {} : { defaultDensity: this.densityOverride }),
			spacing: this.spacing,
			spacingScale: this.spacingScale,
			radius: this.radius,
			typeScale: this.typeScale,
			elevation: this.elevation,
			motion: this.motion,
			raisedWithBorder: this.raisedWithBorder,
			drawerInset: this.drawerInset
		} satisfies ThemeDesignTokens;

		if (!this.brand) return { light: tokens, dark: tokens };
		// The brand's colours, fonts and exact variables, under whatever the sliders now say.
		const brand = themeBrandPresets[this.brand];
		return {
			light: { ...brand.light, ...tokens },
			dark: { ...brand.dark, ...tokens }
		};
	}

	applyBrand(name: ThemeBrandPresetName) {
		this.applyPreset('balanced');
		Object.assign(this, brandScales(name));
		this.palette = 'default';
		this.brand = name;
	}

	applyPreset(presetName: RuntimeThemePresetName) {
		const preset = runtimeThemePresets[presetName];
		this.brand = null;
		this.densityOverride = preset.defaultDensity ?? 'auto';
		this.spacing = presetSpacingFactor(preset);
		this.spacingScaleValues = Object.values(defaultThemeSpacingScale);
		this.radius = presetRadiusFactor(preset);
		this.typeScale = preset.typeScale;
		this.elevation = preset.elevation;
		this.raisedWithBorder = preset.raisedWithBorder;
		this.drawerInset = 'layout-md';
		this.popoverArrow = 'auto';
		this.palette = preset.palette;
		this.motionSpeed = 1;
		this.motionEasing = 'standard';
		this.motionShape = defaultMotionShape();
	}

	reset() {
		this.applyPreset('balanced');
	}

	/** Plain snapshot of every lever, for persistence across reloads. */
	get snapshot(): RuntimeThemePlaygroundSnapshot {
		return {
			densityOverride: this.densityOverride,
			spacing: this.spacing,
			spacingScaleValues: [...this.spacingScaleValues],
			radius: this.radius,
			typeScale: this.typeScale,
			elevation: this.elevation,
			raisedWithBorder: this.raisedWithBorder,
			drawerInset: this.drawerInset,
			popoverArrow: this.popoverArrow,
			palette: this.palette,
			brand: this.brand,
			motionSpeed: this.motionSpeed,
			motionEasing: this.motionEasing,
			motionShape: { ...this.motionShape }
		};
	}

	restore(snapshot: Partial<RuntimeThemePlaygroundSnapshot>) {
		if (snapshot.densityOverride === 'auto' || isThemeDensity(snapshot.densityOverride)) {
			this.densityOverride = snapshot.densityOverride;
		}
		if (typeof snapshot.spacing === 'number') this.spacing = snapshot.spacing;
		if (Array.isArray(snapshot.spacingScaleValues)) {
			this.spacingScaleValues = snapshot.spacingScaleValues.filter((v) => typeof v === 'number');
		}
		if (typeof snapshot.radius === 'number') this.radius = snapshot.radius;
		if (snapshot.typeScale) this.typeScale = snapshot.typeScale;
		if (snapshot.elevation) this.elevation = snapshot.elevation;
		if (typeof snapshot.raisedWithBorder === 'boolean')
			this.raisedWithBorder = snapshot.raisedWithBorder;
		if (
			snapshot.drawerInset &&
			(snapshot.drawerInset === 'none' || snapshot.drawerInset in spacingValues)
		)
			this.drawerInset = snapshot.drawerInset;
		if (snapshot.popoverArrow && arrowControl.options.includes(snapshot.popoverArrow))
			this.popoverArrow = snapshot.popoverArrow;
		if (
			snapshot.palette &&
			(runtimeColorPaletteNames as readonly string[]).includes(snapshot.palette)
		) {
			this.palette = snapshot.palette;
		}
		if (
			snapshot.brand === null ||
			(typeof snapshot.brand === 'string' &&
				(themeBrandPresetNames as readonly string[]).includes(snapshot.brand))
		) {
			this.brand = snapshot.brand;
		}
		if (typeof snapshot.motionSpeed === 'number') this.motionSpeed = snapshot.motionSpeed;
		if (snapshot.motionEasing && snapshot.motionEasing in runtimeMotionEasingPresets) {
			this.motionEasing = snapshot.motionEasing;
		}
		const shape = snapshot.motionShape;
		if (shape && typeof shape === 'object') {
			for (const token of motionShapeTokens) {
				const value = shape[token];
				if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
					this.motionShape[token] = value;
				}
			}
		}
	}
}

/** Cookie carrying the footer playground levers, so SSR paints the chosen tokens first. */
export const PLAYGROUND_COOKIE = 'entasis-docs-playground';

export type RuntimeThemePlaygroundSnapshot = {
	densityOverride: Density | 'auto';
	spacing: number;
	spacingScaleValues: number[];
	radius: number;
	typeScale: TypeScalePreset;
	elevation: ThemeElevation;
	raisedWithBorder: boolean;
	drawerInset: SpacingStep | 'none';
	popoverArrow: ArrowChoice;
	palette: RuntimeColorPaletteName;
	brand?: ThemeBrandPresetName | null;
	motionSpeed: number;
	motionEasing: RuntimeMotionEasingPresetName;
	motionShape?: Partial<Record<MotionShapeToken, number>>;
};

function defaultMotionShape(): Record<MotionShapeToken, number> {
	return Object.fromEntries(
		motionShapeTokens.map((token) => [token, defaultMotionTokens[token]])
	) as Record<MotionShapeToken, number>;
}

const [useRuntimeThemePlayground, setRuntimeThemePlayground] =
	createContext<RuntimeThemePlayground>();

export { useRuntimeThemePlayground };

export const createRuntimeThemePlayground = () =>
	setRuntimeThemePlayground(new RuntimeThemePlayground());
