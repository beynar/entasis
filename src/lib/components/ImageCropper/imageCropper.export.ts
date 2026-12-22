import type { CropExportOptions, CropShape, ImageCrop } from './imageCropper.props.js';
import { limits } from './imageCropper.geometry.js';

/** The canvas is allocated only on export, at output size even for a very large original. */
export async function exportCrop(
	image: HTMLImageElement,
	crop: ImageCrop,
	shape: CropShape,
	options: CropExportOptions = {}
): Promise<Blob> {
	const { width, height } = limits(crop, crop.rotation);
	const { maxWidth = Infinity, maxHeight = Infinity, type = 'image/png', quality } = options;
	if (!(maxWidth > 0 && maxHeight > 0))
		throw new RangeError('Crop export dimensions must be positive.');
	const scale = Math.min(1, maxWidth / width, maxHeight / height);
	const canvas = image.ownerDocument.createElement('canvas');
	canvas.width = Math.max(1, Math.round(width * scale));
	canvas.height = Math.max(1, Math.round(height * scale));
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Canvas 2D context unavailable.');
	context.translate(canvas.width / 2, canvas.height / 2);
	context.scale(canvas.width / width, canvas.height / height);
	if (shape === 'circle') {
		context.beginPath();
		context.arc(0, 0, width / 2, 0, 2 * Math.PI);
		context.clip();
	}
	context.rotate((crop.rotation * Math.PI) / 180);
	context.imageSmoothingQuality = 'high';
	context.drawImage(
		image,
		crop.x,
		crop.y,
		crop.width,
		crop.height,
		-crop.width / 2,
		-crop.height / 2,
		crop.width,
		crop.height
	);
	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the cropped image.'))),
			type,
			quality
		)
	);
}
