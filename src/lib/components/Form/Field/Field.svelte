<script lang="ts" module>
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import {
		ARIA_READONLY_ROLES,
		ARIA_REQUIRED_ROLES,
		splitIds,
		TEXT_ENTRY_INPUT_TYPES
	} from './field.aria.js';
	// Presses on these keep their own behaviour instead of focusing the field's control.
	const INTERACTIVE =
		'a[href], button, input, select, textarea, label, summary, [contenteditable]:not([contenteditable="false"]), [tabindex], [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="radio"], [role="slider"], [role="option"], [role="tab"], [role="menuitem"]';

	const acceptsNativeReadOnly = (element: Element) =>
		element instanceof HTMLTextAreaElement ||
		(element instanceof HTMLInputElement && TEXT_ENTRY_INPUT_TYPES.has(element.type));

	const isTextEntry = (element: Element) =>
		acceptsNativeReadOnly(element) || (element as HTMLElement).isContentEditable;

	const roleOf = (element: Element): string | undefined => {
		const explicit = splitIds(element.getAttribute('role'))[0];
		if (explicit) return explicit;
		if (element instanceof HTMLTextAreaElement) return 'textbox';
		if (element instanceof HTMLSelectElement) {
			return element.multiple || element.size > 1 ? 'listbox' : 'combobox';
		}
		if (element instanceof HTMLInputElement) {
			if (element.type === 'checkbox') return 'checkbox';
			if (element.type === 'range') return 'slider';
			if (element.type === 'number') return 'spinbutton';
			if (TEXT_ENTRY_INPUT_TYPES.has(element.type)) return 'textbox';
		}
		return undefined;
	};

	const isNativeFormControl = (element: Element) =>
		element instanceof HTMLInputElement ||
		element instanceof HTMLSelectElement ||
		element instanceof HTMLTextAreaElement;

	const restoreAttribute = (element: Element, name: string, value: string | null) => {
		if (value === null) element.removeAttribute(name);
		else element.setAttribute(name, value);
	};

	// Sets an attribute and returns its undo. A control's own template can write the same
	// attribute (aria-readonly on Rating, aria-required on Switch); once that template removes it,
	// the undo must not bring back a value this effect captured earlier, so it only restores
	// while the attribute still holds what was set here.
	const claimAttribute = (element: Element, name: string, value: string) => {
		const initial = element.getAttribute(name);
		element.setAttribute(name, value);
		return () => {
			if (element.getAttribute(name) === value) restoreAttribute(element, name, initial);
		};
	};

	/**
	 * Attachment for a label that is not a native <label> (labelFor={false}): clicking it focuses
	 * the field's control without activating it, and leaves a text selection alone. A control that
	 * renders its own label outside Field's label slot (Switch's inline label) attaches it too.
	 */
	export const focusFromLabel =
		(field: { focusControl: () => boolean }): Attachment<HTMLElement> =>
		(labelNode) =>
			on(labelNode, 'click', (event) => {
				if (event.defaultPrevented) return;
				const target = event.target instanceof Element ? event.target : null;
				const interactive = target?.closest(INTERACTIVE);
				if (interactive && interactive !== labelNode && labelNode.contains(interactive)) return;
				const selection = labelNode.ownerDocument.getSelection();
				if (selection && !selection.isCollapsed && labelNode.contains(selection.anchorNode)) return;
				field.focusControl();
			});
</script>

<script lang="ts" generics="Type extends FieldType">
	import { BROWSER } from 'esm-env';
	import { untrack } from 'svelte';
	import Slot from '$lib/components/Slot/Slot.svelte';
	import type { FieldType, FieldProps } from './field.js';
	import { easingBezierStrings } from '$lib/transitions/easingFunctions.js';
	import { prefersReducedMotion } from '$lib/utils/motion.svelte.js';
	import { provideFieldGroup } from './field.state.svelte.js';
	import type { InputFieldProps } from './inputField.js';
	import { useFieldMotion, useFieldTheme } from './field.theme.js';
	import {
		fieldNativeForm,
		mirrorFieldForm,
		setFieldFormAttribute
	} from './fieldNativeForm.svelte.js';

	let {
		class: className = '',
		children,
		feedback,
		errorsContainer,
		description,
		helper,
		actions,
		error,
		suffix,
		label,
		prefix,
		footer,
		header,
		size = 'normal',
		density: densityProp,
		labelPosition = 'top',
		theme,
		field,
		as = 'div',
		anchor,
		labelFor = field.id,
		fieldAttrs,
		form,
		validationMode,
		validationDebounce,
		// An input spreads its own props here: these are its field's, not attributes of the root.
		/* eslint-disable @typescript-eslint/no-unused-vars */
		disabled,
		readOnly,
		messages,
		required,
		name,
		visible,
		onValidate,
		onValueChange,
		/* eslint-enable @typescript-eslint/no-unused-vars */
		...attachments
	}: FieldProps<Type> & { [Key in keyof InputFieldProps<Type>]: unknown } = $props();

	const density = $derived(densityProp ?? field.density);

	// Controls forward their `validationMode` and `validationDebounce` props here.
	untrack(() =>
		field.configureValidation({
			get mode() {
				return validationMode;
			},
			get debounce() {
				return validationDebounce;
			}
		})
	);

	// Hidden inputs rendered inside the field read the `form` prop through its controller.
	untrack(() => setFieldFormAttribute(field, () => form));

	// A fieldset Field is a group, like a FormGroup: a field rendered inside it shares its
	// disabled and read-only state.
	if (untrack(() => as) === 'fieldset') {
		provideFieldGroup({
			get disabled() {
				return field.disabled;
			},
			get readOnly() {
				return field.readOnly;
			}
		});
	}

	const classes = $derived(useFieldTheme(theme));
	// Errors fade and grow in. The duration and easing come from the Theme's motion tokens, which
	// are zero under reduced motion, so nothing animates then. Leaving is instant: a cleared error
	// must not linger in the accessibility tree.
	const resolveMotion = useFieldMotion();
	const errorMotion = $derived(resolveMotion(theme?.motion));
	const errorEnter: Attachment<HTMLElement> = (node) => {
		const { duration, easing } = errorMotion.in;
		if (!duration || prefersReducedMotion() || typeof node.animate !== 'function') return;
		const height = node.offsetHeight;
		const animation = node.animate(
			[
				{ opacity: 0, height: '0px', overflow: 'hidden' },
				{ opacity: 1, height: `${height}px`, overflow: 'hidden' }
			],
			{ duration, easing: easingBezierStrings[easing ?? 'cubicOut'], fill: 'none' }
		);
		return () => animation.cancel();
	};
	const resolvedLabelPosition = $derived(
		label || actions || header ? labelPosition : ('top' as const)
	);

	// Declared while rendering, so the ids a control references from its attributes are in the
	// server markup. A description or helper renders, with its id, unless a footer snippet
	// replaces them or an empty theme class leaves them without a wrapper to carry the id.
	untrack(() =>
		field.declareLayout(() => ({
			labelledBy: Boolean(label) && labelFor === false && as !== 'fieldset',
			description:
				Boolean(description) &&
				!footer &&
				Boolean(classes.description({ size, disabled: field.disabled })),
			helper:
				Boolean(helper) && !footer && Boolean(classes.helper({ size, disabled: field.disabled }))
		}))
	);

	// The fallback for a control that does not render `field.ariaAttrs` (a custom control that
	// spreads `controlAttrs`, a group): the attributes are written on its element once mounted.
	if (BROWSER) {
		$effect(() => {
			if (field.rendersAria) return;
			const control = field.node ?? field.rootNode;
			if (!control) return;

			const initialDescribedBy = control.getAttribute('aria-describedby');
			const initialLabelledBy = control.getAttribute('aria-labelledby');
			const undo: (() => void)[] = [];

			if (field.hasError) undo.push(claimAttribute(control, 'aria-invalid', 'true'));

			// The app's own ids come first, then the description, the helper and the errors.
			const fieldDescriptionIds = new Set([field.descriptionId, field.helperId, field.errorId]);
			const describedByIds = [
				...splitIds(initialDescribedBy).filter((id) => !fieldDescriptionIds.has(id)),
				...field.describedBy
			];
			if (describedByIds.length === 0) control.removeAttribute('aria-describedby');
			else control.setAttribute('aria-describedby', describedByIds.join(' '));

			// A control that declared its own labelledby (Switch's inline label) keeps it, and the label
			// id is listed once even then; only the id this effect adds is subject to removal. An
			// aria-label on the control names it instead of the field label.
			const labelledByIds = splitIds(initialLabelledBy);
			const namedByControl = Boolean(control.getAttribute('aria-label')?.trim());
			const linksLabel = label && labelFor === false && as !== 'fieldset' && !namedByControl;
			if (linksLabel && !labelledByIds.includes(field.labelId)) labelledByIds.push(field.labelId);
			if (labelledByIds.length === 0) control.removeAttribute('aria-labelledby');
			else control.setAttribute('aria-labelledby', labelledByIds.join(' '));

			// Native controls carry `required` themselves; a role-based control announces it.
			const role = roleOf(control);
			if (
				field.required &&
				!isNativeFormControl(control) &&
				role &&
				ARIA_REQUIRED_ROLES.has(role)
			) {
				undo.push(claimAttribute(control, 'aria-required', 'true'));
			}
			if (field.readOnly) {
				if (acceptsNativeReadOnly(control)) undo.push(claimAttribute(control, 'readonly', ''));
				else if (role && ARIA_READONLY_ROLES.has(role)) {
					undo.push(claimAttribute(control, 'aria-readonly', 'true'));
				}
			}

			return () => {
				for (const restore of undo) restore();
				restoreAttribute(control, 'aria-describedby', initialDescribedBy);
				restoreAttribute(control, 'aria-labelledby', initialLabelledBy);
			};
		});
	}

	const joinForm: Attachment<HTMLElement> = (root) => {
		const leave = untrack(() => fieldNativeForm(field)(root));
		if (form) {
			const mirrored = mirrorFieldForm(form)(root);
			return () => {
				if (typeof leave === 'function') leave();
				mirrored?.();
			};
		}
		return leave;
	};

	const labelClick: Attachment<HTMLElement> = (labelNode) => focusFromLabel(field)(labelNode);

	// A press on the container around a text control (its padding, an icon, a chip) focuses the
	// control instead of blurring it; buttons and other controls inside keep their own behaviour.
	const focusFromContainer = (event: MouseEvent & { currentTarget: HTMLElement }) => {
		if (event.button !== 0 || event.defaultPrevented || field.disabled) return;
		const control = field.node;
		const target = event.target;
		if (!control || !(target instanceof Element) || !isTextEntry(control)) return;
		if (control.contains(target)) return;
		const interactive = target.closest(INTERACTIVE);
		if (interactive && event.currentTarget.contains(interactive)) return;
		event.preventDefault();
		if (control.ownerDocument.activeElement !== control) control.focus();
	};
</script>

<!-- Suffixed id: the bare field.id belongs to the control element, so <label for={field.id}>
     resolves to it — a duplicate id here (first in tree order) would steal the label linkage. A
     fieldset is the control itself (a radio group, a set of checkboxes), so it takes the bare id:
     an id the author passes names the group. -->
<svelte:element
	this={as}
	data-label-position={resolvedLabelPosition}
	data-invalid={field.hasError ? '' : undefined}
	data-disabled={field.disabled ? '' : undefined}
	data-readonly={field.readOnly ? '' : undefined}
	data-focused={field.focused ? '' : undefined}
	data-filled={field.filled ? '' : undefined}
	data-dirty={field.dirty ? '' : undefined}
	data-touched={field.touched ? '' : undefined}
	data-validating={field.validating ? '' : undefined}
	{...as === 'fieldset' ? { disabled: field.disabled || undefined } : {}}
	class={classes.root({
		className,
		density,
		hasError: field.hasError,
		labelPosition: resolvedLabelPosition
	})}
	bind:this={field.rootNode}
	{...fieldAttrs}
	id={as === 'fieldset' ? field.id : `${field.id}-field`}
	{...attachments}
	{@attach joinForm}
>
	{#if label || actions || header}
		{#if as === 'fieldset'}
			<Slot
				as="legend"
				render={header}
				attrs={{ id: field.labelId }}
				class={classes.header({
					density,
					required: field.required,
					hasError: field.hasError,
					labelPosition: resolvedLabelPosition
				})}
			>
				<Slot
					as="span"
					class={classes.label({
						size,
						hasError: field.hasError,
						required: field.required,
						disabled: field.disabled
					})}
					render={label}
				/>
				{#if actions}
					<Slot class={classes.actions({ density })} render={actions} />
				{/if}
			</Slot>
		{:else if !header && !actions && typeof label === 'string'}
			{@const headerClass = classes.header({
				density,
				required: field.required,
				hasError: field.hasError,
				labelPosition: resolvedLabelPosition
			})}
			{@const labelClass = classes.label({
				size,
				hasError: field.hasError,
				required: field.required,
				disabled: field.disabled
			})}
			{#if headerClass}
				<div class={headerClass}>
					{#if labelClass}
						{#if labelFor === false}
							<span id={field.labelId} class={labelClass} {@attach labelClick}>{label}</span>
						{:else}
							<label id={field.labelId} for={labelFor} class={labelClass}>{label}</label>
						{/if}
					{:else}
						{label}
					{/if}
				</div>
			{:else if labelClass}
				{#if labelFor === false}
					<span id={field.labelId} class={labelClass} {@attach labelClick}>{label}</span>
				{:else}
					<label id={field.labelId} for={labelFor} class={labelClass}>{label}</label>
				{/if}
			{:else}
				{label}
			{/if}
		{:else}
			<Slot
				render={header}
				class={classes.header({
					density,
					required: field.required,
					hasError: field.hasError,
					labelPosition: resolvedLabelPosition
				})}
			>
				<Slot
					as={labelFor === false ? 'span' : 'label'}
					attrs={labelFor === false ? { id: field.labelId } : { id: field.labelId, for: labelFor }}
					class={classes.label({
						size,
						hasError: field.hasError,
						required: field.required,
						disabled: field.disabled
					})}
					render={label}
					{@attach labelFor === false ? labelClick : undefined}
				/>
				{#if actions}
					<Slot class={classes.actions({ density })} render={actions} />
				{/if}
			</Slot>
		{/if}
	{/if}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class={classes.inputContainer({
			density,
			hasError: field.hasError,
			labelPosition: resolvedLabelPosition
		})}
		data-webmcp-owned
		onmousedown={focusFromContainer}
		{@attach anchor}
	>
		<!-- Most fields have neither: an absent prefix or suffix mounts nothing and resolves no class. -->
		{#if prefix}
			<Slot render={prefix} class={classes.prefix({ density })} />
		{/if}
		{@render children()}
		{#if suffix}
			<Slot render={suffix} class={classes.suffix({ density })} />
		{/if}
	</div>
	{#if feedback}
		<div class={classes.feedback({ labelPosition: resolvedLabelPosition })}>
			{@render feedback()}
		</div>
	{/if}
	{#if description || helper || footer}
		<Slot render={footer} class={classes.footer({ density, labelPosition: resolvedLabelPosition })}>
			{#if description}
				<Slot
					class={classes.description({ size, disabled: field.disabled })}
					render={description}
					attrs={{ id: field.descriptionId }}
				/>
			{/if}
			{#if helper}
				<Slot
					class={classes.helper({ size, disabled: field.disabled })}
					render={helper}
					attrs={{ id: field.helperId }}
				/>
			{/if}
		</Slot>
	{/if}
	{#if field.hasError}
		<!-- One live-region model: an alert, announced when the errors appear. -->
		<Slot
			render={errorsContainer}
			class={classes.errorsContainer({ size, labelPosition: resolvedLabelPosition })}
			attrs={{ id: field.errorId, role: 'alert' }}
			{@attach errorEnter}
		>
			{#each field.errorMessages as err, index (index)}
				<Slot render={error} class={classes.error({ size })}>
					{err}
				</Slot>
			{/each}
		</Slot>
	{/if}
</svelte:element>
