import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

const defaultAlert = cva({
	base: 'relative w-full rounded-[var(--alert-radius,var(--radius-lg))] border px-xl py-lg text-sm flex gap-lg items-start',
	variants: {
		hasIcon: {
			true: '',
			false: ''
		},
		color: {
			primary: 'bg-primary text-primary-contrast border-primary',
			secondary: 'bg-secondary text-secondary-contrast border-secondary',
			neutral: 'bg-neutral text-neutral-contrast border-neutral',
			danger: 'bg-danger text-danger-contrast border-danger',
			success: 'bg-success text-success-contrast border-success',
			warning: 'bg-warning text-warning-contrast border-warning',
			info: 'bg-info text-info-contrast border-info'
		},
		variant: {
			solid: 'bg-color text-color-contrast border-color',
			outline: 'bg-surface-raised border-neutral-muted text-neutral',
			// Opt-in tinted banner. Default chrome stays a hairline surface with a
			// colored icon — not a status wallpaper.
			soft: 'bg-[color:color-mix(in_oklab,var(--color-muted)_var(--alert-soft-strength,100%),var(--color-surface-raised))] text-color-muted-readable border-[color:var(--alert-soft-border,color-mix(in_oklab,var(--color)_20%,transparent))]'
		},
		size: {
			small: 'px-lg py-md text-xs',
			normal:
				'px-[var(--alert-padding-x,var(--space-xl))] py-[var(--alert-padding-y,var(--space-lg))] gap-[var(--alert-gap,var(--space-lg))] text-sm [font-size:var(--alert-text-size,var(--text-sm))] [line-height:var(--alert-line-height,var(--text-sm--line-height))]',
			large: 'px-xl py-xl text-base'
		},
		disabled: {
			true: 'opacity-50 cursor-not-allowed pointer-events-none',
			false: null
		},
		hasDescription: {
			true: '',
			false: ''
		},
		hasTitle: {
			true: '',
			false: ''
		}
	},
	defaultVariants: {
		hasIcon: false,
		color: 'neutral',
		variant: 'outline',
		size: 'normal',
		disabled: false
	},
	compoundVariants: [
		{
			hasDescription: false,
			hasTitle: true,
			hasIcon: true,
			class: 'items-center'
		}
	]
});

const defaultAlertPrefix = cva({
	base: 'shrink-0 [&>svg]:text-current',
	variants: {
		size: {
			small: '[&>svg]:size-icon-md ',
			normal: '[&>svg]:size-icon-lg ',
			large: '[&>svg]:size-icon-xl '
		},
		variant: {
			solid: '',
			outline: '[&>svg]:text-color-readable',
			soft: '[&>svg]:text-[color:var(--alert-soft-icon-ink,var(--color-readable))]'
		},
		// Nudge the icon to the first text line only in multi-line alerts. A title-only
		// alert centers its row (items-center), so no nudge — keeps icon/title/close level.
		hasDescription: {
			true: 'translate-y-0.5',
			false: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		variant: 'outline',
		hasDescription: false
	}
});

// Inline close button (top-right, aligned with the title). Subtle by default,
// tinting on hover — mirrors the toast's close affordance.
const defaultAlertClose = cva({
	base: 'state-layer shrink-0 -mr-xs flex items-center justify-center rounded-sm leading-none transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus/50',
	variants: {
		size: {
			small: 'size-5 [&>svg]:size-icon-sm',
			normal: 'size-6 [&>svg]:size-icon-md',
			large: 'size-7 [&>svg]:size-icon-lg'
		},
		variant: {
			solid: 'text-current/70 hover:text-current',
			outline: 'text-current/70 hover:text-current',
			soft: 'text-color-muted-readable/70 hover:text-color-muted-readable'
		}
	},
	defaultVariants: {
		size: 'normal',
		variant: 'outline'
	}
});

const defaultAlertTitle = cva({
	base: 'line-clamp-2 font-medium [font-weight:var(--title-weight,var(--font-weight-medium))]',
	variants: {
		size: {
			small: 'text-xs',
			normal:
				'text-sm [font-size:var(--alert-text-size,var(--text-sm))] [line-height:var(--alert-line-height,var(--text-sm--line-height))]',
			large: 'text-base'
		}
	},
	defaultVariants: {
		size: 'normal'
	}
});

const defaultAlertContent = cva({
	base: 'flex min-w-0 flex-1 flex-col gap-micro'
});

const defaultAlertDescription = cva({
	base: 'flex flex-col gap-xs text-sm [&_p]:leading-relaxed',
	variants: {
		size: {
			small: 'text-xs',
			normal:
				'text-sm [font-size:var(--alert-text-size,var(--text-sm))] [line-height:var(--alert-line-height,var(--text-sm--line-height))]',
			large: 'text-base'
		},
		variant: {
			solid: '',
			outline: 'text-neutral/70',
			soft: ''
		}
	},
	defaultVariants: {
		size: 'normal',
		variant: 'outline'
	}
});

export const alertTheme = {
	root: defaultAlert,
	prefix: defaultAlertPrefix,
	content: defaultAlertContent,
	title: defaultAlertTitle,
	description: defaultAlertDescription,
	close: defaultAlertClose
};

export type AlertTheme = typeof alertTheme;
export type AlertThemeProps = InferComponentTheme<AlertTheme>;
export const setAlertTheme = setComponentTheme<AlertTheme>('alert');
export const useAlertTheme = useComponentTheme<AlertTheme>('alert', alertTheme);
