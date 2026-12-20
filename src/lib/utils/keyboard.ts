/**
 * An input method owns the keystroke. Safari can report the commit key after compositionend
 * with only keyCode 229. Checking each event also tolerates a missing compositionend.
 */
export const isCompositionKey = (event: KeyboardEvent) =>
	event.isComposing || event.keyCode === 229;
