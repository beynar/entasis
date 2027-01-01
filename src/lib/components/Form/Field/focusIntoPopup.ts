import { isCompositionKey } from '$lib/utils/keyboard.js';

const FOCUSABLE =
	'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Moves focus into a picker its text field just opened (ArrowDown, as in the APG date picker
 * combobox): onto `preferred` when the panel has it (the selected day, the selected hour), else
 * its first focusable control. The panel mounts a frame or two after opening, so it is looked up
 * until it appears. The field's own action button stays out of the Tab order; this is the
 * keyboard's way into the picker.
 */
function focusIntoPopup(
	input: HTMLInputElement,
	panel: () => HTMLElement | null,
	preferred?: string
): void {
	// The pending hand-off belongs to this keypress. A click can close and reopen
	// the same panel before its first frame, so checking the panel id alone is unsafe.
	const pending = new AbortController();
	const cancel = () => pending.abort();
	for (const type of ['blur', 'pointerdown', 'click', 'keydown', 'input']) {
		input.addEventListener(type, cancel, { signal: pending.signal });
	}
	let frames = 0;
	const attempt = () => {
		if (pending.signal.aborted || input.ownerDocument.activeElement !== input) return cancel();
		const node = panel();
		const target =
			(preferred ? node?.querySelector<HTMLElement>(preferred) : null) ??
			node?.querySelector<HTMLElement>(FOCUSABLE);
		if (target) {
			cancel();
			target.focus();
			return;
		}
		if (++frames < 30) requestAnimationFrame(attempt);
		else cancel();
	};
	requestAnimationFrame(attempt);
}

/**
 * Keyboard users open a picker deliberately: ArrowDown opens it and moves focus into it, and
 * tabbing through the field never does.
 */
export function openPickerOnArrowDown(
	event: KeyboardEvent & { currentTarget: HTMLInputElement },
	{
		disabled,
		open,
		panel,
		focus
	}: {
		disabled: boolean;
		open: () => void;
		panel: () => HTMLElement | null;
		focus?: string;
	}
): void {
	if (event.key !== 'ArrowDown' || event.defaultPrevented || isCompositionKey(event) || disabled) {
		return;
	}
	event.preventDefault();
	open();
	focusIntoPopup(event.currentTarget, panel, focus);
}
