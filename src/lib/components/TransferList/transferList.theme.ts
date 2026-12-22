import {
	cva,
	setComponentTheme,
	type InferComponentTheme,
	useComponentTheme
} from '$lib/utils/cva/index.js';
import { selectedSoft, selectedSolid } from '../Theme/theme.recipes.js';
export const transferListTheme = {
	root: cva({ base: '@container/transfer w-full min-w-0' }),
	layout: cva({
		base: 'relative grid grid-cols-1 items-stretch @min-[28rem]/transfer:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]',
		variants: { density: { compact: 'gap-sm', normal: 'gap-md', comfortable: 'gap-lg' } }
	}),
	panel: cva({
		base: 'flex min-w-0 flex-col rounded-md transition-shadow',
		variants: {
			variant: { outline: 'ring-1 ring-neutral-muted', soft: 'bg-neutral-muted/60' },
			density: { compact: 'p-xs gap-xs', normal: 'p-sm gap-sm', comfortable: 'p-md gap-md' },
			target: { true: 'ring-2 ring-focus bg-neutral-muted' }
		}
	}),
	header: cva({ base: 'flex items-center justify-between gap-sm px-xs text-sm font-medium' }),
	search: cva({
		base: 'w-full rounded-md text-sm px-md bg-surface-raised ring-1 ring-neutral-muted outline-none focus-visible:ring-2 focus-visible:ring-focus/50',
		variants: { size: { small: 'h-control-sm', normal: 'h-control-md', large: 'h-control-lg' } }
	}),
	list: cva({
		base: 'scrollbar flex h-[var(--transfer-list-height,14rem)] flex-col gap-xs overflow-auto overscroll-contain p-xs @max-[28rem]/transfer:h-[var(--transfer-list-height,10rem)]'
	}),
	option: cva({
		base: 'relative flex min-w-0 w-full shrink-0 items-center gap-sm rounded-md px-sm text-start outline-none transition-colors select-none focus-visible:ring-2 focus-visible:ring-focus/50 disabled:opacity-50 disabled:cursor-not-allowed state-layer data-[dragging]:opacity-50',
		variants: {
			size: {
				small: 'text-xs min-h-control-sm',
				normal: 'text-sm min-h-control-md',
				large: 'text-sm min-h-control-lg'
			},
			density: { compact: 'py-xs', normal: 'py-sm', comfortable: 'py-md' },
			checked: { true: selectedSoft },
			draggable: { true: 'cursor-grab' }
		}
	}),
	check: cva({
		base: 'size-4 shrink-0 rounded-sm ring-1 ring-neutral-muted grid place-items-center',
		variants: { checked: { true: `${selectedSolid} ring-selected` } }
	}),
	actions: cva({ base: 'flex justify-center items-center gap-xs @min-[28rem]/transfer:flex-col' }),
	ghost: cva({
		base: 'pointer-events-none absolute left-0 top-0 z-30 max-w-full truncate rounded-md bg-surface-raised px-md py-sm text-sm font-medium lift-3 ring-1 ring-neutral-muted'
	})
};
export type TransferListTheme = typeof transferListTheme;
export type TransferListThemeProps = InferComponentTheme<TransferListTheme>;
export const setTransferListTheme = setComponentTheme<TransferListTheme>('transfer-list');
export const useTransferListTheme = useComponentTheme<TransferListTheme>(
	'transfer-list',
	transferListTheme
);
