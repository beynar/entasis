<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		commandPalette: en.commandPalette,
		commandPlaceholder: en.commandPlaceholder,
		commands: en.commands,
		failedToLoadOptions: en.failedToLoadOptions,
		loadingEllipsis: en.loadingEllipsis,
		locale: en.locale,
		noResults: en.noResults,
		resultsCount: en.resultsCount,
		retry: en.retry
	};
</script>

<script lang="ts" generics="Value extends string = string">
	import { createSearchInput } from '$lib/utils/searchInput.svelte.js';
	import { useWebMCPExposure } from '$lib/utils/webmcp/webmcp.exposure.svelte.js';
	import { commandDialogTheme } from './command.dialog.theme.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import type { CommandGroup, CommandItem, CommandProps } from './command.props.js';
	import { useCommandTheme } from './command.theme.js';
	import { CommandState } from './command.state.svelte.js';
	import Button from '../Button/Button.svelte';
	import Stepper from '../Stepper/Stepper.svelte';
	import type { StepperApi } from '../Stepper/stepper.props.js';
	import Breadcrumbs from '../Breadcrumbs/Breadcrumbs.svelte';
	import Dialog from '../Dialog/Dialog.svelte';
	import type { DialogApi } from '../Dialog/dialog.api.js';
	import Slot from '../Slot/Slot.svelte';
	import CommandList from './CommandList.svelte';
	import { magnifyingGlassIcon } from '../Icons/magnifyingGlass.js';
	import { useDefaultDensity } from '../Theme/theme.state.svelte.js';
	import { useResultAnnouncer } from '$lib/utils/useLiveAnnouncer.svelte.js';

	let {
		items,
		dialog = false,
		open = $bindable(),
		defaultOpen = false,
		onOpenChange,
		onAfterOpen,
		onAfterClose,
		shortcut = false,
		title,
		closeOnSelect = true,
		value = $bindable(),
		defaultValue = null,
		onValueChange,
		search = $bindable(),
		defaultSearch = '',
		onSearchChange,
		placeholder,
		showInput = true,
		shouldFilter = true,
		filter,
		rank = true,
		limit,
		autoHighlight,
		loop,
		onSelect,
		onHighlightChange,
		empty,
		item,
		trigger,
		footer,
		size = 'normal',
		density: densityProp,
		class: className,
		theme,
		tool,
		...attachments
	}: CommandProps<Value> = $props();

	let stepper = $state<StepperApi<number>>();
	const density = $derived(useDefaultDensity(densityProp));
	const openState = createBindableValue(
		() => open,
		(next) => {
			open = next;
		},
		() => defaultOpen
	);
	const valueState = createBindableValue<Value | null>(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue
	);
	const searchState = createBindableValue(
		() => search,
		(next) => {
			search = next;
		},
		() => defaultSearch
	);

	const id = $props.id();
	const t = $derived(useScopedI18n(I18N));

	const command = new CommandState<Value>({
		id,
		get locale() {
			return t.locale;
		},
		get items() {
			return items;
		},
		get dialog() {
			return dialog;
		},
		get isOpen() {
			return openState.value;
		},
		set isOpen(value) {
			openState.value = value;
		},
		get value() {
			return valueState.value;
		},
		set value(nextValue) {
			valueState.value = nextValue;
		},
		get search() {
			return searchState.value;
		},
		set search(nextSearch) {
			searchState.value = nextSearch;
		},
		get visualDepth() {
			return stepper?.visualStep;
		},
		get shortcut() {
			return shortcut;
		},
		get closeOnSelect() {
			return closeOnSelect;
		},
		get shouldFilter() {
			return shouldFilter;
		},
		get filter() {
			return filter;
		},
		get rank() {
			return rank;
		},
		get limit() {
			return limit;
		},
		get autoHighlight() {
			return autoHighlight;
		},
		get loop() {
			return loop;
		},
		get onOpenChange() {
			return onOpenChange;
		},
		get onValueChange() {
			return onValueChange;
		},
		get onSearchChange() {
			return onSearchChange;
		},
		get onSelect() {
			return onSelect;
		},
		get onHighlightChange() {
			return onHighlightChange;
		}
	});

	const searchInput = createSearchInput(() => searchState.value, command.setSearch);
	const classes = $derived(useCommandTheme(theme));
	const resolvedTitle = $derived(title ?? t.commandPalette);
	const resolvedPlaceholder = $derived(placeholder ?? t.commandPlaceholder);
	const resolvedEmpty = $derived(empty ?? t.noResults);
	const resolvedEmptyText = $derived(
		command.loading
			? t.loadingEllipsis
			: command.failed
				? t.failedToLoadOptions
				: typeof empty === 'string'
					? empty
					: t.noResults
	);

	// A Button's `onclick={open}` hands its click event over: the change is then a trigger press.
	const slotPayload = {
		open: (event?: Event) => command.open(event ? { reason: 'trigger-press', event } : undefined),
		close: (event?: Event) => command.close(event ? { reason: 'close-press', event } : undefined)
	};

	// Result counts and the empty state reach screen readers through one persistent region,
	// announced after typing settles (a region that mounts already filled is skipped).
	const announcer = useResultAnnouncer(id, () => {
		if (command.isEmpty) return resolvedEmptyText;
		const searching = searchState.value.trim() !== '';
		const remote = typeof command.parents.at(-1)?.children === 'function';
		return searching || remote
			? t.resultsCount(command.visibleGroups.reduce((sum, group) => sum + group.items.length, 0))
			: '';
	});

	/**
	 * The full command state machine, for externally driven palettes (`bind:this`):
	 * `commandState.move(delta)`, `commandState.selectHighlighted()`, `commandState.highlighted`,
	 * `commandState.open()`, ...
	 */
	export const commandState: CommandState<Value> = command;

	useWebMCPExposure(() => import('./command.webmcp.js'), {
		get tool() {
			return tool;
		},
		get groups() {
			return (dialog && !openState.value
				? items
				: command.visibleGroups) as unknown as CommandGroup[];
		},
		get closed() {
			return dialog && !openState.value;
		},
		get backLabel() {
			if (command.depth === 0 || (dialog && !openState.value)) return undefined;
			return command.parents.at(-2)?.label ?? t.commands;
		},
		back: () => command.back(),
		openPath: (path) => command.openPath(path as Value[]),
		get surface() {
			return dialog && openState.value ? command.dialogId : undefined;
		},
		select: (item) => command.select(item as unknown as CommandItem<Value>)
	});
</script>

{#snippet results(panel: CommandState<Value>['current'], active: boolean)}
	{@const { groups, labels, parents, highlighted: highlight, failed, loading } = panel}
	{#if parents.length}
		<Breadcrumbs
			tool={false}
			class={classes.path()}
			items={[
				{ label: t.commands, onclick: () => command.back(0) },
				...parents.map((parent, index) => ({
					label: parent.label,
					active: index === parents.length - 1,
					onclick: () => command.back(index + 1)
				}))
			]}
		/>
	{/if}
	<!-- The empty/no-results message lives OUTSIDE the listbox: a listbox may only own
		     `option`/`group` nodes (aria-required-children). The live region below announces it.
		     It takes the list's `flex-1` so the box keeps the exact same layout as a filled list. -->
	{#if failed}
		<div class="flex-1 {classes.empty({ size })}">
			<Button {size} variant="ghost" onclick={command.retry}>
				{t.retry(parents.at(-1)?.label ?? t.commands)}
			</Button>
		</div>
	{:else if loading}
		<div class="flex-1 {classes.empty({ size })}" aria-busy="true">{t.loadingEllipsis}</div>
	{:else if groups.length === 0}
		<Slot render={resolvedEmpty} class="flex-1 {classes.empty({ size })}" payload={slotPayload} />
	{/if}

	<CommandList
		{groups}
		{labels}
		{active}
		{item}
		{size}
		{density}
		{classes}
		{command}
		label={t.commands}
		highlighted={highlight}
	/>
{/snippet}

{#snippet commandBox()}
	<div
		role="presentation"
		onkeydown={command.onEscape}
		class={classes.root({ size, className })}
		{...attachments}
	>
		{#if showInput}
			<div class={classes.inputWrapper({ size })}>
				<div class={classes.inputGroup({ size })}>
					{@render magnifyingGlassIcon({ class: classes.inputIcon({ size }) })}
					<input
						bind:this={command.input}
						aria-label={resolvedPlaceholder}
						data-autofocus={dialog ? '' : undefined}
						class={classes.input({ size })}
						type="text"
						role="combobox"
						aria-autocomplete="list"
						aria-expanded={!command.isEmpty}
						aria-busy={command.loading || undefined}
						aria-controls={command.listId}
						aria-activedescendant={command.highlighted !== undefined
							? command.optionId(command.highlighted)
							: undefined}
						autocomplete="off"
						autocorrect="off"
						autocapitalize="off"
						spellcheck="false"
						placeholder={resolvedPlaceholder}
						bind:value={searchInput.read, searchInput.write}
						oncompositionstart={searchInput.start}
						oncompositionend={searchInput.end}
						onblur={searchInput.end}
						onkeydown={command.onKeydown}
					/>
				</div>
			</div>
		{/if}

		<span class="sr-only" {...announcer.regionAttrs}>{announcer.message}</span>
		{#if command.nested}
			<Stepper
				bind:api={stepper}
				class="min-h-0 overflow-y-auto"
				items={command.panels}
				value={command.depth}
				mount="lazy"
				panelRole={null}
				panelAriaLabelledby={false}
			>
				{#snippet children({ item: depth })}
					{@const panel = command.panel(depth)}
					{#if panel}
						{@render results(panel, depth === command.depth)}
					{/if}
				{/snippet}
			</Stepper>
		{:else}
			{@render results(command.current, true)}
		{/if}
		<Slot render={footer} class={classes.footer({ size })} payload={slotPayload} />
	</div>
{/snippet}

{#snippet dialogTrigger(api: DialogApi)}
	<Slot
		as="span"
		render={trigger}
		payload={{ open: api.open, close: slotPayload.close }}
		class={classes.trigger()}
		{@attach (node: HTMLElement) => command.trigger(node, api.reference)}
	/>
{/snippet}

{#if dialog}
	<Dialog
		id={command.dialogId}
		open={openState.value}
		onOpenChange={(next, details) => command.setOpen(next, details)}
		onAfterOpen={() => onAfterOpen?.()}
		onAfterClose={() => {
			command.afterClose();
			onAfterClose?.();
		}}
		type="modal"
		title={resolvedTitle}
		theme={commandDialogTheme}
		trigger={trigger ? dialogTrigger : undefined}
	>
		{@render commandBox()}
	</Dialog>
{:else}
	{@render commandBox()}
{/if}
