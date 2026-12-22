import {
	cva,
	setComponentTheme,
	type InferComponentTheme,
	useComponentTheme
} from '$lib/utils/cva/index.js';
export const imageCropperTheme = {
	root: cva({
		base: 'w-full min-w-0 flex flex-col gap-sm text-neutral'
	}),
	stage: cva({
		base: 'relative isolate grid w-full place-items-center overflow-hidden rounded-md bg-neutral-muted select-none aspect-[3/2] min-h-48 max-h-96'
	}),
	surface: cva({
		base: 'relative isolate select-none',
		variants: { editable: { true: 'touch-none cursor-grab active:cursor-grabbing' } }
	}),
	frame: cva({
		base: 'absolute pointer-events-none border-2 border-white shadow-[0_0_0_100vmax_rgb(0_0_0/0.46)]',
		variants: { shape: { circle: 'rounded-full', rectangle: '' } }
	}),
	handle: cva({
		base: 'absolute z-10 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white',
		variants: {
			edge: {
				n: 'cursor-ns-resize',
				s: 'cursor-ns-resize',
				w: 'cursor-ew-resize',
				e: 'cursor-ew-resize',
				nw: 'cursor-nwse-resize',
				se: 'cursor-nwse-resize',
				ne: 'cursor-nesw-resize',
				sw: 'cursor-nesw-resize'
			}
		}
	}),
	grip: cva({
		base: 'block rounded-full bg-white ring-1 ring-color lift-1 group-focus-visible:ring-2 group-focus-visible:ring-focus/50',
		variants: { kind: { horizontal: 'w-5 h-1.5', vertical: 'h-5 w-1.5', corner: 'size-3' } }
	}),
	toolbar: cva({ base: 'flex w-full flex-wrap items-center justify-center gap-xs' }),
	dimensions: cva({ base: 'px-sm text-xs tabular-nums text-neutral/70' })
};
export type ImageCropperTheme = typeof imageCropperTheme;
export type ImageCropperThemeProps = InferComponentTheme<ImageCropperTheme>;
export const setImageCropperTheme = setComponentTheme<ImageCropperTheme>('image-cropper');
export const useImageCropperTheme = useComponentTheme<ImageCropperTheme>(
	'image-cropper',
	imageCropperTheme
);
