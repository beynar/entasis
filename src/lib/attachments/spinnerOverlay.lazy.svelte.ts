import type { Attachment } from 'svelte/attachments';
import type { SpinnerOverlayOptions } from './spinnerOverlay.svelte.js';

type SpinnerOverlayModule = typeof import('./spinnerOverlay.svelte.js');

let loaded = $state.raw<SpinnerOverlayModule | null>(null);
let request: Promise<void> | null = null;

export function lazySpinnerOverlay(
	opts: SpinnerOverlayOptions
): Attachment<HTMLElement> | undefined {
	if (loaded) return loaded.spinnerOverlay(opts);
	if (opts.loading) {
		request ??= import('./spinnerOverlay.svelte.js').then((m) => {
			loaded = m;
		});
	}
	return undefined;
}
