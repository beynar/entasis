<script lang="ts">
	import type { Sizes } from '$lib/types/theme.js';
	import Button from '../Button/Button.svelte';
	import type { AIToolCall, AIToolLabels } from './aiTool.props.js';
	import { useAIToolTheme, type AIToolThemeProps } from './aiTool.theme.js';
	import type { AIToolApprovals } from './aiToolApprovals.svelte.js';
	import { getAIToolCallValue, getAIToolTitle } from './toolRendering.js';

	let {
		tool,
		index,
		approvals,
		labels,
		size,
		theme
	}: {
		tool: AIToolCall;
		index: number;
		approvals: AIToolApprovals;
		labels: AIToolLabels;
		size: Sizes;
		theme?: AIToolThemeProps;
	} = $props();

	const classes = $derived(useAIToolTheme(theme));
	const key = $derived(getAIToolCallValue(tool, index));
	const sending = $derived(approvals.sending(key));
</script>

<div
	data-slot="ai-tool-approval"
	role="group"
	aria-label={getAIToolTitle(tool, labels.fallbackTitle)}
	class={classes.approval()}
>
	<!-- Kept from browser agents (`tool={false}`): the request exists so that a person answers. -->
	{#each [false, true] as approved (approved)}
		<Button
			size={size === 'large' ? 'normal' : 'small'}
			variant={approved ? 'solid' : 'outline'}
			loading={sending === approved}
			disabled={sending === !approved}
			tool={false}
			onclick={() => approvals.respond(key, { tool, index, approved })}
		>
			{approved ? labels.approve : labels.deny}
		</Button>
	{/each}
</div>
