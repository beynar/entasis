type ClipboardOptions = { timeout?: number };

export const useClipboard = (opts: ClipboardOptions = {}) => {
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	const legacyCopy = (text: string): boolean => {
		if (typeof document === 'undefined') return false;
		const ta = document.createElement('textarea');
		ta.value = text;
		ta.setAttribute('readonly', '');
		ta.style.cssText = 'position:fixed;opacity:0';
		document.body.appendChild(ta);
		ta.select();
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			// ignore
		}
		ta.remove();
		return ok;
	};

	const markCopied = () => {
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), opts.timeout ?? 2000);
	};

	$effect(() => () => clearTimeout(timer));

	return {
		get copied() {
			return copied;
		},
		copy: async (text: string): Promise<boolean> => {
			let ok: boolean;
			if (typeof navigator !== 'undefined' && navigator.clipboard) {
				try {
					await navigator.clipboard.writeText(text);
					ok = true;
				} catch {
					ok = legacyCopy(text);
				}
			} else {
				ok = legacyCopy(text);
			}
			if (ok) markCopied();
			return ok;
		},
		reset: () => {
			clearTimeout(timer);
			copied = false;
		}
	};
};
