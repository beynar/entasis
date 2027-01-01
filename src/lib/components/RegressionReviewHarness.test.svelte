<script lang="ts">
	// Harness for `regressionReview.browser.test.ts`.
	import { on } from 'svelte/events';
	import type { JsonValue } from './Form/JsonEditor/jsonEditor.schema.js';
	import Button from './Button/Button.svelte';
	import DateInput from './Form/DateInput/DateInput.svelte';
	import JsonEditor from './Form/JsonEditor/JsonEditor.svelte';
	import TextArea from './Form/TextArea/TextArea.svelte';
	import TextInput from './Form/TextInput/TextInput.svelte';
	import Popover from './Popover/Popover.svelte';
	import PopupMenu from './PopupMenu/PopupMenu.svelte';
	import SortableList from './SortableList/SortableList.svelte';
	import Theme from './Theme/Theme.svelte';
	import Tooltip from './Tooltip/Tooltip.svelte';

	let {
		scenario,
		calls = [],
		props = {},
		style = ''
	}: {
		scenario:
			'popover' | 'menu' | 'button' | 'timing' | 'date' | 'json' | 'list' | 'tooltip' | 'text-area';
		calls?: unknown[];
		props?: Record<string, unknown>;
		/** On what holds the list. */
		style?: string;
	} = $props();

	let changed = $state(false);
	let errors = $state<string[] | boolean>([]);
	let rows = $state<JsonValue>(['first', 'second', 'third']);
	let items = $state([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
	const report = (call: unknown) => void calls.push(call);
	const untyped = { onclickcapture: () => report('capture') } as object;
</script>

<Theme>
	<div style="padding: 40px; width: 420px">
		{#if scenario === 'popover'}
			<Popover openOnClick={false}>
				{#snippet trigger(popover)}<button {@attach popover.trigger}>Open</button>{/snippet}
				Panel
			</Popover>
		{:else if scenario === 'menu'}
			<PopupMenu openOnClick={false} menu={{ items: [{ type: 'option', title: 'Rename' }] }}>
				{#snippet trigger(popover)}<button {@attach popover.trigger}>Open</button>{/snippet}
			</PopupMenu>
		{:else if scenario === 'button'}
			<!-- Not in the public types: plain JavaScript passes it all the same. -->
			<Button {...props} {...untyped} onclick={() => report('click')}>Save</Button>
		{:else if scenario === 'timing'}
			<button onclick={() => (changed = true)}>Validate on change</button>
			<TextInput
				label="Email"
				type="email"
				required
				validationMode={changed ? 'change' : undefined}
				bind:errors
			/>
			<output>{JSON.stringify(errors)}</output>
		{:else if scenario === 'date'}
			<DateInput label="Day" {...props} />
		{:else if scenario === 'json'}
			<button onclick={() => (rows = ['only'])}>Keep one</button>
			<button onclick={() => (rows = ['first', 'second'])}>Keep two</button>
			<JsonEditor label="Rows" bind:value={rows} />
			<output>{JSON.stringify(rows)}</output>
		{:else if scenario === 'list'}
			<div {style}>
				<SortableList bind:items class="list" indicator {...props}>
					{#snippet item({ item })}
						<span {@attach (node) => on(node, 'click', () => report(item.id))}>{item.id}</span>
					{/snippet}
				</SortableList>
			</div>
		{:else if scenario === 'tooltip'}
			<button onclick={() => (changed = true)}>Show</button>
			<Tooltip content="Hint" defaultOpen>
				{#snippet trigger(attach)}
					{#if changed}<button {@attach attach}>Late</button>{/if}
				{/snippet}
			</Tooltip>
		{:else if scenario === 'text-area'}
			<TextArea
				label="Notes"
				defaultValue={'line\n'.repeat(20)}
				textareaAttrs={{ style: 'max-height: 60px' }}
			/>
		{/if}
	</div>
</Theme>
