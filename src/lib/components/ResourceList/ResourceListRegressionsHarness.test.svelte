<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import ResourceList from './ResourceList.svelte';
	import type {
		ResourceListBulkAction,
		ResourceListItem,
		ResourceListSection
	} from './resourceList.props.js';
	import type { Messages } from '$lib/i18n/en.js';

	let {
		scenario = 'bind-undefined',
		items = [],
		sections,
		loading = false,
		disabled = false,
		defaultValue,
		bulkActions,
		i18n,
		onValueChange,
		onActivate,
		onNestedClick,
		onBoundChange,
		onpointerdown,
		onfocusin,
		onfocusout
	}: {
		scenario?:
			| 'bind-undefined'
			| 'nested-control'
			| 'loading-external'
			| 'custom-item-webmcp'
			| 'custom-section-header'
			| 'menu-delete-focus'
			| 'nested-widgets'
			| 'bulk-loading-focus'
			| 'webmcp-rich'
			| 'webmcp-custom-sec-header';
		items?: ResourceListItem[];
		sections?: ResourceListSection[];
		loading?: boolean;
		disabled?: boolean;
		defaultValue?: string[];
		bulkActions?: ResourceListBulkAction[];
		i18n?: Partial<Messages>;
		onValueChange?: (v: string[]) => void;
		onActivate?: (payload: { item: ResourceListItem; index: number; sectionId?: string }) => void;
		onNestedClick?: (id: string) => void;
		onBoundChange?: (v: string[] | undefined) => void;
		onpointerdown?: (e: PointerEvent) => void;
		onfocusin?: (e: FocusEvent) => void;
		onfocusout?: (e: FocusEvent) => void;
	} = $props();

	let boundVal = $state<string[] | undefined>(undefined);
	$effect(() => {
		onBoundChange?.(boundVal);
	});
</script>

<Theme
	webmcp={scenario === 'custom-item-webmcp' ||
		scenario === 'webmcp-rich' ||
		scenario === 'webmcp-custom-sec-header'}
>
	{#if scenario === 'bind-undefined'}
		<ResourceList
			label="Bound list"
			selectionMode="multiple"
			bind:value={boundVal}
			{onValueChange}
			{items}
		/>
		<output data-testid="bound-value">{JSON.stringify(boundVal)}</output>
	{:else if scenario === 'nested-control'}
		<ResourceList
			label="Nested actions"
			selectionMode="multiple"
			{onValueChange}
			{onActivate}
			{items}
		>
			{#snippet trailing({ item })}
				<button type="button" data-nested-btn={item.id} onclick={() => onNestedClick?.(item.id)}>
					Quick
				</button>
			{/snippet}
		</ResourceList>
	{:else if scenario === 'loading-external'}
		<input type="text" aria-label="External search" data-testid="external-search" />
		<ResourceList label="Results" {loading} {items} {sections} />
	{:else if scenario === 'custom-item-webmcp'}
		<ResourceList label="Custom items" selectionMode="none" {items}>
			{#snippet item({ item: rec })}
				<span>{rec.label}</span>
			{/snippet}
		</ResourceList>
	{:else if scenario === 'custom-section-header'}
		<ResourceList label="Custom headers" {sections} {onActivate}>
			{#snippet sectionHeader({ section, toggleCollapse })}
				<div class="flex items-center gap-2">
					<span>Custom {section.label}</span>
					{#if section.id === 's1'}
						<select aria-label="Sort section" data-testid="sec-select">
							<option value="name">Name</option>
							<option value="date">Date</option>
						</select>
					{/if}
					{#if section.collapsible}
						<button type="button" data-custom-toggle={section.id} onclick={toggleCollapse}>
							Toggle
						</button>
					{/if}
				</div>
			{/snippet}
		</ResourceList>
	{:else if scenario === 'menu-delete-focus'}
		<ResourceList label="Removable items" {loading} {items} {sections} {onActivate} />
		<button type="button" data-testid="after-list">After list</button>
	{:else if scenario === 'nested-widgets'}
		<ResourceList
			label="Widgets"
			selectionMode="multiple"
			{items}
			{i18n}
			{onActivate}
			{onValueChange}
			{onpointerdown}
			{onfocusin}
			{onfocusout}
		>
			{#snippet trailing({ item })}
				<label data-nested-label={item.id}>
					<input type="checkbox" data-nested-checkbox={item.id} />
					<span>Pin</span>
				</label>
				<details>
					<summary data-nested-summary={item.id}>More</summary>
					<span>Extra</span>
				</details>
			{/snippet}
			{#snippet empty()}
				<div role="radiogroup" aria-label="Empty choices">
					<input type="radio" name="empty-opt" value="a" data-testid="empty-radio-a" />
					<input type="radio" name="empty-opt" value="b" data-testid="empty-radio-b" />
				</div>
			{/snippet}
		</ResourceList>
	{:else if scenario === 'bulk-loading-focus'}
		<ResourceList
			label="Bulk loading"
			selectionMode="multiple"
			{defaultValue}
			{loading}
			{disabled}
			{items}
			{bulkActions}
			{onValueChange}
		/>
		<button type="button" data-testid="after-list">After list</button>
	{:else if scenario === 'webmcp-rich'}
		<ResourceList
			label="Rich WebMCP"
			selectionMode="multiple"
			{defaultValue}
			{loading}
			{sections}
			{bulkActions}
			{onActivate}
			{onValueChange}
		>
			{#snippet leading({ item })}
				<span>Lead:{item.id}</span>
			{/snippet}
			{#snippet trailing({ item })}
				<span>Trail:{item.id}</span>
			{/snippet}
		</ResourceList>
	{:else if scenario === 'webmcp-custom-sec-header'}
		<ResourceList label="Custom header WebMCP" {sections}>
			{#snippet sectionHeader({ section })}
				<span>Rendered Heading {section.id}</span>
			{/snippet}
		</ResourceList>
	{/if}
</Theme>
