<script lang="ts">
	import { checkIcon } from '$lib/components/Icons/check.js';
	import IconSwap from '$lib/transitions/IconSwap.svelte';
	import { minusIcon } from '$lib/components/Icons/minus.js';
	import Slot from '../../Slot/Slot.svelte';
	import type { Slot as SlotContent } from '../../Slot/slot.js';
	import type { CheckboxMode } from './checkboxesInput.props.js';
	import type { useCheckboxesInputTheme } from './checkboxesInput.theme.js';
	import type { Sizes } from '$lib/types/theme.js';
	import type { FieldButtonAttributes } from '../Field/field.js';

	type CheckboxLineClasses = ReturnType<typeof useCheckboxesInputTheme>;

	let {
		id,
		checked = false,
		indeterminate = false,
		disabled = false,
		readOnly = false,
		mode = 'normal',
		size = 'normal',
		standalone = false,
		label,
		description,
		classes,
		ref = $bindable(null),
		onCheckedChange,
		onFocus,
		onBlur,
		onEnter,
		attrs,
		controls
	}: {
		id: string;
		checked?: boolean;
		indeterminate?: boolean;
		disabled?: boolean;
		readOnly?: boolean;
		mode?: CheckboxMode | 'control';
		size?: Sizes;
		/** A lone Checkbox rather than a row of an option list: box flush with the row start. */
		standalone?: boolean;
		label?: SlotContent;
		description?: SlotContent;
		classes: CheckboxLineClasses;
		ref?: HTMLElement | null;
		onCheckedChange: (checked: boolean) => void;
		onFocus?: () => void;
		onBlur?: () => void;
		/** A plain Enter key press, after the consumer's own `onkeydown`; Enter never toggles. */
		onEnter?: (event: KeyboardEvent & { currentTarget: HTMLButtonElement }) => void;
		/** Ids of the elements this row controls (a select-all row lists its options). */
		controls?: string;
		/** Native attributes from the owner's `inputAttrs`; its handlers run before the built-in ones. */
		attrs?: FieldButtonAttributes;
	} = $props();

	// A mixed checkbox is not checked yet, so its next state is the opposite of the boolean it
	// holds: a mixed row that already holds `true` turns off instead of doing nothing.
	const toggle = () => {
		if (disabled) return;
		onCheckedChange(!checked);
	};

	// One derived for everything that names the row: these change together, and a table mounts one
	// checkbox per row.
	const names = $derived.by(() => {
		// `control` is the compact, label-less checkbox: a string name is spoken rather than painted,
		// so the row keeps its accessible name without growing visible text.
		const hiddenLabel = mode === 'control' && typeof label === 'string' ? label : undefined;
		// The painted label names the row and the description describes it, so the description does
		// not become part of the accessible name. An `aria-label` from `inputAttrs` names the row
		// instead of the label; an `aria-labelledby` there wins over both.
		// Not `${id}-label` and `${id}-description`: those are Field's own ids, which Field manages.
		const labelId = `${id}-item-label`;
		const descriptionId = `${id}-item-description`;
		const own = attrs?.['aria-describedby'];
		const describedBy = description ? (own ? `${own} ${descriptionId}` : descriptionId) : own;
		return {
			hiddenLabel,
			labelId,
			descriptionId,
			labelledBy:
				attrs?.['aria-labelledby'] ??
				(label && !hiddenLabel && !attrs?.['aria-label'] ? labelId : undefined),
			// Only spread when there is something to say. An `aria-describedby={undefined}` in the
			// template would make Svelte own the attribute and remove what Field wrote for the helper,
			// the description and the errors on the next attribute update (the first toggle).
			describedBy: describedBy ? { 'aria-describedby': describedBy } : undefined
		};
	});

	// The icons come with the first mark and stay for the transitions after it: a box that was
	// never checked has nothing to show, and five elements less in every row of a table.
	let marked = false;
	const drawn = $derived.by(() => {
		if (checked || indeterminate) marked = true;
		return marked;
	});
</script>

<button
	{...attrs}
	bind:this={ref}
	{id}
	type="button"
	role="checkbox"
	aria-label={names.hiddenLabel ?? attrs?.['aria-label']}
	aria-labelledby={names.labelledBy}
	{...names.describedBy}
	aria-controls={controls}
	aria-checked={indeterminate ? 'mixed' : checked}
	aria-readonly={readOnly || undefined}
	{disabled}
	data-readonly={readOnly ? '' : undefined}
	data-state={indeterminate ? 'mixed' : checked ? 'checked' : 'unchecked'}
	onclick={(event) => {
		attrs?.onclick?.(event);
		if (!event.defaultPrevented) toggle();
	}}
	onfocus={(event) => {
		attrs?.onfocus?.(event);
		onFocus?.();
	}}
	onblur={(event) => {
		attrs?.onblur?.(event);
		onBlur?.();
	}}
	onkeydown={(event) => {
		attrs?.onkeydown?.(event);
		if (!event.defaultPrevented) onEnter?.(event);
	}}
	class={classes.checkboxesInputItem({ mode, checked, disabled, size, readOnly, standalone })}
>
	<div
		class={classes.checkboxesInputItemTrack({
			mode,
			checked: checked || indeterminate,
			disabled,
			size,
			standalone
		})}
	></div>

	<div
		class={classes.checkboxesInputItemThumb({
			checked: checked || indeterminate,
			mode,
			disabled,
			size,
			standalone
		})}
	>
		{#if drawn}
			<IconSwap swapped={indeterminate} class="size-full">
				{#snippet from()}{@render checkIcon({ size: 40 })}{/snippet}
				{#snippet to()}{@render minusIcon({ size: 40 })}{/snippet}
			</IconSwap>
		{/if}
	</div>

	{#if label && !names.hiddenLabel}
		<Slot
			render={label}
			attrs={{ id: names.labelId }}
			class={classes.checkboxesInputItemLabel({ size })}
		/>
	{/if}
	{#if description}
		<Slot
			render={description}
			attrs={{ id: names.descriptionId }}
			class={classes.checkboxesInputItemDescription({ mode, checked })}
		/>
	{/if}
</button>
