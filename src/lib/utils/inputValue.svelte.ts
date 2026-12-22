import { BROWSER } from 'esm-env';
import { untrack } from 'svelte';
import { createAttachmentKey } from 'svelte/attachments';

/** Preserve edits made between the server render and hydration of a formatted input. */
export function inputValue(
	read: () => string,
	adopt: (input: HTMLInputElement) => void,
	{ manual = false } = {}
) {
	if (!BROWSER) return { value: read() };
	return {
		[createAttachmentKey()]: (input: HTMLInputElement) => {
			const initial = untrack(read);
			const draft = input.value;
			let pending =
				!input.disabled && !input.readOnly && input.defaultValue === initial && draft !== initial;
			if (pending) {
				// The field and form must capture their reset values before this edit.
				$effect(() =>
					untrack(() => {
						pending = false;
						const current = read();
						if (current !== initial || input.disabled || input.readOnly) {
							if (input.value !== current) input.value = current;
							return;
						}
						if (input.value !== draft) input.value = draft;
						adopt(input);
					})
				);
			} else if (draft !== initial) input.value = initial;
			// A masked control owns subsequent writes, including partially filled segments.
			if (manual) return;
			$effect.pre(() => {
				const value = read();
				if (!pending && input.value !== value) input.value = value;
			});
		}
	};
}
