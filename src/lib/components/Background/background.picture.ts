// The picture that takes the place of a shape: loaded, brought down to the size a background needs,
// and read once for its tones. Backgrounds that show the same one share it.

import { toStop } from './background.color.js';
import { forgetPicture } from './background.engine.js';

export interface BackgroundPicture {
	canvas: HTMLCanvasElement;
	/** The lightness, in OKLab, its darkest and its lightest tones have; the same in a silhouette. */
	darkest: number;
	lightest: number;
	/** Whether some of it is see-through. */
	cut: boolean;
}

/** The longest side kept: a texture shows no more, and a card holds a few of them. */
const LONGEST_SIDE = 1600;
/** The side of the small copy the tones are read from. */
const SAMPLE = 64;

const isVector = (src: string) => /^data:image\/svg|\.svg(?=$|[?#])/i.test(src);

function read(image: HTMLImageElement, src: string): BackgroundPicture | null {
	const canvas = document.createElement('canvas');
	// One that is drawn has any size, and may not say one.
	const [width, height] = [image.naturalWidth || 1, image.naturalHeight || 1];
	const fit = LONGEST_SIDE / Math.max(width, height);
	const scale = isVector(src) ? fit : Math.min(1, fit);
	canvas.width = Math.max(1, Math.round(width * scale));
	canvas.height = Math.max(1, Math.round(height * scale));
	const small = document.createElement('canvas');
	small.width = small.height = SAMPLE;
	const context = small.getContext('2d', { willReadFrequently: true });
	const whole = canvas.getContext('2d');
	if (!context || !whole) return null;
	whole.drawImage(image, 0, 0, canvas.width, canvas.height);
	context.drawImage(canvas, 0, 0, SAMPLE, SAMPLE);
	const { data } = context.getImageData(0, 0, SAMPLE, SAMPLE);
	const tones: number[] = [];
	let clear = 0;
	for (let at = 0; at < data.length; at += 4) {
		if (data[at + 3] < 128) clear++;
		else tones.push(toStop([data[at], data[at + 1], data[at + 2], 1])[0]);
	}
	tones.sort((a, b) => a - b);
	const tone = (share: number) => tones[Math.floor(share * (tones.length - 1))] ?? 0;
	// A few specks of light or shade do not count.
	const [darkest, lightest] = [tone(0.02), tone(0.97)];
	const flat = lightest - darkest < 0.06;
	return {
		canvas,
		darkest,
		lightest: flat ? darkest : lightest,
		cut: clear > (SAMPLE * SAMPLE) / 200
	};
}

async function load(src: string): Promise<BackgroundPicture | null> {
	const image = new Image();
	// One from another site can only be drawn if that site allows it.
	image.crossOrigin = 'anonymous';
	image.src = src;
	try {
		await image.decode();
		return read(image, src);
	} catch {
		return null;
	}
}

const held = new Map<string, { picture: Promise<BackgroundPicture | null>; users: number }>();

/** The picture at an address, `null` if it cannot be had, until it is let go. */
export function holdPicture(src: string) {
	const entry = held.get(src) ?? { picture: load(src), users: 0 };
	held.set(src, entry);
	entry.users++;
	let done = false;
	return {
		picture: entry.picture,
		release() {
			if (done) return;
			done = true;
			if (--entry.users) return;
			held.delete(src);
			void entry.picture.then((picture) => picture && forgetPicture(picture));
		}
	};
}
