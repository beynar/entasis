// Native <form> participation shared by every Field: the `form` attribute for controls placed
// outside their form, and the form's `reset` event. Field wires both onto its root element;
// FieldHiddenInputs reads the same `form` attribute for the inputs it renders.
import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { FieldType } from './field.js';
import type { FieldState } from './field.state.svelte.js';

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Reset empties even a read-only file input. Its FileList is live and has no
// defaultValue, so restore it from the accepted files, never from that live list.
const fileMirrors = new WeakMap<object, () => void>();

export function mirrorFieldFiles(field: object, sync: () => void) {
	sync();
	fileMirrors.set(field, sync);
	return () => {
		fileMirrors.delete(field);
	};
}

const formAttributes = new WeakMap<object, () => string | undefined>();

/** @internal Field registers the `form` prop it received for its controller. */
export const setFieldFormAttribute = (field: object, read: () => string | undefined): void => {
	formAttributes.set(field, read);
};

/** The id of the native form a field submits with, from its Field's `form` prop. */
export const getFieldFormAttribute = (field: object): string | undefined =>
	formAttributes.get(field)?.();

/**
 * The name a field submits under, if any. FieldState names an unnamed field `${type}-input-${id}`
 * so Form wiring stays unique; only a name the app gave, directly or through Form, is submitted, as
 * for a native control.
 */
export const getSubmittedName = (field: {
	name: string;
	type: string;
	id: string;
}): string | undefined =>
	field.name === `${field.type}-input-${field.id}` ? undefined : field.name;

// Inputs, selects and textareas, plus the buttons that submit or reset on their own say-so. A
// button without a `type` is left alone: with a `form` attribute it would turn into a submit
// button of that form, and a button needs none to work as `type="button"`.
const formControls =
	'input, select, textarea, button[type="submit" i], button[type="reset" i], button[type="image" i]';

// Gives the form controls inside the field root the `form` attribute, now and as the control
// renders more of them (a hidden input per value). Controls that set their own `form` attribute
// keep it.
const mirrorFormAttribute = (root: HTMLElement, form: string) => {
	const marked: Element[] = [];
	const mark = () => {
		for (const element of root.querySelectorAll(formControls)) {
			if (element.hasAttribute('form')) continue;
			element.setAttribute('form', form);
			marked.push(element);
		}
	};
	mark();
	const observer = new MutationObserver(mark);
	observer.observe(root, { childList: true, subtree: true });
	return () => {
		observer.disconnect();
		for (const element of marked) {
			if (element.getAttribute('form') === form) element.removeAttribute('form');
		}
	};
};

// A field belongs to the form its `form` attribute names, else to the form around it.
const belongsTo = (field: object, root: HTMLElement, form: HTMLFormElement) => {
	const attribute = getFieldFormAttribute(field);
	return attribute ? root.ownerDocument.getElementById(attribute) === form : form.contains(root);
};

// The browser resets each control to its default (the `value`/`checked` attributes), which says
// nothing about the field: Svelte sets live properties, and it only writes them again when the
// value it renders changes. Pinning every default to the live state first turns the native reset
// into a no-op for the field's controls, so they always show what the field holds; the field then
// returns to its initial value and renders it.
// The text box of a combobox or a tags input holds a search draft, not the field's value: it is
// left to the native reset, which clears it like any text input, and the control's own binding
// follows.
const draftTypes: ReadonlySet<string> = new Set(['combobox', 'tag']);

const holdNativeState = (root: HTMLElement, form: HTMLFormElement, type: string) => {
	for (const element of root.querySelectorAll<FormControl>('input, select, textarea')) {
		if (element.form !== form) continue;
		if (element.localName === 'select') {
			for (const option of (element as HTMLSelectElement).options) {
				option.defaultSelected = option.selected;
			}
		} else if (element.type === 'checkbox' || element.type === 'radio') {
			(element as HTMLInputElement).defaultChecked = (element as HTMLInputElement).checked;
		} else if (element.type !== 'file' && !draftTypes.has(type)) {
			(element as HTMLInputElement | HTMLTextAreaElement).defaultValue = element.value;
		}
	}
};

type ResetEntry = {
	field: FieldState<FieldType>;
	root: HTMLElement;
	getInitial: () => unknown;
	timer: ReturnType<typeof setTimeout> | undefined;
};

// One capture `reset` listener per Document shared across every mounted Field, avoiding
// hundreds of document listeners on large forms and tables.
const resetListeners = new WeakMap<
	Document,
	{ entries: Set<ResetEntry>; listener: (event: Event) => void }
>();

const registerResetEntry = (doc: Document, entry: ResetEntry) => {
	let bucket = resetListeners.get(doc);
	if (!bucket) {
		const entries = new Set<ResetEntry>();
		const listener = (event: Event) => {
			const form = event.target as HTMLFormElement | null;
			if (form?.localName !== 'form') return;
			for (const item of entries) {
				if (!belongsTo(item.field, item.root, form)) continue;
				holdNativeState(item.root, form, item.field.type);
				clearTimeout(item.timer);
				item.timer = setTimeout(() => {
					if (event.defaultPrevented) return;
					if (item.field.hasError) item.field.errors = [];
					item.field.touched = false;
					item.field.setValue(item.getInitial() as never);
					fileMirrors.get(item.field)?.();
				});
			}
		};
		bucket = { entries, listener };
		resetListeners.set(doc, bucket);
		doc.addEventListener('reset', listener, true);
	}
	bucket.entries.add(entry);
	return () => {
		clearTimeout(entry.timer);
		bucket.entries.delete(entry);
		if (bucket.entries.size === 0) {
			doc.removeEventListener('reset', bucket.listener, true);
			resetListeners.delete(doc);
		}
	};
};

/**
 * Mirrors Field's `form` prop onto descendant form controls. Only attached when `form` is set.
 */
export const mirrorFieldForm =
	(form: string): Attachment<HTMLElement> =>
	(root) =>
		mirrorFormAttribute(root, form);

/**
 * Field root attachment. A native reset of the owning form returns the field to the value it
 * mounted with and clears its errors, as the browser does for its own controls. The reset is
 * cancelable by any listener, so the field follows one task later, once the reset has run.
 */
export const fieldNativeForm =
	<T extends FieldType>(field: FieldState<T>): Attachment<HTMLElement> =>
	(root) => {
		// The value the field mounted with, read once its owners settled it: a Form applies its
		// `value` and entry defaults in an effect that runs before this one.
		let initialValue = untrack(() => field.value);
		$effect(() => {
			initialValue = untrack(() => field.value);
		});

		const entry: ResetEntry = {
			field: field as FieldState<FieldType>,
			root,
			getInitial: () => initialValue,
			timer: undefined
		};
		return registerResetEntry(root.ownerDocument, entry);
	};
