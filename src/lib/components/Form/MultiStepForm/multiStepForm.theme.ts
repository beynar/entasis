import { setComponentTheme, useComponentTheme } from '$lib/utils/cva/index.js';
import { cva, type InferComponentTheme } from '$lib/utils/cva/index.js';

const defaultMultiStep = cva({
	base: 'relative flex min-w-0 flex-col',
	variants: {
		variant: {
			plain: 'gap-xl',
			sectioned: 'gap-xl',
			card: ''
		}
	},
	defaultVariants: {
		variant: 'plain'
	}
});

const defaultMultiStepHeader = cva({
	base: 'px-xl',
	variants: {
		variant: {
			plain: '',
			sectioned: '',
			card: 'border-b border-neutral-muted pb-xl'
		}
	},
	defaultVariants: {
		variant: 'plain'
	}
});

const defaultMultiStepContent = cva({
	base: 'min-w-0 px-xl'
});

const defaultSteps = cva({
	base: '@container/steps flex min-w-0 flex-wrap gap-sm'
});

const defaultStep = cva({
	base: 'flex min-w-0 max-w-full grow cursor-pointer flex-col items-center justify-center gap-xs rounded-md p-sm text-sm @sm/steps:h-control-md @sm/steps:flex-row @sm/steps:justify-start @sm/steps:gap-sm @sm/steps:py-0 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus/50 disabled:cursor-default disabled:text-neutral/45 aria-disabled:cursor-wait',
	variants: {
		state: {
			complete: 'state-layer text-neutral',
			current: 'cursor-default bg-color-muted text-color-muted-readable',
			upcoming: 'state-layer text-neutral/70'
		}
	}
});

const defaultStepMarker = cva({
	base: 'inline-flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums',
	variants: {
		state: {
			complete: 'bg-color-muted text-color-muted-readable',
			current: 'bg-color text-color-contrast',
			upcoming: 'border border-neutral-muted'
		}
	}
});

const defaultMultiStepFooter = cva({
	base: 'flex justify-between gap-md px-xl',
	variants: {
		variant: {
			plain: '',
			sectioned: '',
			card: 'border-t border-neutral-muted pt-xl'
		}
	},
	defaultVariants: {
		variant: 'plain'
	}
});

export const multiStepFormTheme = {
	root: defaultMultiStep,
	multiStepFormHeader: defaultMultiStepHeader,
	steps: defaultSteps,
	step: defaultStep,
	stepMarker: defaultStepMarker,
	multiStepFormContent: defaultMultiStepContent,
	multiStepFormFooter: defaultMultiStepFooter
};

export type MultiStepFormTheme = typeof multiStepFormTheme;
export type MultiStepFormThemeProps = InferComponentTheme<MultiStepFormTheme>;
export const setMultiStepFormTheme = setComponentTheme<MultiStepFormTheme>('multi-step-form');
export const useMultiStepFormTheme = useComponentTheme<MultiStepFormTheme>(
	'multi-step-form',
	multiStepFormTheme
);
