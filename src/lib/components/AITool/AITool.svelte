<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';
	import { TOOL_I18N } from './toolRendering.js';

	const I18N = {
		...TOOL_I18N,
		aiToolApprove: en.aiToolApprove,
		aiToolCall: en.aiToolCall,
		aiToolDeny: en.aiToolDeny,
		aiToolEmpty: en.aiToolEmpty,
		aiToolError: en.aiToolError,
		aiToolInput: en.aiToolInput,
		aiToolOutput: en.aiToolOutput,
		aiToolShowAll: en.aiToolShowAll,
		aiToolShowLess: en.aiToolShowLess
	};
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { createFocusHandoff } from '$lib/utils/focusHandoff.js';
	import { createBindableValue } from '$lib/utils/state.svelte.js';
	import Accordion from '../Accordion/Accordion.svelte';
	import type { AIToolCall, AIToolLabels, AIToolProps, AIToolStatus } from './aiTool.props.js';
	import { useAIToolTheme } from './aiTool.theme.js';
	import { createAIToolAccordionTheme } from './aiToolPrimitiveThemes.js';
	import {
		getAIToolCallValue,
		getAIToolGroupSummary,
		getAIToolGroupValue,
		getAIToolStatusLabel,
		getAIToolStatusTone,
		resolveAIToolGroupStatus,
		resolveAIToolStatus
	} from './toolRendering.js';
	import AIToolCallList from './AIToolCallList.svelte';
	import AIToolStatusMark from './AIToolStatusMark.svelte';
	import { createAIToolApprovals } from './aiToolApprovals.svelte.js';
	import { createAIToolClock } from './aiToolClock.svelte.js';

	type ToolGroupAccordionItem = { id: string; tools: readonly AIToolCall[] };

	let {
		ref = $bindable(null),
		size = 'normal',
		tool,
		tools = [],
		defaultValue,
		value = $bindable(),
		onValueChange,
		onApprovalResponse,
		multiple = true,
		variant = 'ghost',
		toggleIcon = 'none',
		maxDepth = 8,
		maxEntries = 80,
		valueView = 'json',
		maxLines = 12,
		labels,
		formatStatus: formatStatusProp,
		icon,
		title,
		status,
		content,
		input,
		output,
		error,
		class: className,
		theme,
		...rootAttributes
	}: AIToolProps = $props();
	const t = $derived(useScopedI18n(I18N));
	const resolvedTools = $derived(tools.length > 0 ? [...tools] : tool ? [tool] : []);
	const approvals = createAIToolApprovals(() => onApprovalResponse);
	// The calls that wait for the user, when the app takes the answer.
	const awaiting = $derived(
		approvals.answerable
			? resolvedTools.flatMap((tool, index) =>
					resolveAIToolStatus(tool) === 'approval-requested' ? getAIToolCallValue(tool, index) : []
				)
			: []
	);
	// Read before the state below writes its default into `value`.
	let openedItself = untrack(
		() => awaiting.length > 0 && value === undefined && defaultValue === undefined
	);
	const valueState = createBindableValue(
		() => value,
		(next) => {
			value = next;
		},
		() => defaultValue ?? (awaiting.length > 0 ? [getAIToolGroupValue(resolvedTools)] : [])
	);
	let nestedValue = $state<string[]>(untrack(() => awaiting));

	// What a call asks to do is open while it waits, so that it is read before it is approved, and
	// closes once answered if it had opened by itself.
	const setExpanded = (next: string[]) => {
		valueState.value = next;
		onValueChange?.(next);
	};
	let waited: readonly string[] = untrack(() => awaiting);
	$effect.pre(() => {
		const keys = awaiting;
		untrack(() => {
			const arrived = keys.filter((key) => !waited.includes(key));
			const answered = waited.filter((key) => !keys.includes(key));
			waited = keys;
			if (arrived.length === 0 && answered.length === 0) return;
			nestedValue = [
				...nestedValue.filter((key) => !answered.includes(key) && !arrived.includes(key)),
				...arrived
			];
			const id = getAIToolGroupValue(resolvedTools);
			const isOpen = valueState.value.includes(id);
			if (arrived.length > 0 && !isOpen) {
				openedItself = true;
				setExpanded([...valueState.value, id]);
			} else if (keys.length === 0 && openedItself) {
				openedItself = false;
				if (isOpen) setExpanded(valueState.value.filter((entry) => entry !== id));
			}
		});
	});
	// An answered request leaves with its buttons: the focus goes to the next one, or to the row.
	const focusHandoff = createFocusHandoff(() => [
		...(ref?.querySelectorAll<HTMLElement>('[data-slot="ai-tool-approval"] button') ?? []),
		ref?.querySelector('button')
	]);
	$effect(() => {
		void awaiting;
		focusHandoff.settle();
	});
	const singleTool = $derived(resolvedTools.length === 1 ? resolvedTools[0] : undefined);
	const groupItems = $derived<ToolGroupAccordionItem[]>(
		resolvedTools.length > 1
			? [{ id: getAIToolGroupValue(resolvedTools), tools: resolvedTools }]
			: []
	);
	const resolvedLabels = $derived<AIToolLabels>({
		fallbackTitle: labels?.fallbackTitle ?? t.aiToolCall,
		group:
			labels?.group ??
			((_count, groupTools) =>
				getAIToolGroupSummary(groupTools, labels?.fallbackTitle ?? t.aiToolCall, t)),
		input: labels?.input ?? t.aiToolInput,
		output: labels?.output ?? t.aiToolOutput,
		error: labels?.error ?? t.aiToolError,
		empty: labels?.empty ?? t.aiToolEmpty,
		showAll: labels?.showAll ?? t.aiToolShowAll,
		showLess: labels?.showLess ?? t.aiToolShowLess,
		approve: labels?.approve ?? t.aiToolApprove,
		deny: labels?.deny ?? t.aiToolDeny
	});
	const formatStatus = $derived(
		formatStatusProp ?? ((value: AIToolStatus) => getAIToolStatusLabel(value, t))
	);
	const resolvedStatus = $derived(
		singleTool ? resolveAIToolStatus(singleTool) : resolveAIToolGroupStatus(resolvedTools)
	);
	const resolvedTone = $derived(getAIToolStatusTone(resolvedStatus));
	const classes = $derived(useAIToolTheme(theme));
	// One clock for every call, above the single/group switch: a lone call that becomes a group
	// (or a collapsed group whose rows are not mounted) keeps its observed run bounds.
	const clock = createAIToolClock(() =>
		resolvedTools.map((call, index) => ({
			key: getAIToolCallValue(call, index),
			tool: call,
			status: resolveAIToolStatus(call)
		}))
	);
	const groupAccordionTheme = $derived(
		createAIToolAccordionTheme(classes, {
			scope: 'group',
			variant,
			tone: resolvedTone,
			toggleIcon
		})
	);
</script>

{#snippet groupTitle(payload: { item: ToolGroupAccordionItem })}
	{@const currentStatus = resolveAIToolGroupStatus(payload.item.tools)}
	{@const tone = getAIToolStatusTone(currentStatus)}
	{@const statusLabel = formatStatus(currentStatus)}
	<div data-slot="ai-tool-group-trigger-content" data-tone={tone} class={classes.title()}>
		<AIToolStatusMark
			status={currentStatus}
			label={statusLabel}
			slot="ai-tool-group-icon"
			{theme}
		/>
		<span data-slot="ai-tool-group-title" class={classes.name()}>
			{resolvedLabels.group(payload.item.tools.length, payload.item.tools)}
		</span>
		{#if tone !== 'success'}
			<span data-slot="ai-tool-group-meta" class={classes.meta()}>
				<span data-slot="ai-tool-group-status" class={classes.statusWord({ tone })}>
					{statusLabel}
				</span>
			</span>
		{/if}
	</div>
{/snippet}

{#snippet groupContent(payload: { item: ToolGroupAccordionItem })}
	<div data-slot="ai-tool-group-panel-content" class={classes.groupContent({ variant })}>
		<AIToolCallList
			tools={payload.item.tools}
			bind:value={nestedValue}
			{multiple}
			{variant}
			{toggleIcon}
			labels={resolvedLabels}
			{size}
			{approvals}
			{clock}
			{formatStatus}
			{icon}
			{title}
			{status}
			{content}
			{input}
			{output}
			{error}
			{maxDepth}
			{maxEntries}
			{valueView}
			{maxLines}
			{theme}
		/>
	</div>
{/snippet}

{#if singleTool}
	<div
		{...rootAttributes}
		{@attach focusHandoff.track}
		bind:this={ref}
		data-slot="ai-tool"
		data-variant={variant}
		data-size={size}
		data-status={resolvedStatus}
		class={classes.root({ scope: 'single', variant, tone: resolvedTone, className })}
	>
		<AIToolCallList
			tools={[singleTool]}
			bind:value={valueState.value}
			{onValueChange}
			{multiple}
			scope="single"
			{variant}
			{toggleIcon}
			labels={resolvedLabels}
			{size}
			{approvals}
			{clock}
			{formatStatus}
			{icon}
			{title}
			{status}
			{content}
			{input}
			{output}
			{error}
			{maxDepth}
			{maxEntries}
			{valueView}
			{maxLines}
			{theme}
		/>
	</div>
{:else if groupItems.length > 0}
	<div
		{...rootAttributes}
		{@attach focusHandoff.track}
		bind:this={ref}
		data-slot="ai-tool"
		data-variant={variant}
		data-size={size}
		data-status={resolvedStatus}
		class={classes.root({ scope: 'group', variant, tone: resolvedTone, className })}
	>
		<Accordion
			{size}
			items={groupItems}
			bind:value={valueState.value}
			{onValueChange}
			oneAtATime={!multiple}
			title={groupTitle}
			content={groupContent}
			icon={toggleIcon}
			variant="classic"
			density="compact"
			theme={groupAccordionTheme}
		/>
	</div>
{/if}
