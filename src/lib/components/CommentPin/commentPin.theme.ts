import {
	cva,
	setComponentTheme,
	type InferComponentTheme,
	useComponentTheme
} from '$lib/utils/cva/index.js';
import { foreground } from '$lib/utils/cva/colorVariants.js';
export const commentPinTheme = {
	root: cva({ base: 'absolute inset-0 pointer-events-none' }),
	pin: cva({
		base: 'absolute pointer-events-auto -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-full rounded-bl-sm bg-surface-raised ring-2 ring-current lift-2 outline-none transition-transform motion-safe:enabled:hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:opacity-50',
		variants: {
			size: { small: 'size-7', normal: 'size-9', large: 'size-11' },
			color: foreground,
			active: { true: 'z-10 ring-3 motion-safe:scale-105' },
			resolved: { true: 'opacity-75 hover:opacity-100' },
			draggable: { true: 'cursor-grab touch-none' },
			dragging: { true: 'z-20 cursor-grabbing transition-none motion-safe:scale-110 lift-3' }
		}
	}),
	badge: cva({
		base: 'absolute -end-xs -top-xs inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral px-xs text-xs leading-none font-medium text-neutral-contrast ring-2 ring-surface-raised tabular-nums',
		variants: { resolved: { true: 'bg-success text-success-contrast' } }
	}),
	topics: cva({ base: 'flex flex-col gap-xs' }),
	topic: cva({
		base: 'text-start flex items-center justify-between gap-md rounded-md px-md py-sm state-layer focus-visible:ring-focus/50 outline-none focus-visible:ring-2'
	}),
	thread: cva({
		base: 'min-w-0 overflow-auto overscroll-contain p-sm',
		variants: {
			presentation: {
				popover: 'max-h-[min(60dvh,var(--available-height,60dvh))] w-80 max-w-full',
				dialog: 'w-full'
			}
		}
	})
};
export type CommentPinTheme = typeof commentPinTheme;
export type CommentPinThemeProps = InferComponentTheme<CommentPinTheme>;
export const setCommentPinTheme = setComponentTheme<CommentPinTheme>('comment-pin');
export const useCommentPinTheme = useComponentTheme<CommentPinTheme>(
	'comment-pin',
	commentPinTheme
);
