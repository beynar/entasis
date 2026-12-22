import type { Messages } from '$lib/i18n/en.js';
import type { WithAttachments } from '$lib/types/props.js';
import type { HTMLAttributes } from 'svelte/elements';
import type { ImageCropperThemeProps } from './imageCropper.theme.js';

export type CropRotation = 0 | 90 | 180 | 270;
export type CropShape = 'rectangle' | 'circle';
/** A rectangle in the original, unrotated image's natural pixels, followed by clockwise rotation. */
export type ImageCrop = {
	x: number;
	y: number;
	width: number;
	height: number;
	rotation: CropRotation;
};
export interface CropExportOptions {
	/** Original resolution unless constrained. Exports never upscale. */
	maxWidth?: number;
	maxHeight?: number;
	type?: 'image/png' | 'image/jpeg' | 'image/webp';
	quality?: number;
}
export type ImageCropperProps = WithAttachments<
	Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'class' | 'children' | 'onerror' | 'onload'> & {
		/** Image URL, Blob or File. Object URLs for local sources are managed automatically. */
		src: string | Blob;
		/** Text alternative describing the source image. */
		alt?: string;
		/** Set for remote images whose origin allows canvas export. */
		crossorigin?: 'anonymous' | 'use-credentials';
		/** Bindable crop in source pixels with clockwise rotation. Null uses an automatic frame. */
		value?: ImageCrop | null;
		/** Initial source rectangle and rotation when value is omitted. */
		defaultValue?: ImageCrop | null;
		/** Receive a snapshot of the crop after a gesture, key press or toolbar action. */
		onValueChange?: (value: ImageCrop) => void;
		/** Called after the image has loaded, also for the initial automatic crop. */
		onReady?: (crop: ImageCrop) => void;
		/** Native image loading error handler. */
		onerror?: (event: Event) => void;
		/** Output width divided by output height. Omit for a free crop. Circles always use 1. */
		aspectRatio?: number;
		/** Rectangular frame by default. A circle locks a square crop and masks the output. */
		shape?: CropShape;
		/** Prevent interaction and remove the control from keyboard navigation. */
		disabled?: boolean;
		/** Keep the current value focusable and prevent edits. */
		readOnly?: boolean;
		/** Show built-in zoom, rotate and reset controls. Defaults to true. */
		toolbar?: boolean;
		/** Overrides for individual component parts. */
		theme?: ImageCropperThemeProps;
		/** Override localized labels and announcements for this component. */
		i18n?: Partial<Messages>;
		/** Classes added to the root element. */
		class?: string;
		/** Bindable reference to the root element. */
		ref?: HTMLDivElement | null;
	}
>;
