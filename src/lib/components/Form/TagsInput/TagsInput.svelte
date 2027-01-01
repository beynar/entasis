<script lang="ts" module>
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { COMBOBOX_STATE_I18N } from '../Combobox/combobox.state.svelte.js';
	import { TAG_TOOLBAR_I18N } from './TagToolbar.svelte';

	const I18N = { ...COMBOBOX_STATE_I18N, ...TAG_TOOLBAR_I18N };
</script>

<script lang="ts">
	import { isCompositionKey } from '$lib/utils/keyboard.js';
	import { useDefaultDensity } from '$lib/components/Theme/theme.state.svelte.js';
	import Field from '../Field/Field.svelte';
	import { resolveControlId } from '../Field/field.aria.js';
	import FieldHiddenInputs from '../Field/FieldHiddenInputs.svelte';
	import { createFieldState } from '../Field/field.state.svelte.js';
	import type { TagsInputProps } from './tagsInput.props.js';
	import type { ComboboxOption } from '../Combobox/combobox.props.js';
	import TagToolbar from './TagToolbar.svelte';

	import type { PopoverApi } from '../../Popover/popover.api.js';
	import { useTagsInputTheme } from './tagsInput.theme.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import { useDirection } from '$lib/utils/useDirection.svelte.js';
	import { flattenItems } from '../Combobox/combobox.items.js';
	import { ComboboxController } from '../Combobox/combobox.state.svelte.js';
	import ComboboxPopup from '../Combobox/ComboboxPopup.svelte';
	import { untrack } from 'svelte';
	import { boundDefault } from '$lib/utils/state.svelte.js';
	import { SvelteMap } from 'svelte/reactivity';

	let {
		defaultValue = null,
		value = $bindable(),
		searchValue = $bindable(''),
		errors = $bindable([]),
		loading = $bindable(false),
		focused = $bindable(false),
		open = $bindable(),
		defaultOpen = false,
		onOpenChange,
		onAfterOpen,
		onAfterClose,
		mobileSheet = false,
		required = false,
		size = 'normal',
		density: densityProp,
		placeholder = '',
		items,
		customTags = false,
		maxTags,
		keepSearchOnSelect = false,
		openOnFocus,
		showAllOnFocus = false,
		filter,
		limit,
		autoHighlight,
		loop,
		onHighlightChange,
		separators = true,
		item,
		getValueOption,
		loadingText,
		noOptionsText,
		i18n,
		theme,
		disabled,
		readOnly,
		messages,
		name,
		onValidate,
		onValueChange,
		visible,
		prefix,
		suffix,
		description,
		id: idProp,
		...rest
	}: TagsInputProps = $props();

	const density = $derived(useDefaultDensity(densityProp));
	if (value === undefined) value = untrack(() => boundDefault(defaultValue));

	const generatedId = $props.id();
	const id = untrack(() => resolveControlId(idProp, undefined, generatedId));
	const t = $derived(useScopedI18n(I18N, i18n));
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);

	// Session cache of options resolved from the dropdown or getValueOption, used for label lookup.
	const optionCache = new SvelteMap<string, ComboboxOption>();

	const field = createFieldState({
		id,
		get value() {
			return value;
		},
		set value(v) {
			value = v;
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
		onValueChange: (v) => {
			onValueChange?.(v ?? []);
		},
		get disabled() {
			return disabled;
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
		get onValidate() {
			return onValidate;
		},
		get visible() {
			return visible;
		},
		type: 'tag'
	});

	// null is treated as empty.
	const tags = $derived(field.value ?? []);
	const hasItems = $derived(items !== undefined);
	const atMaxTags = $derived(maxTags !== undefined && tags.length >= maxTags);
	// Tags can be removed while the field is editable; a disabled or read-only field keeps them
	// as plain text, with no remove buttons to tab to.
	const removable = $derived(!field.disabled && !field.readOnly);

	const controller = new ComboboxController({
		mobileSheet: () => mobileSheet,
		id,
		field,
		items: () => items,
		filter: () => filter,
		limit: () => limit,
		// Options already selected are left out of the dropdown.
		exclude: (option) => tags.includes(option.value),
		messages: () => t,
		loadingText: () => loadingText,
		noOptionsText: () => noOptionsText,
		query: {
			get: () => searchValue,
			set: (next) => {
				searchValue = next;
			}
		},
		loading: {
			get: () => loading,
			set: (next) => {
				loading = next;
			}
		},
		open: {
			get: () => openState.value,
			set: (next) => {
				openState.value = next;
			}
		},
		onOpenChange: () => onOpenChange,
		openOnFocus: () => openOnFocus ?? showAllOnFocus,
		// With free text allowed, Enter adds what was typed unless an option was highlighted by hand.
		autoHighlight: () => autoHighlight ?? (customTags ? false : 'always'),
		loop: () => loop,
		onHighlightChange: () => onHighlightChange,
		onSelect: (option) => {
			optionCache.set(option.value, option);
			addTag(option.value, { keepQuery: keepSearchOnSelect });
			// Focus stays in the input so multi-select can continue (differs from Combobox).
		}
	});

	// Resolve a tag's display label: static items, then session cache, else the raw value.
	const labelFor = (tagValue: string) => {
		if (Array.isArray(items)) {
			const staticOption = flattenItems(items).find((option) => option.value === tagValue);
			if (staticOption) return staticOption.label;
		}
		return optionCache.get(tagValue)?.label ?? tagValue;
	};

	// Add a tag value. Duplicates are never added (a duplicate add just clears the search),
	// and adds are ignored once maxTags is reached. Always assigns a fresh array.
	const addTag = (tagValue: string, { keepQuery = false }: { keepQuery?: boolean } = {}) => {
		const trimmed = tagValue.trim();
		if (!trimmed || field.disabled || field.readOnly) return;
		if (!keepQuery) searchValue = '';
		if (atMaxTags) return;
		if (tags.includes(trimmed)) return;
		field.setValue([...tags, trimmed]);
	};

	// Remove a tag value. Always assigns a fresh array.
	const removeTag = (tagValue: string) => {
		if (field.disabled || field.readOnly) return;
		field.setValue(tags.filter((tag) => tag !== tagValue));
	};

	const direction = useDirection(() => field.node);
	let fieldTags = $state<ReturnType<typeof TagToolbar>>();
	let sheetTags = $state<ReturnType<typeof TagToolbar>>();

	const onKeydown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || controller.input.composing || isCompositionKey(event)) return;
		const input = event.currentTarget as HTMLInputElement;
		// Backspace on an empty input removes the last tag.
		if (event.key === 'Backspace') {
			if (!searchValue && tags.length > 0) removeTag(tags[tags.length - 1]);
			return;
		}

		// The arrow toward the tags, at the start of the text, steps into them.
		const towardTags = direction() === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
		if (
			event.key === towardTags &&
			removable &&
			tags.length > 0 &&
			!event.shiftKey &&
			input.selectionStart === 0 &&
			input.selectionEnd === 0
		) {
			event.preventDefault();
			(sheetTags ?? fieldTags)?.focusLast();
			return;
		}

		// Enter adds free text in free mode (no items) or when customTags is enabled, unless an
		// option is highlighted.
		const canAddCustom = !hasItems || customTags;
		if (event.key === 'Enter') {
			const optionHighlighted = controller.expanded && controller.nav.highlighted !== undefined;
			if (!optionHighlighted && canAddCustom && searchValue.trim() && removable) {
				event.preventDefault();
				addTag(searchValue);
				return;
			}
		}
		controller.onKeydown(event);
	};

	// Resolve labels for values the options don't name (pre-filled tags, tags set from outside).
	// Plain set on purpose: bookkeeping for the effect below, not state anything renders.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const requested = new Set<string>();
	$effect(() => {
		if (!getValueOption) return;
		const unnamed = tags.filter((tag) => !optionCache.has(tag));
		untrack(() => {
			for (const tagValue of unnamed) {
				if (requested.has(tagValue)) continue;
				requested.add(tagValue);
				void Promise.resolve(getValueOption(tagValue)).then((option) => {
					if (option) optionCache.set(option.value, option);
				});
			}
		});
	});

	const classes = $derived(useTagsInputTheme(theme));
</script>

{#snippet tagsList(sheet = false)}
	<TagToolbar
		{tags}
		{removable}
		{labelFor}
		{removeTag}
		{size}
		{classes}
		{t}
		{direction}
		input={sheet ? controller.sheetInput : field.node}
		bind:this={
			() => (sheet ? sheetTags : fieldTags),
			(node) => {
				if (sheet) sheetTags = node;
				else fieldTags = node;
			}
		}
	/>
{/snippet}

{#snippet fieldView(popover: PopoverApi | null)}
	<Field
		{density}
		{field}
		{size}
		{description}
		{prefix}
		{suffix}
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
		anchor={popover?.reference}
	>
		{@render tagsList()}
		<input
			data-1p-ignore
			{...field.ariaAttrs({ role: hasItems ? 'combobox' : 'textbox', native: 'text' })}
			type="text"
			{id}
			bind:value={controller.input.read, controller.input.write}
			oncompositionstart={controller.input.start}
			oncompositionend={(event) => controller.endComposition(event)}
			onblur={controller.input.end}
			{placeholder}
			bind:this={field.node}
			bind:focused={field.focused}
			disabled={field.disabled}
			role={hasItems ? 'combobox' : undefined}
			aria-expanded={hasItems ? controller.expanded : undefined}
			aria-controls={hasItems && controller.expanded ? controller.listboxId : undefined}
			aria-autocomplete={hasItems ? 'list' : undefined}
			aria-activedescendant={hasItems ? controller.activeDescendant : undefined}
			aria-haspopup={hasItems ? 'listbox' : undefined}
			aria-invalid={hasItems
				? controller.error !== null || field.hasError
				: field.hasError || undefined}
			autocomplete="off"
			class={classes.input({ size, disabled: field.disabled })}
			oninput={(event) => controller.onInput(event)}
			onkeydown={onKeydown}
			onfocus={(event) => controller.onFocus(event)}
			onpointerdown={() => controller.onPointerDown()}
			onclick={(event) => controller.onClick(event)}
		/>
		<!-- The search box holds a draft: the tags are what a native form submits, one per tag. -->
		<FieldHiddenInputs {field} value={tags} />
		{#if hasItems}
			<!-- Persistent, so it exists before the first announcement: result counts and status. -->
			<span class="sr-only" {...controller.announcer.regionAttrs}>
				{controller.announcer.message}
			</span>
		{/if}
	</Field>
{/snippet}

{#if hasItems}
	<ComboboxPopup
		label={typeof rest.label === 'string' ? rest.label : undefined}
		{onAfterOpen}
		{onAfterClose}
		{controller}
		{classes}
		{size}
		{density}
		{separators}
		{item}
		{i18n}
		onSheetKeydown={onKeydown}
	>
		{#snippet selection()}{@render tagsList(true)}{/snippet}
		{#snippet trigger(popover: PopoverApi)}
			{@render fieldView(popover)}
		{/snippet}
	</ComboboxPopup>
{:else}
	{@render fieldView(null)}
{/if}
