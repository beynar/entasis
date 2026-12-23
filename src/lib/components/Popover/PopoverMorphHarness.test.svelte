<script lang="ts">
	// A `morph` popover between two paragraphs that must not move: a trigger painted with its own
	// inline styles (a background kept inside a transparent border, like a Button), so what the
	// surface starts from can be compared to it exactly.
	import Theme from '../Theme/Theme.svelte';
	import Popover from './Popover.svelte';
	import PopupMenu from '../PopupMenu/PopupMenu.svelte';
	import type { PopoverProps } from './popover.props.js';

	let {
		kind = 'popover',
		position = 'bottom-start',
		duration = 200,
		reduceMotion = false,
		anchor = 'trigger',
		width = 120,
		top = 120,
		left = 120,
		label = 'Open',
		mounted = true,
		dir = 'ltr',
		second = false,
		bare = false,
		badge = false,
		field = false,
		shell,
		onAfterOpen,
		onAfterClose,
		...rest
	}: {
		kind?: 'popover' | 'menu';
		position?: PopoverProps['position'];
		duration?: number;
		reduceMotion?: boolean;
		anchor?: 'trigger' | 'point';
		width?: number;
		top?: number;
		left?: number;
		label?: string;
		mounted?: boolean;
		dir?: 'ltr' | 'rtl';
		/** Adds another trigger of the same popover under the first. */
		second?: boolean;
		/** Leaves the trigger without a background. */
		bare?: boolean;
		/** Puts a badge over the corner of the trigger. */
		badge?: boolean;
		/** Puts a text field in the panel. */
		field?: boolean;
		/** Renders everything in a scroll container of this height, like an app shell. */
		shell?: number;
		onAfterOpen?: () => void;
		onAfterClose?: () => void;
	} & Pick<
		PopoverProps,
		'offset' | 'fitTrigger' | 'directedTransition' | 'topLayer' | 'defaultOpen' | 'lockScroll'
	> = $props();

	const point = { getBoundingClientRect: () => new DOMRect(150, 150, 0, 0) };
	const transition = $derived({
		in: { opacity: 0, duration, easing: 'linear' as const },
		out: { opacity: 0, duration, easing: 'linear' as const }
	});
	const look = $derived(
		'box-sizing: border-box; height: 40px; margin: 0; padding: 0 12px; display: inline-flex; align-items: center; font: 14px monospace; color: rgb(255, 255, 255); background: rgb(200, 30, 30) padding-box; border: 2px solid transparent; border-radius: 9999px; box-shadow: none; transition: background-color 150ms;' +
			(bare ? ' background: transparent;' : '')
	);
</script>

<Theme {reduceMotion}>
	<div
		data-testid="shell"
		style={shell
			? `position: fixed; inset: 0 0 auto; height: ${shell}px; overflow: auto`
			: 'display: contents'}
	>
		<div {dir} style="position: absolute; top: {top}px; left: {left}px; width: 400px">
			<p data-testid="before" style="margin: 0; height: 20px">Before</p>
			{#if kind === 'menu'}
				<PopupMenu
					morph
					{position}
					{transition}
					{onAfterOpen}
					{onAfterClose}
					menu={{
						items: [
							{ type: 'option', title: 'First' },
							{ type: 'submenu', title: 'More', menu: [{ type: 'option', title: 'Third' }] }
						]
					}}
				>
					{#snippet trigger(popover)}
						<button
							type="button"
							data-testid="trigger"
							style="{look} width: {width}px"
							{@attach popover.trigger}
						>
							<span id="label">{label}</span>
						</button>
					{/snippet}
				</PopupMenu>
			{:else}
				<Popover
					morph
					{position}
					{transition}
					{onAfterOpen}
					{onAfterClose}
					{...rest}
					label="Panel"
					ref={anchor === 'point' ? point : undefined}
				>
					{#snippet trigger(popover)}
						{#if mounted}
							<button
								type="button"
								data-testid="trigger"
								style="{look} position: relative; width: {width}px"
								onclick={anchor === 'point' ? () => popover.toggle() : undefined}
								{@attach anchor === 'trigger' ? popover.trigger : undefined}
							>
								<span id="label">{label}</span>
								{#if badge}
									<span
										data-badge
										style="position: absolute; top: -8px; right: -8px; width: 16px; height: 16px"
									></span>
								{/if}
							</button>
						{/if}
						{#if second}
							<button
								type="button"
								data-testid="second"
								style="{look} width: 80px; position: absolute; top: 300px; left: 0"
								{@attach popover.trigger}
							>
								Other
							</button>
						{/if}
					{/snippet}
					<div data-testid="content" style="width: 200px; height: 140px">
						<button type="button" onclick={() => (label = 'Renamed')}>Rename</button>
						{#if field}<input aria-label="Field" />{/if}
					</div>
				</Popover>
			{/if}
			<p data-testid="after" style="margin: 0; height: 20px">After</p>
		</div>
	</div>
</Theme>
