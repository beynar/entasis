// FileFormat in real engines: the format is printed once there is room, it fits the page, and
// every format's own colour lets its letters be read.
import '../../../app.css';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { cubeIconFill } from '../Icons/cube.js';
import FileFormat from './FileFormat.svelte';
import { fileFormatTheme } from './fileFormat.theme.js';

const root = () => document.querySelector<HTMLElement>('[data-slot="file-format"]')!;
const letters = () => root().querySelector('text');
const page = () => root().querySelector('path')!;
const glyph = () => root().querySelector('g')!;
const printed = () => {
	const text = letters();
	return !!text && getComputedStyle(text).display !== 'none';
};

test('the size and any class set its width, and the format shows from 36 pixels up', async () => {
	const { rerender } = await render(FileFormat, { props: { name: 'a.pdf' } });
	expect(root().getBoundingClientRect().width).toBe(40);
	expect(printed()).toBe(true);
	await rerender({ size: 'small' });
	expect(root().getBoundingClientRect().width).toBe(24);
	expect(printed()).toBe(false);
	await rerender({ size: 'large' });
	expect(root().getBoundingClientRect().width).toBe(64);
	expect(printed()).toBe(true);
	await rerender({ class: 'size-8' });
	expect(root().getBoundingClientRect().width).toBe(32);
	expect(printed()).toBe(false);
	await rerender({ class: 'size-9' });
	expect(printed()).toBe(true);
});

test('the letters stay on the page, and the glyph above them', async () => {
	const { rerender } = await render(FileFormat, { props: { format: 'pdf', size: 'large' } });
	for (const format of ['pdf', 'docx', 'webm', 'woff2', 'sketch', 'mmmm']) {
		await rerender({ format });
		const sheet = page().getBoundingClientRect();
		const text = letters()!.getBoundingClientRect();
		expect(text.left, format).toBeGreaterThanOrEqual(sheet.left);
		expect(text.right, format).toBeLessThanOrEqual(sheet.right);
		expect(text.bottom, format).toBeLessThanOrEqual(sheet.bottom);
		expect(glyph().getBoundingClientRect().bottom, format).toBeLessThanOrEqual(text.top + 6);
	}
});

test('alone, the glyph is centred on the page', async () => {
	const { rerender } = await render(FileFormat, { props: { name: 'a.xlsx', size: 'small' } });
	const offset = () => {
		const sheet = page().getBoundingClientRect();
		const mark = glyph().querySelector('svg')!.getBoundingClientRect();
		return Math.abs(sheet.left + sheet.width / 2 - (mark.left + mark.width / 2));
	};
	expect(offset()).toBeLessThan(0.6);
	// Too long to print: the glyph takes the page at every size.
	await rerender({ name: 'a.numbers', size: 'large' });
	expect(letters()).toBeNull();
	expect(offset()).toBeLessThan(0.6);
});

test('white is readable on the colour of every kind', async () => {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 1;
	const context = canvas.getContext('2d', { willReadFrequently: true })!;
	const luminance = (color: string) => {
		context.fillStyle = color;
		context.fillRect(0, 0, 1, 1);
		const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
			const share = value / 255;
			return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const samples: Record<string, string> = {
		pdf: 'pdf',
		document: 'docx',
		text: 'txt',
		spreadsheet: 'xlsx',
		presentation: 'pptx',
		image: 'png',
		video: 'mp4',
		audio: 'mp3',
		archive: 'zip',
		code: 'ts',
		data: 'sql',
		design: 'fig',
		font: 'ttf',
		model: 'glb',
		book: 'epub',
		message: 'eml',
		app: 'dmg',
		other: 'xyz'
	};
	const { rerender } = await render(FileFormat, { props: { format: 'pdf' } });
	for (const [kind, format] of Object.entries(samples)) {
		await rerender({ format });
		expect(root().dataset.kind).toBe(kind);
		const fill = getComputedStyle(page()).fill;
		expect(1.05 / (luminance(fill) + 0.05), `${kind} ${fill}`).toBeGreaterThanOrEqual(4.5);
	}
	expect(Object.keys(fileFormatTheme)).toEqual(['root', 'page', 'fold', 'glyph', 'format']);
});

test('a role, a class and an icon replace what the format gives', async () => {
	const { rerender } = await render(FileFormat, { props: { format: 'pdf' } });
	const red = getComputedStyle(page()).fill;
	await rerender({ color: 'primary' });
	expect(getComputedStyle(page()).fill).not.toBe(red);
	await rerender({ color: undefined, class: '[--file-format-color:rgb(1,2,3)]' });
	expect(getComputedStyle(page()).fill).toBe('rgb(1, 2, 3)');
	const before = glyph().innerHTML;
	await rerender({ icon: cubeIconFill });
	expect(glyph().innerHTML).not.toBe(before);
	expect(glyph().querySelector('svg svg path')).not.toBeNull();
});
