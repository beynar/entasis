<script lang="ts" module>
	const SELECT_I18N = {
		selectOption: 'Select an option',
		options: 'Options',
		locale: 'en',
		search: 'Search',
		searchEllipsis: 'Search…',
		noResults: 'No results found.',
		close: 'Close',
		clear: 'Clear',
		selection: 'selection'
	} as const;
</script>

<script lang="ts" generics="Multiple extends boolean = false">
	import { createSearchInput } from '$lib/utils/searchInput.svelte.js';
	import { useDefaultDensity, useTheme } from '$lib/components/Theme/theme.state.svelte.js';
	import { BROWSER } from 'esm-env';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { on } from 'svelte/events';
	import Field from '../Field/Field.svelte';
	import FieldActionButton from '../Field/FieldActionButton.svelte';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { createFieldState, type FieldValidatorResult } from '../Field/field.state.svelte.js';
	import { resolveControlId } from '../Field/field.aria.js';
	import type { FieldValue } from '../Field/field.js';
	import type { SelectOption, SelectProps, SelectValue } from './select.props.js';
	import { useSelectTheme } from './select.theme.js';
	import { SelectState } from './select.state.svelte.js';
	import SelectOptionRow from './SelectOptionRow.svelte';
	import Popover from '../../Popover/Popover.svelte';
	import { popupOpenClaim } from '../../Popover/popover.claims.js';
	import ScrollArea from '../../ScrollArea/ScrollArea.svelte';
	import { caretDownIcon } from '../../Icons/caretDown.js';
	import { checkIcon } from '../../Icons/check.js';
	import { magnifyingGlassIcon } from '../../Icons/magnifyingGlass.js';
	import { xIcon } from '../../Icons/x.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { presence } from '$lib/utils/stateAttributes.js';

	let {
		defaultValue = null,
		value = $bindable(),
		errors = $bindable([]),
		focused = $bindable(false),
		open = $bindable(),
		defaultOpen = false,
		onOpenChange,
		onAfterOpen,
		onAfterClose,
		mobileSheet = false,
		required = false,
		placeholder,
		i18n,
		theme,
		disabled,
		readOnly,
		messages,
		name,
		id: idProp,
		size = 'normal',
		density: densityProp,
		onValidate,
		onValueChange,
		visible,
		items,
		item,
		filter,
		search = $bindable(),
		defaultSearch,
		onSearchChange,
		multiple = false as Multiple,
		formatValue,
		clearable = false,
		clearColor = 'danger',
		autocomplete,
		separators = true,
		alignItemWithTrigger = true,
		triggerAttrs,
		label,
		...rest
	}: SelectProps<Multiple> = $props();

	const density = $derived(useDefaultDensity(densityProp));
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, triggerAttrs, generatedId));
	let valueEl = $state<HTMLElement | null>(null);
	let listEl = $state<HTMLDivElement | null>(null);
	let viewportEl = $state<HTMLDivElement | null>(null);
	let contentEl = $state<HTMLDivElement | null>(null);
	const t = $derived(useScopedI18n(SELECT_I18N, i18n));
	const filterOptions = $derived(filter === true ? {} : filter || undefined);
	let searchEl = $state<HTMLInputElement | null>(null);
	const keepSearch = untrack(() => search !== undefined);
	const query = createBindableValue(
		() => search,
		(next) => {
			search = next;
		},
		() => defaultSearch ?? ''
	);
	const editSearch = (next: string) => {
		if (next === query.value) return;
		query.value = next;
		onSearchChange?.(next);
	};
	const searchInput = createSearchInput(() => query.value, editSearch);
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);

	type Value = FieldValue<'select' | 'select-multiple'>;
	const field = createFieldState<'select' | 'select-multiple'>({
		id,
		get value() {
			return value as Value | null | undefined;
		},
		set value(v) {
			value = v as SelectValue<Multiple> | undefined;
		},
		get errors() {
			return errors;
		},
		set errors(v: string[] | boolean) {
			errors = v;
		},
		get focused() {
			return focused;
		},
		set focused(v: boolean) {
			focused = v;
		},
		get onValueChange() {
			return onValueChange as ((value: Value | null) => void) | undefined;
		},
		get disabled() {
			return disabled;
		},
		set disabled(v: boolean | undefined) {
			disabled = v;
		},
		get readOnly() {
			return readOnly;
		},
		get messages() {
			return messages;
		},
		get required() {
			return required;
		},
		get name() {
			return name;
		},
		set name(v: string | undefined) {
			name = v;
		},
		get onValidate() {
			return onValidate as ((value: Value) => FieldValidatorResult) | undefined;
		},
		get visible() {
			return visible;
		},
		// Fixed for the life of the field: a Select does not change what it holds.
		type: untrack(() => multiple) ? 'select-multiple' : 'select'
	});

	const layout = useTheme();
	const sheet = $derived(mobileSheet && layout.isMobile);
	const select = new SelectState({
		get sheet() {
			return sheet;
		},
		id,
		get filter() {
			return filterOptions;
		},
		get search() {
			return query.value;
		},
		get locale() {
			return t.locale;
		},
		get items() {
			return items;
		},
		get value() {
			return field.value;
		},
		set value(v) {
			field.value = v as Value | null;
		},
		get multiple() {
			return multiple;
		},
		get disabled() {
			return field.disabled;
		},
		get readOnly() {
			return field.readOnly;
		},
		get triggerEl() {
			return field.node;
		},
		set triggerEl(_) {
			// field.node is owned by the bind:this below.
		},
		get alignItemWithTrigger() {
			return !sheet && alignItemWithTrigger;
		},
		get valueEl() {
			return valueEl;
		},
		get listEl() {
			return listEl;
		},
		get viewportEl() {
			return viewportEl;
		},
		get contentEl() {
			return contentEl;
		},
		openState: {
			get: () => openState.value,
			set: (next) => {
				openState.value = next;
			}
		},
		get onOpenChange() {
			return onOpenChange;
		}
	});

	const classes = $derived(useSelectTheme(theme));

	// What the trigger shows for the selection: the option's label, or `formatValue` of the
	// selected options (the default lists two labels and counts the rest).
	const defaultFormat = (options: SelectOption[]) =>
		options
			.slice(0, 2)
			.map((option) => option.label)
			.join(', ') + (options.length > 2 ? ` +${options.length - 2}` : '');
	const hasValue = $derived(select.selectedOptions.length > 0);
	const valueText = $derived(
		!hasValue
			? undefined
			: multiple
				? (formatValue ?? defaultFormat)(select.selectedOptions)
				: select.selectedOption?.label
	);

	// A `<label for>` elsewhere on the page names the trigger (see `id`): the placeholder fallback
	// below must not override it, and a click on it focuses the trigger without opening the list.
	// Only an unlabelled Select looks: `labels` scans the document.
	let externallyLabelled = $state(false);
	if (BROWSER) {
		$effect(() => {
			const node = field.node as HTMLButtonElement | null;
			if (label || triggerAttrs?.['aria-labelledby'] || !node) {
				externallyLabelled = false;
				return;
			}
			const labels = Array.from(node.labels ?? []);
			externallyLabelled = labels.length > 0;
			const stops = labels.map((element) => on(element, 'click', () => select.noteLabelClick()));
			return () => stops.forEach((stop) => stop());
		});
	}
	// The trigger names itself only when nothing else does: no field label, no labelledby, no
	// external <label for>.
	const triggerLabel = $derived(
		triggerAttrs?.['aria-label'] ??
			(label || triggerAttrs?.['aria-labelledby'] || externallyLabelled
				? undefined
				: (placeholder ?? t.selectOption))
	);

	// What a browser autofill can name: the options that can be chosen.
	const autofillOptions = $derived(select.flatOptions.filter((option) => !option.disabled));
</script>

{#snippet checkMark()}
	{@render checkIcon({})}
{/snippet}

<Popover
	haspopup="listbox"
	{mobileSheet}
	mobileSheetSizeTransition={false}
	label={sheet ? (typeof label === 'string' ? label : triggerLabel || t.options) : undefined}
	closeOnClickOutside={sheet}
	closeOnEscape={sheet}
	onOpenChange={(open, details) => {
		if (!open && !select.close(details)) details.cancel();
	}}
	focusOnClose={sheet ? () => field.node ?? true : undefined}
	focusOnOpen={filterOptions ? 'first' : false}
	fitTrigger
	position="bottom"
	positionPanel={sheet ? undefined : select.positionPanel}
	size="small"
	transition={sheet
		? undefined
		: {
				in: { scale: 1, opacity: 0 },
				out: { scale: 1, opacity: 0 }
			}}
	open={select.isOpen}
	onAfterOpen={() => onAfterOpen?.()}
	onAfterClose={() => {
		if (filterOptions && !keepSearch && !select.isOpen) query.value = '';
		onAfterClose?.();
	}}
>
	<!-- The trigger or search field owns virtual focus. A screen reader can also move
	     focus directly into the listbox without closing the panel. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={contentEl}
		class={classes.content({ size, filter: !!filterOptions })}
		onmousedown={(event) => {
			// Keep virtual focus while clicking rows or scrolling. The input owns its caret.
			if (event.target !== searchEl) event.preventDefault();
		}}
		onfocusin={() => {
			field.focused = true;
		}}
		onfocusout={(event) => {
			if (!select.contains(event.relatedTarget)) field.focused = false;
			if (!sheet) select.onPanelFocusOut(event);
		}}
		onkeydown={sheet ? undefined : select.onPanelKeydown}
	>
		{#if filterOptions}
			<div class={classes.search({ size })}>
				{@render magnifyingGlassIcon({ class: classes.searchIcon({ size }) })}
				<input
					bind:this={searchEl}
					class={classes.searchInput({ size })}
					type="text"
					role="searchbox"
					data-1p-ignore
					autocomplete="off"
					autocapitalize="off"
					autocorrect="off"
					spellcheck="false"
					aria-label={filterOptions.label ?? filterOptions.placeholder ?? t.search}
					aria-controls={select.listboxId}
					aria-activedescendant={select.nav.activeDescendant}
					placeholder={filterOptions.placeholder ?? t.searchEllipsis}
					bind:value={searchInput.read, searchInput.write}
					oncompositionstart={searchInput.start}
					oncompositionend={searchInput.end}
					onblur={searchInput.end}
					onkeydown={select.onSearchKeydown}
				/>
				{#if query.value}
					<FieldActionButton
						{size}
						label={t.clear}
						prefix={xIcon}
						onclick={() => {
							editSearch('');
							searchEl?.focus({ preventScroll: true });
						}}
					/>
				{/if}
			</div>
		{/if}
		<!-- The scroll viewport is the listbox: it owns the scrolling and its options are the nodes
		     the accessibility tree lists under it (groups only for labelled sets). The trigger's
		     active-descendant navigation scrolls the highlighted option into view, so the viewport
		     takes no tab stop of its own. -->
		<ScrollArea
			bind:ref={listEl}
			bind:viewportRef={viewportEl}
			viewportAttrs={{
				id: select.listboxId,
				role: 'listbox',
				'aria-activedescendant': sheet && !filterOptions ? select.nav.activeDescendant : undefined,
				'data-autofocus': sheet && !filterOptions ? '' : undefined,
				onkeydown:
					sheet && !filterOptions
						? (event: KeyboardEvent) => {
								if (event.key !== 'Escape' && event.key !== 'Tab') select.onTriggerKeydown(event);
							}
						: undefined,
				'aria-label': t.options,
				'aria-multiselectable': multiple ? true : undefined,
				tabindex: sheet && !filterOptions ? 0 : -1,
				class: classes.listbox()
			}}
			scrollOnEdges
			type="auto"
			class={classes.list({ dropdown: select.dropdown })}
		>
			{#each select.renderGroups as group, groupIndex (groupIndex)}
				{#if separators && groupIndex > 0}
					<!-- Decorative divider between groups: the groups already convey the structure. -->
					<div role="presentation" class={classes.separator({ size })}></div>
				{/if}
				<!-- Only a labelled set is a group; bare options sit directly under the listbox. -->
				<div
					role={group.label ? 'group' : undefined}
					aria-label={group.label}
					class={classes.group({ size })}
				>
					{#if group.label}
						<div aria-hidden="true" class={classes.groupLabel({ size })}>{group.label}</div>
					{/if}
					{#each group.items as option (option.value)}
						<SelectOptionRow
							id={select.optionId(option.value)}
							{option}
							{item}
							{size}
							{density}
							highlighted={select.nav.highlighted === option.value}
							selected={select.isSelected(option.value)}
							disabled={!!option.disabled}
							check={checkMark}
							onactivate={(event) => select.activate(option.value, event)}
							onhover={(event) => {
								if (!option.disabled) select.nav.pointerHighlight(option.value, event);
							}}
						/>
					{/each}
				</div>
			{/each}
		</ScrollArea>
		{#if filterOptions && !select.renderGroups.some((group) => group.items.length)}
			<div role="status" class={classes.empty({ density })}>{t.noResults}</div>
		{/if}
		<!-- For touch screen-reader users, who have no Escape key and reach the panel by swiping. -->
		<button
			type="button"
			tabindex={sheet ? 0 : -1}
			class={sheet ? classes.sheetClose() : 'sr-only'}
			onclick={select.onCloseButton}
		>
			{t.close}
		</button>
	</div>
	{#snippet trigger(popover)}
		<Field
			{field}
			anchor={popover.reference}
			{label}
			{size}
			{density}
			labelFor={false}
			theme={{
				...(theme || {}),
				inputContainer: {
					...(theme?.inputContainer || {}),
					base: classes.inputContainer({
						class: theme?.inputContainer?.base,
						size,
						disabled: field.disabled
					})
				}
			}}
			{...rest}
		>
			<button
				{...triggerAttrs}
				type="button"
				{id}
				bind:this={field.node}
				role="combobox"
				aria-haspopup="listbox"
				aria-expanded={select.isOpen}
				aria-controls={select.isOpen ? select.listboxId : undefined}
				aria-activedescendant={select.isOpen && !filterOptions
					? select.nav.activeDescendant
					: undefined}
				aria-label={triggerLabel}
				{...field.ariaAttrs({ role: 'combobox', label: triggerLabel, attrs: triggerAttrs })}
				data-placeholder={hasValue ? undefined : ''}
				data-readonly={presence(field.readOnly)}
				data-disabled={presence(field.disabled)}
				{@attach popupOpenClaim(select.isOpen)}
				disabled={field.disabled}
				class={classes.input({ size, disabled: field.disabled })}
				onpointerdown={(event) => {
					triggerAttrs?.onpointerdown?.(event);
					select.onTriggerPointerDown(event);
				}}
				onclick={(event) => {
					triggerAttrs?.onclick?.(event);
					if (event.defaultPrevented) return;
					if (select.consumeLabelClick()) field.node?.focus();
					else select.toggle({ reason: 'trigger-press', event });
				}}
				onkeydown={(event) => {
					triggerAttrs?.onkeydown?.(event);
					if (!event.defaultPrevented) select.onTriggerKeydown(event);
				}}
				onfocus={(event) => {
					field.focused = true;
					triggerAttrs?.onfocus?.(event);
				}}
				onblur={(event) => {
					if (!select.contains(event.relatedTarget)) field.focused = false;
					if (!sheet) select.onTriggerBlur(event);
					triggerAttrs?.onblur?.(event);
				}}
			>
				<span bind:this={valueEl} class={classes.value({ size, placeholder: !hasValue })}>
					{valueText ?? placeholder ?? t.selectOption}
				</span>
				{@render caretDownIcon({ class: classes.triggerIcon({ size }) })}
			</button>
			{#if name || required || (autocomplete && !multiple)}
				<!-- Beside the trigger, not in it: what a native form submits (one input per value), what a
				     browser autofills, and the stand-in that blocks a native submit while a required Select
				     is empty. -->
				<FieldHiddenInputs
					{field}
					value={field.value}
					autocomplete={multiple ? undefined : autocomplete}
					options={autofillOptions}
				/>
			{/if}
			{#if clearable && hasValue && !field.readOnly && !field.disabled}
				<FieldActionButton
					{size}
					color={clearColor}
					class="relative"
					label={`${t.clear} ${t.selection}`}
					prefix={xIcon}
					onclick={() => {
						select.clear();
						field.node?.focus();
					}}
				/>
			{/if}
		</Field>
	{/snippet}
</Popover>
