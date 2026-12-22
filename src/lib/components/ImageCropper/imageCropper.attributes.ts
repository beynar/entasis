export const imageCropperDataAttributes = {
	'data-shape': 'The crop mask, rectangle or circle.',
	'data-handle': 'A resize direction, or move for the crop window.',
	'data-dragging': 'Present during a drag or pinch.',
	'data-disabled': 'Present on a disabled cropper.',
	'data-readonly': 'Present on a read-only cropper.'
} as const;
export type ImageCropperDataAttribute = keyof typeof imageCropperDataAttributes;
export const imageCropperCssVariables = {
	'--crop-left': 'Crop left offset in the displayed image.',
	'--crop-top': 'Crop top offset in the displayed image.',
	'--crop-width': 'Width of the visible selection.',
	'--crop-height': 'Height of the visible selection.'
} as const;
export type ImageCropperCssVariable = keyof typeof imageCropperCssVariables;
