import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

// Three colours draw everything: `--file-format-color` paints the page, `--file-format-on-color`
// writes on a solid page, and `--file-format-ink` writes on a tinted or bordered one. The ink leans
// towards the page's own text colour, so it darkens in a light theme and lightens in a dark one.
//
// The formats' own colours are not roles: a PDF stays red whatever the brand. They share a depth,
// so that white is readable on each.
const defaultRoot = cva({
	base: '@container/file-format inline-block shrink-0 align-middle select-none [--file-format-on-color:white] [--file-format-ink:color-mix(in_oklab,var(--file-format-color)_70%,var(--color-neutral))]',
	variants: {
		size: {
			small: 'size-6',
			normal: 'size-10',
			large: 'size-16'
		},
		kind: {
			pdf: '[--file-format-color:oklch(0.57_0.2_25)]',
			document: '[--file-format-color:oklch(0.55_0.18_255)]',
			text: '[--file-format-color:oklch(0.52_0.03_255)]',
			spreadsheet: '[--file-format-color:oklch(0.52_0.13_150)]',
			presentation: '[--file-format-color:oklch(0.57_0.16_48)]',
			image: '[--file-format-color:oklch(0.55_0.2_305)]',
			video: '[--file-format-color:oklch(0.56_0.2_345)]',
			audio: '[--file-format-color:oklch(0.54_0.1_210)]',
			archive: '[--file-format-color:oklch(0.55_0.115_75)]',
			code: '[--file-format-color:oklch(0.53_0.2_280)]',
			data: '[--file-format-color:oklch(0.52_0.09_180)]',
			design: '[--file-format-color:oklch(0.57_0.19_5)]',
			font: '[--file-format-color:oklch(0.45_0.07_35)]',
			model: '[--file-format-color:oklch(0.52_0.12_235)]',
			book: '[--file-format-color:oklch(0.48_0.09_55)]',
			message: '[--file-format-color:oklch(0.54_0.14_245)]',
			app: '[--file-format-color:oklch(0.42_0.04_270)]',
			other: '[--file-format-color:oklch(0.52_0_0)]'
		},
		color: {
			primary:
				'[--file-format-color:var(--color-primary)] [--file-format-on-color:var(--color-primary-contrast)] [--file-format-ink:var(--color-primary-readable)]',
			secondary:
				'[--file-format-color:var(--color-secondary)] [--file-format-on-color:var(--color-secondary-contrast)] [--file-format-ink:var(--color-secondary-readable)]',
			danger:
				'[--file-format-color:var(--color-danger)] [--file-format-on-color:var(--color-danger-contrast)] [--file-format-ink:var(--color-danger-readable)]',
			success:
				'[--file-format-color:var(--color-success)] [--file-format-on-color:var(--color-success-contrast)] [--file-format-ink:var(--color-success-readable)]',
			warning:
				'[--file-format-color:var(--color-warning)] [--file-format-on-color:var(--color-warning-contrast)] [--file-format-ink:var(--color-warning-readable)]',
			info: '[--file-format-color:var(--color-info)] [--file-format-on-color:var(--color-info-contrast)] [--file-format-ink:var(--color-info-readable)]',
			neutral:
				'[--file-format-color:var(--color-neutral)] [--file-format-on-color:var(--color-neutral-contrast)] [--file-format-ink:var(--color-neutral-readable)]'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultPage = cva({
	base: '',
	variants: {
		variant: {
			solid: 'fill-(--file-format-color)',
			soft: 'fill-(--file-format-color)/18',
			outline: 'fill-surface-raised stroke-neutral/25 [stroke-width:1.25]'
		}
	},
	defaultVariants: { variant: 'solid' }
});

const defaultFold = cva({
	base: '',
	variants: {
		variant: {
			solid: 'fill-(--file-format-on-color)/40',
			soft: 'fill-(--file-format-color)/35',
			outline: 'fill-(--file-format-color)/20'
		}
	},
	defaultVariants: { variant: 'solid' }
});

const ink = {
	solid: 'text-(--file-format-on-color)',
	soft: 'text-(--file-format-ink)',
	outline: 'text-(--file-format-ink)'
};

// Placed by the component's own styles, which follow the width of the root.
const defaultGlyph = cva({
	base: '',
	variants: { variant: ink },
	defaultVariants: { variant: 'solid' }
});

const defaultFormat = cva({
	base: 'fill-current font-sans font-bold',
	variants: { variant: ink },
	defaultVariants: { variant: 'solid' }
});

export const fileFormatTheme = {
	root: defaultRoot,
	page: defaultPage,
	fold: defaultFold,
	glyph: defaultGlyph,
	format: defaultFormat
};

export type FileFormatTheme = typeof fileFormatTheme;
export type FileFormatThemeProps = InferComponentTheme<FileFormatTheme>;
export const setFileFormatTheme = setComponentTheme<FileFormatTheme>('file-format');
export const useFileFormatTheme = useComponentTheme<FileFormatTheme>(
	'file-format',
	fileFormatTheme
);
