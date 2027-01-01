<script lang="ts" module>
	import { LazyModule } from '$lib/utils/lazyModule.svelte.js';

	const tree = new LazyModule(() => import('./PopupMenuTree.svelte'));
</script>

<script lang="ts">
	// A closed menu is its trigger, and nothing else: a table has one in every row, and most are
	// never opened. The menu is made when a person reaches for the trigger (the pointer over it,
	// focus, a press), in the same event, so the press that opens it is the first one.
	import { flushSync, onMount, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Button from '../Button/Button.svelte';
	import { composeHandlers } from '$lib/utils/handlers.js';
	import { trackPointer } from '$lib/utils/useHoverAction.svelte.js';
	import { useWebMCPConfig } from '$lib/utils/webmcp/webmcp.registry.js';
	import type { PopoverState } from '../Popover/popover.state.svelte.js';
	import { PopupMenuGate } from './popupMenu.gate.svelte.js';
	import type { PopupMenuInternalProps } from './popupMenu.props.js';

	let { trigger, open = $bindable(), id, ...rest }: PopupMenuInternalProps = $props();

	const uid = $props.id();
	const webmcp = useWebMCPConfig();
	const kind = $derived(
		typeof trigger === 'object' && trigger !== null
			? 'button'
			: typeof trigger === 'function'
				? 'snippet'
				: 'none'
	);
	let node = $state.raw<HTMLElement>();
	// Hovering opens it, code opens it, or an agent reads its rows: it is needed from the start.
	let reached = $state(untrack(() => !!rest.defaultOpen || !!rest.openOnHover));
	const awake = $derived(reached || !!open || !!webmcp.options);

	const gate = new PopupMenuGate({
		id: () => id ?? uid,
		openOnClick: () => rest.openOnClick !== false,
		props: () => rest,
		load: () => {
			reached = true;
			return tree.load();
		}
	});
	// The API a Popover hands out is its state; only the type is imported, not its code.
	const triggerProps = $derived((gate.popover as PopoverState | undefined)?.triggerProps);

	onMount(() => {
		if (kind === 'none') void tree.load();
		else tree.warm();
		// A submenu that opens under a pointer at rest is not hovered, from the first menu on.
		const untrackPointer = trackPointer();
		return () => {
			untrackPointer();
			gate.destroy();
		};
	});
	$effect(() => {
		if (!awake) return;
		reached = true;
		void tree.load();
	});

	const INTENTS = ['pointerover', 'mouseenter', 'pointerdown', 'focusin', 'keydown', 'click'];
	const wakeOnIntent: Attachment<HTMLElement> = (element) => {
		node = element;
		const wake = () => {
			sleep();
			reached = true;
			void tree.load();
			flushSync();
		};
		// Capturing: what the menu attaches to the trigger still hears the event that woke it.
		const sleep = () => {
			for (const type of INTENTS) element.removeEventListener(type, wake, true);
		};
		for (const type of INTENTS) element.addEventListener(type, wake, true);
		return sleep;
	};
</script>

{#if kind === 'button' && typeof trigger === 'object'}
	{@const { content, children, onclick, ...buttonProps } = trigger}
	<Button
		type="button"
		haspopup="menu"
		expanded={triggerProps?.expanded ?? false}
		controls={triggerProps?.controls}
		{...buttonProps}
		onclick={composeHandlers(onclick, (event) => {
			if (rest.openOnClick !== false && node) gate.press(event, node);
		})}
		children={children ?? content}
		{@attach wakeOnIntent}
		{@attach gate.keys(() => node ?? null)}
	/>
{:else if kind === 'snippet' && typeof trigger === 'function'}
	<span class="contents" {@attach wakeOnIntent} {@attach gate.host}>
		{@render trigger(gate.api)}
	</span>
{/if}{#if tree.current}
	{@const Loaded = tree.current.default}
	{#if kind === 'none'}
		<Loaded {...rest} {id} {trigger} bind:open />
	{:else if awake && node}
		<Loaded
			{...rest}
			id={id ?? uid}
			bind:open
			adopt={kind === 'button' ? node : undefined}
			host={kind === 'snippet' ? node : undefined}
			wired={gate.attached}
			onReady={gate.ready}
		/>
	{/if}
{/if}
