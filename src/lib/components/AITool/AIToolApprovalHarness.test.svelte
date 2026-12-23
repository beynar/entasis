<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import Button from '../Button/Button.svelte';
	import AITool from './AITool.svelte';
	import type { AIToolCall, AIToolProps } from './aiTool.props.js';

	let {
		tools,
		onApprovalResponse,
		value = $bindable(),
		outside,
		...props
	}: Omit<AIToolProps, 'tools'> & { tools: AIToolCall[]; outside?: string } = $props();
</script>

<Theme webmcp>
	{#if outside}<Button>{outside}</Button>{/if}
	<AITool {tools} {onApprovalResponse} bind:value {...props} />
	<output data-testid="open">{value?.join(',')}</output>
</Theme>
