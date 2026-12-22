import { getDeepActiveElement } from './focus.js';

type ClipboardOptions = { timeout?: number };

// execCommand borrows focus and the document selection. Snapshot them when
// the fallback actually starts, as permission prompts may take a long time.
function legacyCopy(text: string): boolean {
	if (typeof document === 'undefined' || !document.execCommand) return false;
	const active = getDeepActiveElement();
	const field =
		active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement ? active : null;
	const start = field?.selectionStart;
	const end = field?.selectionEnd;
	const direction = field?.selectionDirection;
	const selection = window.getSelection();
	const ranges =
		selection && !field
			? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange())
			: [];
	const scratch = document.createElement('textarea');
	scratch.value = text;
	scratch.readOnly = true;
	scratch.tabIndex = -1;
	scratch.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none';
	(active?.closest('dialog[open]') ?? document.body).append(scratch);
	try {
		scratch.focus({ preventScroll: true });
		scratch.select();
		return document.execCommand('copy');
	} catch {
		return false;
	} finally {
		const restore = document.activeElement === scratch;
		scratch.remove();
		if (restore && active instanceof HTMLElement && active.isConnected) {
			active.focus({ preventScroll: true });
			if (field && start != null && end != null && field.selectionStart != null) {
				field.setSelectionRange(start, end, direction ?? undefined);
			} else if (selection && ranges.length) {
				selection.removeAllRanges();
				for (const range of ranges) selection.addRange(range);
			}
		}
	}
}

export const useClipboard = (opts: ClipboardOptions = {}) => {
	let status = $state<'copied' | 'failed' | undefined>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let revision = 0;
	const reset = () => {
		revision++;
		clearTimeout(timer);
		status = undefined;
	};
	$effect(() => () => {
		revision++;
		clearTimeout(timer);
	});

	return {
		get copied() {
			return status === 'copied';
		},
		get failed() {
			return status === 'failed';
		},
		copy: async (text: string): Promise<boolean> => {
			reset();
			const attempt = revision;
			let ok: boolean;
			try {
				if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
					await navigator.clipboard.writeText(text);
					ok = true;
				} else {
					ok = legacyCopy(text);
				}
			} catch {
				// Do not write old content into the clipboard after a retry or a reset.
				if (attempt !== revision) return false;
				ok = legacyCopy(text);
			}
			if (attempt === revision) {
				status = ok ? 'copied' : 'failed';
				timer = setTimeout(reset, opts.timeout ?? 2000);
			}
			return ok;
		},
		reset
	};
};
