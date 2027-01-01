import { beforePaint } from '$lib/utils/layoutPhase.js';
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';

/** Fits a textarea to its text. `getValue` is read to follow a value set from outside. */
export const autosize = (getValue: () => unknown): Attachment<HTMLTextAreaElement> => {
	return (textarea) =>
		untrack(() => {
			const document = textarea.ownerDocument;

			let heightOffset = 0;
			let width = -1;
			let value: unknown;
			let limited = false;
			const readBox = () => {
				const style = getComputedStyle(textarea);
				limited = style.maxHeight !== 'none';
				heightOffset =
					style.boxSizing === 'content-box'
						? -(parseFloat(style.paddingTop) + parseFloat(style.paddingBottom))
						: parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
			};
			/** The first size: nothing is written yet, so one read says it all. */
			const measureFirst = () => {
				readBox();
				width = textarea.offsetWidth;
				value = textarea.value;
				const height = textarea.scrollHeight + heightOffset;
				return () => {
					textarea.style.overflowY = 'hidden';
					textarea.style.height = `${height}px`;
					// It scrolls when it may not be as tall as its text.
					if (limited) resize();
				};
			};

			const resize = () => {
				const style = getComputedStyle(textarea);
				const currentHeight = Math.round(parseFloat(textarea.style.height));
				const actualHeight =
					style.boxSizing === 'content-box'
						? Math.round(parseFloat(style.height))
						: textarea.offsetHeight;

				textarea.style.overflowY = actualHeight < currentHeight ? 'scroll' : 'hidden';
				textarea.style.height = '';
				textarea.style.height = `${textarea.scrollHeight + heightOffset}px`;
			};

			const update = () => {
				width = textarea.offsetWidth;
				value = textarea.value;
				resize();
			};
			// The observers announce the size they start with, and every resize of the page.
			const updateIfMoved = () => {
				if (width >= 0 && textarea.offsetWidth !== width) update();
			};

			const resizeObserver =
				typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(updateIfMoved);
			resizeObserver?.observe(textarea);
			if (document.body) {
				resizeObserver?.observe(document.body);
			}

			const handleInput = () => update();
			textarea.addEventListener('input', handleInput);
			const cancelFirst = beforePaint(measureFirst);

			$effect(() => {
				getValue();
				if (width >= 0 && textarea.value !== value) update();
			});

			return () => {
				cancelFirst();
				resizeObserver?.disconnect();
				textarea.removeEventListener('input', handleInput);
			};
		});
};
