import {
	cva,
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

const defaultRoot = cva({
	base: 'w-full min-w-0 text-neutral',
	variants: {
		variant: {
			bordered: 'overflow-hidden rounded-md border border-neutral-muted bg-surface-raised',
			plain: ''
		}
	},
	defaultVariants: { variant: 'bordered' }
});

const defaultList = cva({
	base: 'flex min-w-0 flex-col',
	variants: {
		variant: { bordered: 'divide-y divide-neutral-muted', plain: '' }
	},
	defaultVariants: { variant: 'bordered' }
});

const defaultItem = cva({
	base: 'flex min-w-0 items-center',
	variants: {
		size: {
			small: 'gap-md text-xs',
			normal: 'gap-lg text-sm',
			large: 'gap-lg text-base'
		},
		density: { compact: 'py-xs', normal: 'py-md', comfortable: 'py-lg' },
		variant: { bordered: '', plain: '' }
	},
	compoundVariants: [
		{ variant: 'bordered', density: 'compact', class: 'px-md' },
		{ variant: 'bordered', density: 'normal', class: 'px-lg' },
		{ variant: 'bordered', density: 'comfortable', class: 'px-xl' }
	],
	defaultVariants: { size: 'normal', density: 'normal', variant: 'bordered' }
});

const defaultIcon = cva({
	base: 'grid shrink-0 place-items-center overflow-hidden rounded-sm',
	variants: { size: { small: 'size-6', normal: 'size-9', large: 'size-12' } },
	defaultVariants: { size: 'normal' }
});

const defaultContent = cva({ base: 'grid min-w-0 flex-1' });
const defaultName = cva({ base: 'truncate font-medium' });

// One line whatever the status, so that a row keeps its height from the first byte to the last.
const defaultMeta = cva({
	base: 'flex h-[1lh] min-w-0 items-center gap-sm text-neutral/70',
	variants: { size: { small: 'text-xs', normal: 'text-xs', large: 'text-sm' } },
	defaultVariants: { size: 'normal' }
});
const defaultFileSize = cva({ base: 'shrink-0 tabular-nums' });
const defaultProgress = cva({ base: 'min-w-8 flex-1' });
const defaultStatus = cva({
	base: 'flex min-w-0 items-center gap-xs',
	variants: {
		status: {
			pending: '',
			uploading: 'min-w-[4ch] shrink-0 justify-end tabular-nums',
			uploaded: 'text-success-readable',
			failed: 'text-danger-readable'
		}
	}
});
const defaultActions = cva({ base: 'flex shrink-0 items-center gap-xs' });

export const uploadListTheme = {
	root: defaultRoot,
	list: defaultList,
	item: defaultItem,
	icon: defaultIcon,
	content: defaultContent,
	name: defaultName,
	meta: defaultMeta,
	fileSize: defaultFileSize,
	progress: defaultProgress,
	status: defaultStatus,
	actions: defaultActions
};

export type UploadListTheme = typeof uploadListTheme;
export type UploadListThemeProps = InferComponentTheme<UploadListTheme>;
export const setUploadListTheme = setComponentTheme<UploadListTheme>('upload-list');
export const useUploadListTheme = useComponentTheme<UploadListTheme>(
	'upload-list',
	uploadListTheme
);
