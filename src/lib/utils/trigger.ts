import { focusableSelector } from './focus.js';

export const NATIVE_CONTROL = 'button, a[href], input, select, textarea, summary';
export const POPUP_CONTROL = `${NATIVE_CONTROL}, [role="button"], [role="link"], [role="combobox"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="tab"], [role="option"], [role="treeitem"], [role="gridcell"], [role="switch"], [role="checkbox"]`;

export type PopupTriggerProps = {
	haspopup: 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | true;
	expanded: boolean;
	controls: string | undefined;
};

export type PopupTriggerAttributes = {
	'aria-haspopup': 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | 'true';
	'aria-expanded': 'true' | 'false';
};

export const popupTriggerAttributes = (props: PopupTriggerProps): PopupTriggerAttributes => ({
	'aria-haspopup': props.haspopup === true ? 'true' : props.haspopup,
	'aria-expanded': props.expanded ? 'true' : 'false'
});

const TRIGGER_ARIA = {
	haspopup: 'aria-haspopup',
	expanded: 'aria-expanded',
	controls: 'aria-controls'
} as const;

export function writePopupAria(node: HTMLElement, props: PopupTriggerProps): void {
	if (!node.matches(POPUP_CONTROL)) return;
	for (const [prop, value] of Object.entries(props)) {
		const name = TRIGGER_ARIA[prop as keyof typeof TRIGGER_ARIA];
		if (value === undefined) node.removeAttribute(name);
		else node.setAttribute(name, String(value));
	}
}

export interface TriggerActivationOptions {
	activate: (event: MouseEvent | KeyboardEvent) => void;
	requests: () => number;
	enabled?: () => boolean;
	/** Whether a press waiting for its answer still counts once the attachment is taken off. */
	outlives?: () => boolean;
}

export function triggerActivation(node: HTMLElement, options: TriggerActivationOptions) {
	if (!node.matches(POPUP_CONTROL) && !node.hasAttribute('role'))
		node.setAttribute('role', 'button');
	if (!node.matches(NATIVE_CONTROL) && !node.hasAttribute('tabindex')) node.tabIndex = 0;

	let pending: ReturnType<typeof setTimeout> | undefined;
	const defer = (fn: () => void) => {
		clearTimeout(pending);
		pending = setTimeout(fn);
	};

	const press = (event: MouseEvent) => {
		if (options.enabled && !options.enabled()) return;
		const req = options.requests();
		defer(() => {
			if (!event.defaultPrevented && options.requests() === req) options.activate(event);
		});
	};

	const onKeydown = (event: KeyboardEvent) => {
		if (
			node.matches(NATIVE_CONTROL) ||
			event.target !== node ||
			(event.key !== 'Enter' && event.key !== ' ') ||
			node.getAttribute('aria-disabled') === 'true'
		) {
			return;
		}
		event.preventDefault();
		const req = options.requests();
		defer(() => {
			if (options.requests() === req && (!options.enabled || options.enabled())) {
				options.activate(event);
			}
		});
	};

	node.addEventListener('click', press);
	node.addEventListener('keydown', onKeydown);
	return () => {
		if (!options.outlives?.()) clearTimeout(pending);
		node.removeEventListener('click', press);
		node.removeEventListener('keydown', onKeydown);
	};
}

export function triggerFocusTarget(trigger: HTMLElement, event?: Event): HTMLElement | null {
	if (trigger.matches(focusableSelector) && !trigger.matches(':disabled')) return trigger;
	const active = trigger.ownerDocument.activeElement;
	if (active instanceof HTMLElement && active !== trigger && trigger.contains(active))
		return active;
	const f =
		event?.target instanceof Element ? event.target.closest<HTMLElement>(focusableSelector) : null;
	return f && trigger.contains(f) ? f : null;
}

export function focusedElement(doc: Document = globalThis.document): HTMLElement | null {
	const active = doc?.activeElement;
	return active instanceof HTMLElement && active !== doc.body ? active : null;
}
