import { BROWSER } from 'esm-env';
import { attachOptions, defineOptionAccessors } from '$lib/utils/state.svelte.js';
import type { FieldType, FieldValue, InputType } from './field.js';
import * as v from 'valibot';
import { schemas } from './schemas.js';
import { getFormInputDefinition, getRegisteredInputSchema } from '../Form/form.registry.js';
import { getContext, onDestroy, setContext, untrack } from 'svelte';
import { on } from 'svelte/events';
import type { Attachment } from 'svelte/attachments';
import type { FormState } from '../Form/form.state.svelte.js';
import type { Density, Sizes } from '$lib/types/theme.js';
import type { ThemeState } from '$lib/components/Theme/theme.state.svelte.js';
import { getThemeScope } from '$lib/components/Theme/theme.scope.js';
import type { LayerHandle } from '$lib/utils/layers.svelte.js';
import { getFirstTabbable } from '$lib/utils/focus.js';
import { isEmptyValue, valuesEqual } from '$lib/utils/values.js';
import { isAddressEmpty, type Address } from '../../Address/address.js';
import { useI18nResolver } from '$lib/i18n/context.svelte.js';
import type { Messages } from '$lib/i18n/en.js';
import {
	fieldAriaAttributes,
	type FieldAriaAttributes,
	type FieldAriaTarget,
	type FieldLayout
} from './field.aria.js';
import {
	describeFieldIssue,
	resolveFieldMessages,
	type FieldMessageOverrides,
	type FieldMessages
} from './field.messages.js';

export type FieldValidationResult = string | string[] | boolean | null | undefined;

/** What `onValidate` may return: a result now, or a promise of one. */
export type FieldValidatorResult = FieldValidationResult | Promise<FieldValidationResult>;

/**
 * When a field validates on its own, besides a submit: `'submit'` waits for the first submit
 * attempt (edited fields then re-validate on every change), `'blur'` validates when focus
 * leaves the field, `'change'` validates on every accepted change.
 */
export type ValidationMode = 'submit' | 'blur' | 'change';

type FieldStateStaticOptions<T extends FieldType> = {
	type: T;
	name?: string;
	required?: boolean;
	disabled?: boolean;
	/** Refuses user edits while the control stays focusable, validated and submitted. */
	readOnly?: boolean;
	size?: Sizes;
	density?: Density;
	visible?: boolean;
	/** Per-field overrides for the catalog validation messages. */
	messages?: FieldMessageOverrides;
	/** Minimum length of a text value; a shorter, non-empty value reports `tooShort`. */
	minLength?: number;
	/** Maximum length of a text value; a longer value reports `tooLong`. */
	maxLength?: number;
	onValidate?: (value: FieldValue<T>) => FieldValidatorResult;
	/** Overrides the Form's `validationMode` for this field. */
	validationMode?: ValidationMode;
	/** Milliseconds a change waits before the validation it triggers runs; submits do not wait. */
	validationDebounce?: number;
	onValueChange?: (value: FieldValue<T> | null) => void;
	id: string;
};

type FieldStateBindableOptions<T extends FieldType> = {
	value?: FieldValue<T> | null;
	errors: string[] | boolean;
	focused: boolean;
};

type FieldOptions<T extends FieldType> = FieldStateBindableOptions<T> & FieldStateStaticOptions<T>;

export type FieldState<T extends FieldType> = FieldStateImpl<T>;

export type FieldControlAttributes = {
	id: string;
	name: string;
	disabled: boolean | undefined;
	required: boolean | undefined;
	readonly: boolean | undefined;
	'aria-invalid': 'true' | undefined;
	'aria-describedby': string | undefined;
};

/** The disabled and read-only state a group (a Form, a FormGroup, a fieldset Field) hands down. */
export type FieldGroupState = {
	readonly disabled: boolean;
	readonly readOnly: boolean;
};

const FIELD_GROUP_CONTEXT = Symbol('entasis:field-group');

/**
 * Makes every field created below the calling component disabled or read-only while the group is.
 * Nested groups combine: a field is disabled when it, or any group around it, is. Call during
 * component initialisation.
 */
export const provideFieldGroup = (own: {
	readonly disabled?: boolean;
	readonly readOnly?: boolean;
}): FieldGroupState => {
	const parent = getContext<FieldGroupState | undefined>(FIELD_GROUP_CONTEXT);
	const group: FieldGroupState = {
		get disabled() {
			return Boolean(own.disabled || parent?.disabled);
		},
		get readOnly() {
			return Boolean(own.readOnly || parent?.readOnly);
		}
	};
	setContext(FIELD_GROUP_CONTEXT, group);
	return group;
};

// A checkbox or switch answers a required question only when it is on.
const BOOLEAN_TYPES = new Set<string>(['checkbox', 'switch']);
const EMPTY_LAYOUT: FieldLayout = Object.freeze({
	labelledBy: false,
	description: false,
	helper: false
});
const EMPTY_ERRORS: readonly string[] = Object.freeze([]);

const normalizeErrors = (validation: FieldValidationResult, invalid: string): readonly string[] => {
	if (!validation) return EMPTY_ERRORS;
	if (validation === true) return [invalid];
	return Array.isArray(validation) ? validation : [validation];
};

const unique = (messages: string[]) => [...new Set(messages)];

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
	value !== null &&
	(typeof value === 'object' || typeof value === 'function') &&
	typeof (value as { then?: unknown }).then === 'function';

const toMessages = (messages: string | string[] | null | undefined): string[] =>
	(Array.isArray(messages) ? messages : messages ? [messages] : []).filter(
		(message) => typeof message === 'string' && message !== ''
	);

const containsNode = (container: Node, node: Node) =>
	container === node || container.contains(node);

// Parts of a field that take focus when pressed (WebKit leaves buttons unfocused): a press on one
// keeps the field's focus parked. A press on anything else in the field (its description, say)
// moves focus to the body, which leaves the field.
const PRESSABLE =
	'a[href], button, input, select, textarea, label, summary, [tabindex], [role="button"], [role="checkbox"], [role="switch"], [role="radio"], [role="slider"], [role="option"], [role="tab"], [role="menuitem"], [role="combobox"], [contenteditable]:not([contenteditable="false"])';

const sameStrings = (a: unknown, b: readonly string[]) =>
	Array.isArray(a) && a.length === b.length && a.every((entry, index) => entry === b[index]);

const FIELD_INTERNAL = Symbol('entasis:field-internal');

class FieldInternal<T extends FieldType> {
	options: FieldOptions<T>;
	group: FieldGroupState | undefined;
	resolveMessages: () => Messages;
	theme: ThemeState | undefined;
	scope = getThemeScope();
	hasValueGetter: boolean;
	hasErrorsGetter: boolean;
	hasFocusedGetter: boolean;
	// Lazily populated cache of `this`-bound public methods so destructuring (`const { reset } = field`)
	// and callback passing (`onclick={field.reset}`) stay `this`-safe with zero per-instance cost on mount.
	bound: Record<string, unknown> | null = null;
	nameOverride: string | undefined = undefined;
	fallbackName: string;
	mounted = false;
	focusWithin = false;
	stopWatchingFocus: (() => void) | null = null;
	validation: { errors: string[]; locale: string } | null = null;
	asyncToken = 0;
	pending: Promise<void> | null = null;
	changeTimer: ReturnType<typeof setTimeout> | undefined;
	blurTimer: ReturnType<typeof setTimeout> | undefined;
	destroyed = false;
	restored: { value: unknown } | null = null;
	rendersAria = false;

	localValue = $state<FieldValue<T> | null | undefined>(undefined);
	localErrors = $state<string[] | boolean>([]);
	localFocused = $state(false);
	initialValue = $state<FieldValue<T> | null | undefined>(undefined);
	hasBaseline = $state(false);
	externalErrors = $state<string[]>([]);
	validating = $state(false);
	fieldMode = $state<ValidationMode | undefined>(undefined);
	fieldDebounce = $state<number | undefined>(undefined);
	readLayout = $state.raw<(() => FieldLayout) | null>(null);

	constructor(
		options: FieldOptions<T>,
		group: FieldGroupState | undefined,
		resolveMessages: () => Messages,
		theme: ThemeState | undefined
	) {
		this.options = options;
		this.group = group;
		this.resolveMessages = resolveMessages;
		this.theme = theme;
		this.localValue = options.value;
		this.localErrors = options.errors;
		this.localFocused = options.focused;
		this.hasValueGetter = Boolean(Object.getOwnPropertyDescriptor(options, 'value')?.get);
		this.hasErrorsGetter = Boolean(Object.getOwnPropertyDescriptor(options, 'errors')?.get);
		this.hasFocusedGetter = Boolean(Object.getOwnPropertyDescriptor(options, 'focused')?.get);
		this.fallbackName = `${options.type}-input-${options.id}`;
	}
}

const internalOf = <T extends FieldType>(field: FieldStateImpl<T>): FieldInternal<T> =>
	(field as unknown as Record<symbol, FieldInternal<T>>)[FIELD_INTERNAL];

const FIELD_FORWARDED_KEYS = [
	'id',
	'type',
	'required',
	'visible',
	'minLength',
	'maxLength',
	'onValidate',
	'validationMode',
	'validationDebounce',
	'onValueChange'
] as const;

type ForwardedFieldOptions<T extends FieldType> = Pick<
	FieldStateStaticOptions<T>,
	(typeof FIELD_FORWARDED_KEYS)[number]
>;

const FieldOptionsBase = class {} as unknown as new <
	T extends FieldType
>() => ForwardedFieldOptions<T>;
defineOptionAccessors<ForwardedFieldOptions<FieldType>>(
	FieldOptionsBase.prototype,
	FIELD_FORWARDED_KEYS
);

class FieldStateImpl<T extends FieldType> extends FieldOptionsBase<T> {
	form?: FormState;
	node = $state<HTMLElement | null>(null);
	rootNode = $state<HTMLElement | null>(null);
	labelId: string;
	errorId: string;
	/** Id Field gives the rendered description, referenced from the control's `aria-describedby`. */
	descriptionId: string;
	/** Id Field gives the rendered helper text, referenced from the control's `aria-describedby`. */
	helperId: string;
	/** True once focus has left the field after entering it (popups the field opened included). */
	touched = $state(false);

	/** Messages from validation (and from `errors`), without those an app set from outside. */
	validationMessages = $derived.by(() => normalizeErrors(this.errors, this.messages.invalid));
	/** Every message shown: validation errors first, then the ones set from outside. */
	errorMessages = $derived.by(() => {
		const ext = internalOf(this).externalErrors;
		return ext.length === 0 ? this.validationMessages : [...this.validationMessages, ...ext];
	});
	hasError = $derived(this.errorMessages.length > 0);
	/** Validation failed. Unlike `hasError`, errors set from outside do not count. */
	hasValidationError = $derived(this.validationMessages.length > 0);
	/** The value differs from the initial one; empty values (`null`, `''`, `[]`) count as equal. */
	dirty = $derived.by(() => {
		const int = internalOf(this);
		return int.hasBaseline && !valuesEqual(this.value, int.initialValue);
	});
	/** The field holds a value: text, a selection, a file; for a checkbox or switch, on. */
	filled = $derived(!isFieldEmpty(this, this.value));
	/** Description, helper and error ids for the control's `aria-describedby`, errors last. */
	describedBy = $derived.by(() => {
		const layout = internalOf(this).readLayout?.() ?? EMPTY_LAYOUT;
		const ids: string[] = [];
		if (layout.description) ids.push(this.descriptionId);
		if (layout.helper) ids.push(this.helperId);
		if (this.hasError) ids.push(this.errorId);
		return ids;
	});

	control: Attachment<HTMLElement> = (node) => {
		this.node = node;
		return () => {
			if (this.node === node) this.node = null;
		};
	};

	constructor(
		options: FieldOptions<T>,
		group: FieldGroupState | undefined,
		resolveMessages: () => Messages,
		theme: ThemeState | undefined
	) {
		super();
		attachOptions(this, options);
		const int = new FieldInternal(options, group, resolveMessages, theme);
		(this as unknown as Record<symbol, FieldInternal<T>>)[FIELD_INTERNAL] = int;
		const id = options.id;
		this.labelId = `${id}-label`;
		this.errorId = `${id}-errors`;
		this.descriptionId = `${id}-description`;
		this.helperId = `${id}-helper`;

		if (BROWSER) {
			$effect.pre(() => {
				const value = options.value;
				untrack(() => {
					if (value === undefined) options.value = int.localValue;
					else int.localValue = value;
				});
			});
			$effect(() => {
				const newValue = this.value;
				untrack(() => {
					if (!int.mounted) {
						// The first settled value (after a Form or parent applied its own) is the
						// baseline `dirty` compares against.
						int.mounted = true;
						int.initialValue = newValue;
						int.hasBaseline = true;
					} else {
						const wasRestored = int.restored !== null && Object.is(int.restored.value, newValue);
						int.restored = null;
						if (!wasRestored) {
							this.clearExternalErrors();
							validateAfterChange(this, int, newValue);
						}
						if (this.form) {
							this.form.updateFieldValue(this);
						}
					}
				});
			});
			// A shown validation message follows the active locale: errors the catalog wrote are
			// written again when the locale changes.
			$effect(() => {
				const locale = int.resolveMessages().locale;
				untrack(() => {
					if (!int.validation || int.validation.locale === locale) return;
					if (!this.hasError || !sameStrings(this.errors, int.validation.errors)) {
						int.validation = null;
						return;
					}
					this.validate(this.value);
				});
			});
			// Focus is tracked on the field root, so every control reports it, including those with
			// several focusable parts.
			$effect(() => {
				const root = this.rootNode;
				if (!root) return;
				const onFocusIn = () => {
					if (!int.focusWithin) enterFocus(this, int, root);
				};
				root.addEventListener('focusin', onFocusIn);
				// A user may already be editing this field when hydration attaches the listener.
				if (root.contains(root.ownerDocument.activeElement)) untrack(onFocusIn);
				return () => {
					root.removeEventListener('focusin', onFocusIn);
					queueMicrotask(() => releaseStaleFocus(this, int));
				};
			});
			// A focused control that becomes disabled or leaves the document gets no blur in
			// Chromium, so `focused` would stay true.
			$effect(() => {
				if (!this.disabled) return;
				untrack(() => leaveFocus(this, int, false));
			});
			$effect(() => {
				const node = this.node;
				return () => {
					if (node) queueMicrotask(() => releaseStaleFocus(this, int));
				};
			});
			onDestroy(() => {
				int.destroyed = true;
				int.stopWatchingFocus?.();
				cancelValidation(int);
				clearTimeout(int.blurTimer);
			});
		}
	}

	get name(): string {
		const int = internalOf(this);
		return int.nameOverride !== undefined ? int.nameOverride : int.options.name || int.fallbackName;
	}
	set name(value: string) {
		const int = internalOf(this);
		int.nameOverride = value;
		int.fallbackName = value;
		const desc = Object.getOwnPropertyDescriptor(int.options, 'name');
		if (!desc || desc.set || desc.writable) int.options.name = value;
	}

	get value(): FieldValue<T> | null | undefined {
		const int = internalOf(this);
		const value = int.hasValueGetter ? int.options.value : int.localValue;
		return value === undefined ? int.localValue : value;
	}
	set value(value: FieldValue<T> | null | undefined) {
		this.setValue(value);
	}

	get errors(): string[] | boolean {
		const int = internalOf(this);
		return int.hasErrorsGetter ? int.options.errors : int.localErrors;
	}
	set errors(errors: string[] | boolean) {
		const int = internalOf(this);
		int.options.errors = errors;
		int.localErrors = int.options.errors;
	}

	get focused(): boolean {
		const int = internalOf(this);
		return int.hasFocusedGetter ? int.options.focused : int.localFocused;
	}
	set focused(focused: boolean) {
		const int = internalOf(this);
		// While focus is inside the root, a control's own blur handler is stale: focus
		// moved to another part of the field. The root tracking clears `focused`.
		if (!focused && int.focusWithin) return;
		int.options.focused = focused;
		int.localFocused = int.options.focused;
	}

	// Effective state: the field's own, or that of any group around it (Form, FormGroup,
	// a fieldset Field).
	get disabled(): boolean {
		const int = internalOf(this);
		return Boolean(int.options.disabled || int.group?.disabled);
	}
	set disabled(disabled: boolean | undefined) {
		internalOf(this).options.disabled = disabled;
	}

	get readOnly(): boolean {
		const int = internalOf(this);
		return Boolean(int.options.readOnly || int.group?.readOnly);
	}
	set readOnly(readOnly: boolean | undefined) {
		internalOf(this).options.readOnly = readOnly;
	}

	get messages(): FieldMessages {
		const int = internalOf(this);
		return resolveFieldMessages(int.resolveMessages(), this.type, int.options.messages);
	}

	get size(): Sizes {
		return internalOf(this).options.size ?? 'normal';
	}

	get density(): Density {
		const { options, scope, theme } = internalOf(this);
		return options.density ?? scope?.density ?? theme?.defaultDensity ?? 'normal';
	}

	/** @internal Field declares, while it renders, which parts it shows around the control. */
	declareLayout(read: () => FieldLayout) {
		internalOf(this).readLayout = read;
	}

	/**
	 * The attributes Field wires onto the control element, computed during render so the
	 * server markup carries them: `aria-invalid`, `aria-describedby` (the target's own ids
	 * first), `aria-labelledby` for a label that is not a `<label for>`, and the required and
	 * read-only state the element's role announces. A control spreads them on its focusable
	 * element after its own attributes; Field then stops writing them from an effect.
	 */
	get ariaAttrs(): (target?: FieldAriaTarget) => FieldAriaAttributes {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.ariaAttrs ??= (target: FieldAriaTarget = {}) => {
			int.rendersAria = true;
			return fieldAriaAttributes(this, int.readLayout?.() ?? EMPTY_LAYOUT, target);
		}) as (target?: FieldAriaTarget) => FieldAriaAttributes;
	}

	/** @internal True once the control renders `ariaAttrs` itself. */
	get rendersAria(): boolean {
		return internalOf(this).rendersAria;
	}

	get controlAttrs(): FieldControlAttributes {
		return {
			id: this.id,
			name: this.name,
			disabled: this.disabled,
			required: this.required,
			readonly: this.readOnly || undefined,
			'aria-invalid': this.hasError ? 'true' : undefined,
			'aria-describedby': this.describedBy.length > 0 ? this.describedBy.join(' ') : undefined
		};
	}

	/** True while an async `onValidate` is pending; the field is neither valid nor invalid then. */
	get validating(): boolean {
		return internalOf(this).validating;
	}

	/** Errors an app set from outside; they clear on the field's next accepted change. */
	get externalErrors(): string[] {
		return internalOf(this).externalErrors;
	}

	/** When this field validates by itself: its own mode, else its Field's, else the Form's. */
	get activeValidationMode(): ValidationMode {
		const int = internalOf(this);
		return int.options.validationMode ?? int.fieldMode ?? this.form?.validationMode ?? 'submit';
	}

	/** Milliseconds a change waits before the validation it triggers. */
	get activeValidationDebounce(): number {
		const int = internalOf(this);
		return (
			int.options.validationDebounce ?? int.fieldDebounce ?? this.form?.validationDebounce ?? 0
		);
	}

	/** @internal Field forwards the validation timing its props declare. */
	configureValidation(timing: { mode?: ValidationMode; debounce?: number }) {
		const int = internalOf(this);
		int.fieldMode = timing.mode;
		int.fieldDebounce = timing.debounce;
	}

	/** The value the field started with, the baseline for `dirty`; reset re-captures it. */
	get initialValue(): FieldValue<T> | null | undefined {
		return internalOf(this).initialValue;
	}

	/** Updates the control value and publishes one callback for an accepted change. */
	setValue = (nextValue: FieldValue<T> | null | undefined) => {
		if (this.disabled || this.readOnly || Object.is(this.value, nextValue)) return;
		const previousValue = this.value;
		this.syncValue(nextValue);
		const acceptedValue = this.value;
		if (Object.is(previousValue, acceptedValue)) return;
		this.clearExternalErrors();
		this.form?.updateFieldValue(this, true);
		this.onValueChange?.(acceptedValue ?? null);
	};

	/** @internal Applies parent/Form state without echoing a control change callback. */
	syncValue(nextValue: FieldValue<T> | null | undefined) {
		const int = internalOf(this);
		int.options.value = nextValue;
		int.localValue = int.options.value;
	}

	/**
	 * Restores a value, the initial one by default, as the new untouched baseline: no value
	 * callback, no errors, not dirty, not touched.
	 */
	get reset(): (nextValue?: FieldValue<T> | null | undefined) => void {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.reset ??= (nextValue: FieldValue<T> | null | undefined = int.initialValue) => {
			cancelValidation(int);
			clearTimeout(int.blurTimer);
			this.syncValue(nextValue);
			int.restored = { value: this.value };
			int.initialValue = this.value;
			int.hasBaseline = true;
			this.errors = [];
			this.clearExternalErrors();
			this.touched = false;
		}) as (nextValue?: FieldValue<T> | null | undefined) => void;
	}

	/**
	 * Shows errors an app set from outside, a server response say, next to the validation
	 * ones. They stay through validation and clear on the next accepted change of the value.
	 */
	get setExternalErrors(): (messages: string | string[] | null | undefined) => void {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.setExternalErrors ??= (messages: string | string[] | null | undefined) => {
			int.externalErrors = toMessages(messages);
		}) as (messages: string | string[] | null | undefined) => void;
	}

	/** Removes the errors an app set from outside. */
	get clearExternalErrors(): () => void {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.clearExternalErrors ??= () => {
			if (int.externalErrors.length === 0) return;
			int.externalErrors = [];
			this.form?.forgetExternalErrors(this.name);
		}) as () => void;
	}

	/** Resolves once no async validator is in flight. */
	get settle(): () => Promise<void> {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.settle ??= async () => {
			while (int.pending) await int.pending;
		}) as () => Promise<void>;
	}

	/** Validates, and waits for async validators. Resolves to `[hasError, parsedValue]`. */
	get validateAsync(): (
		value?: FieldValue<T> | null | undefined
	) => Promise<readonly [boolean, unknown]> {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.validateAsync ??= async (value = this.value) => {
			const result = this.validate(value);
			await this.settle();
			return [this.hasValidationError, result[1]] as const;
		}) as (value?: FieldValue<T> | null | undefined) => Promise<readonly [boolean, unknown]>;
	}

	/**
	 * Moves focus to the control without activating it, as clicking a label does: a Switch is
	 * not toggled, a Select does not open. Returns whether something took focus.
	 */
	get focusControl(): () => boolean {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.focusControl ??= () => {
			if (this.disabled) return false;
			const target = this.node ?? (this.rootNode ? getFirstTabbable(this.rootNode) : null);
			if (!target) return false;
			target.focus();
			return target.ownerDocument.activeElement === target;
		}) as () => boolean;
	}

	/** The registered definition behind an app-defined input type, if this field has one. */
	get definition() {
		return getFormInputDefinition(this.type);
	}

	checkSchema(value?: FieldValue<T> | null) {
		const definition = this.definition;
		// An explicit minimum replaces the built-in password minimum.
		const type = this.type === 'password' && this.minLength !== undefined ? 'text' : this.type;
		const schema = definition
			? getRegisteredInputSchema(definition, Boolean(this.required))
			: schemas[this.required ? 'required' : 'optional'][type as InputType];
		return v.safeParse(schema, value);
	}

	get isValid() {
		const value = this.value;
		if (this.required && isFieldEmpty(this, value)) return false;
		return this.checkSchema(value).success && lengthMessage(this, value) === null;
	}

	/** Validates a value, writes the errors, and remembers the locale they were written in. */
	get validate(): (value?: FieldValue<T> | null | undefined) => readonly [boolean, unknown] {
		const int = internalOf(this);
		const cache = (int.bound ??= {});
		return (cache.validate ??= (value = this.value) => {
			const result = this.runValidation(value);
			int.validation =
				result[0] && Array.isArray(this.errors) && this.errors.length > 0
					? { errors: [...this.errors], locale: int.resolveMessages().locale }
					: null;
			return result;
		}) as (value?: FieldValue<T> | null | undefined) => readonly [boolean, unknown];
	}

	/** @internal The validation `validate` wraps. */
	runValidation(value: FieldValue<T> | null | undefined) {
		const int = internalOf(this);
		// Disabled fields are barred from validation, as in a native form; errors an app set
		// on them stay visible.
		if (this.disabled) return [false, value] as const;
		cancelValidation(int);
		const messages = this.messages;
		this.errors = [];

		// An empty required field gets one message, whatever its type check would add.
		if (this.required && isFieldEmpty(this, value)) {
			this.errors = [messages.required];
			return [true, value] as const;
		}

		const parseResult = this.checkSchema(value);
		if (!parseResult.success && parseResult.issues.length > 0) {
			const locale = int.resolveMessages().locale;
			this.errors = unique(
				parseResult.issues.map((issue) => describeFieldIssue(issue, messages, locale))
			);
			return [true, parseResult.output] as const;
		}

		const lengthError = lengthMessage(this, value);
		if (lengthError !== null) {
			this.errors = [lengthError];
			return [true, parseResult.output] as const;
		}

		// We should only call onValidate if the value is not null or undefined and not an empty string when the field is not required
		const definition = this.definition;
		const shouldCallOnValidate = definition
			? !definition.isEmpty(value)
			: this.required || (value !== null && value !== undefined && value !== '');
		if (shouldCallOnValidate) {
			// A registered type's own rule runs first; the entry's onValidate adds to it.
			const results = [
				definition?.validate?.(value),
				this.onValidate?.(value as FieldValue<T>)
			] as const;
			if (results.some(isThenable)) {
				// Neutral until the promises settle: no error shows, and submit waits.
				startAsyncValidation(this, int, results);
				return [false, parseResult.output] as const;
			}
			const errors = (results as readonly FieldValidationResult[]).flatMap((result) =>
				normalizeErrors(result, messages.invalid)
			);
			if (errors.length > 0) this.errors = errors;
		}

		return [this.hasValidationError, parseResult.output] as const;
	}
}

// Drops any pending async result and debounced change validation.
function cancelValidation<T extends FieldType>(int: FieldInternal<T>): void {
	int.asyncToken += 1;
	int.validating = false;
	int.pending = null;
	clearTimeout(int.changeTimer);
	int.changeTimer = undefined;
}

function startAsyncValidation<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>,
	results: readonly unknown[]
): void {
	const token = int.asyncToken;
	int.validating = true;
	// A rejected validator marks the field invalid with the generic message, so a failed
	// network call never lets a submit through.
	const settled = Promise.all(
		results.map((result) =>
			isThenable(result)
				? Promise.resolve(result).then(
						(resolved) => resolved as FieldValidationResult,
						() => true as const
					)
				: result
		)
	).then((resolved) => {
		if (token !== int.asyncToken || int.destroyed) return;
		const invalid = field.messages.invalid;
		const errors = resolved.flatMap((result) =>
			normalizeErrors(result as FieldValidationResult, invalid)
		);
		int.validating = false;
		int.pending = null;
		if (errors.length > 0) field.errors = errors;
	});
	int.pending = settled;
}

// Runs the validation an edit asks for: always while errors show, and in 'change' mode or
// after a submit attempt for every edit. A debounce delays it; blur and submit never wait.
function validateAfterChange<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>,
	value: FieldValue<T> | null | undefined
): void {
	const form = field.form;
	const wanted =
		field.hasValidationError ||
		field.activeValidationMode === 'change' ||
		(form !== undefined && form.submitCount > 0);
	if (!wanted || field.disabled) {
		// The value moved on and nothing validates it: a pending result belongs to the old value.
		if (int.validating) cancelValidation(int);
		return;
	}
	clearTimeout(int.changeTimer);
	int.changeTimer = undefined;
	const delay = field.activeValidationDebounce;
	if (delay > 0) {
		int.changeTimer = setTimeout(() => {
			int.changeTimer = undefined;
			if (!int.destroyed) field.validate(field.value);
		}, delay);
	} else {
		field.validate(value);
	}
}

function isFieldEmpty<T extends FieldType>(field: FieldStateImpl<T>, value: unknown): boolean {
	const definition = field.definition;
	if (definition) return definition.isEmpty(value);
	if (BOOLEAN_TYPES.has(field.type)) return value !== true;
	// A rating of zero stars is no rating.
	if (field.type === 'rating') return !value;
	// An address with none of its parts filled is no address.
	if (field.type === 'address') return isAddressEmpty(value as Address | null);
	return isEmptyValue(value);
}

function lengthMessage<T extends FieldType>(
	field: FieldStateImpl<T>,
	value: unknown
): string | null {
	if (typeof value !== 'string' || value.length === 0) return null;
	if (field.minLength !== undefined && value.length < field.minLength) {
		return field.messages.tooShort(field.minLength);
	}
	if (field.maxLength !== undefined && value.length > field.maxLength) {
		return field.messages.tooLong(field.maxLength);
	}
	return null;
}

/** Inside the field root, or inside a popup layer the field opened. */
function isWithin<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>,
	target: EventTarget | null
): target is Node {
	const root = field.rootNode;
	if (!root || !(target instanceof Node)) return false;
	if (root.contains(target)) return true;
	if (!int.theme?.layers) return false;
	for (const layer of int.theme.layers.open) {
		if (![...layer.nodes].some((node) => containsNode(node, target))) continue;
		for (let current: LayerHandle | null = layer; current; current = current.parent) {
			if ([...current.nodes].some((node) => root.contains(node))) return true;
		}
	}
	return false;
}

// A press inside a popup the field opened, or on a pressable part of the field, keeps focus
// parked; a press on its text or padding takes focus away.
function pressKeepsFocus<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>,
	target: EventTarget | null
): boolean {
	const root = field.rootNode;
	if (!root || !isWithin(field, int, target)) return false;
	if (!root.contains(target)) return true;
	const element = target instanceof Element ? target : target.parentElement;
	const pressable = element?.closest(PRESSABLE);
	return (
		pressable !== null && pressable !== undefined && pressable !== root && root.contains(pressable)
	);
}

function enterFocus<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>,
	root: HTMLElement
): void {
	int.focusWithin = true;
	if (!field.focused && !field.disabled) field.focused = true;
	// Leaving is judged at the document: focus can leave from a portaled popup, which the root
	// never hears about.
	const document = root.ownerDocument;
	// A press on a part of the field that takes no focus (a button in WebKit, a popup's
	// padding) parks focus on the body without leaving the field; the next press or focus
	// elsewhere decides.
	let pressInside = false;
	let parked = false;
	const onPointerDown = (event: PointerEvent) => {
		pressInside = pressKeepsFocus(field, int, event.target);
		if (parked && !pressInside) leaveFocus(field, int, true);
	};
	const onPointerUp = () => {
		setTimeout(() => (pressInside = false));
	};
	const onFocusIn = (event: FocusEvent) => {
		if (!isWithin(field, int, event.target)) leaveFocus(field, int, true);
		else parked = false;
	};
	const onFocusOut = (event: FocusEvent) => {
		if (!isWithin(field, int, event.target) || isWithin(field, int, event.relatedTarget)) return;
		if (event.relatedTarget === null && pressInside) parked = true;
		else leaveFocus(field, int, true);
	};
	int.stopWatchingFocus?.();
	document.addEventListener('pointerdown', onPointerDown, true);
	document.addEventListener('pointerup', onPointerUp, true);
	document.addEventListener('pointercancel', onPointerUp, true);
	// Through `on`: a focused control being removed sends these while the block removing it
	// runs, where Svelte refuses a state write from a plain listener.
	const stopFocusIn = on(document, 'focusin', onFocusIn, { capture: true });
	const stopFocusOut = on(document, 'focusout', onFocusOut, { capture: true });
	int.stopWatchingFocus = () => {
		document.removeEventListener('pointerdown', onPointerDown, true);
		document.removeEventListener('pointerup', onPointerUp, true);
		document.removeEventListener('pointercancel', onPointerUp, true);
		stopFocusIn();
		stopFocusOut();
		int.stopWatchingFocus = null;
	};
}

function leaveFocus<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>,
	touch: boolean
): void {
	int.focusWithin = false;
	int.stopWatchingFocus?.();
	if (field.focused) field.focused = false;
	if (!touch) return;
	field.touched = true;
	if (field.activeValidationMode !== 'blur') return;
	// A control may settle its value as it blurs (trimming): validate what it settled on.
	clearTimeout(int.blurTimer);
	int.blurTimer = setTimeout(() => {
		if (!int.destroyed && !int.focusWithin && !field.disabled) field.validate(field.value);
	});
}

// Runs a microtask after the control or the root left: focus that went with them is gone.
function releaseStaleFocus<T extends FieldType>(
	field: FieldStateImpl<T>,
	int: FieldInternal<T>
): void {
	if (!int.focusWithin && !field.focused) return;
	const root = field.rootNode;
	const active = root?.ownerDocument.activeElement ?? null;
	const stillFocused =
		root?.isConnected === true &&
		active !== null &&
		isWithin(field, int, active) &&
		!(active as HTMLElement).matches?.(':disabled');
	if (!stillFocused) leaveFocus(field, int, false);
}

export const createFieldState = <T extends FieldType>(options: FieldOptions<T>): FieldState<T> => {
	const group = getContext<FieldGroupState | undefined>(FIELD_GROUP_CONTEXT);
	const resolveMessages = useI18nResolver();
	// Focus that moves into a popup the field opened (a Select listbox, a date picker) stays inside
	// the field even though the popup is portaled elsewhere in the document.
	const theme = getContext<ThemeState | undefined>('entasisTheme');
	const field = new FieldStateImpl<T>(options, group, resolveMessages, theme);
	const formContext = getContext<FormState>('form');
	if (formContext) {
		field.form = formContext;
		onDestroy(formContext.registerField(field));
	}
	return field;
};
